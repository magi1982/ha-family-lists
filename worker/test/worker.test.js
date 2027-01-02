// End-to-end tests of the Worker with an in-memory store and a fake Cloudflare Access (real RS256 + HMAC).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { handle, network } from '../src/index.js';
import { MemoryStore, validateSnapshot } from '../src/logic.js';
import { hmacHex, requestBase, responseBase, resetCertCache } from '../src/security.js';

const enc = new TextEncoder();
const TEAM = 'team.cloudflareaccess.com';
const AUD = 'aud123';
const SERVICE = 'svc.access';
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const KEY_REQ = hex(32); const KEY_RES = hex(32);
const ENV = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, SERVICE_TOKEN_CLIENT_ID: SERVICE, KEY_REQUEST: KEY_REQ, KEY_RESPONSE: KEY_RES,
  ALLOWED_EMAILS: 'user@example.org' };
const ORIGIN = 'https://lists.example.org';
const uuid = () => crypto.randomUUID();

const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const evil = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
const fetcher = async (url) => { assert.equal(url, `https://${TEAM}/cdn-cgi/access/certs`); return new Response(JSON.stringify({ keys: [jwk] })); };
const b64u = (obj) => Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj)).toString('base64url');

async function jwt(claims, { key = pair.privateKey, kid = 'k1', alg = 'RS256' } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u({ alg, kid, typ: 'JWT' });
  const body = b64u({ iss: `https://${TEAM}`, aud: [AUD], exp: now + 600, iat: now, ...claims });
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(`${head}.${body}`));
  return `${head}.${body}.${Buffer.from(sig).toString('base64url')}`;
}
const userJwt = () => jwt({ email: 'User@Example.org' });
const svcJwt = () => jwt({ common_name: SERVICE });

let store;
beforeEach(() => { store = new MemoryStore(); resetCertCache(); });
const call = (req, env = ENV) => handle(req, env, { store, fetcher });

async function syncReq(method, path, bodyObj, { key = KEY_REQ, nonce = hex(16), ts = Math.floor(Date.now() / 1000), token } = {}) {
  const body = bodyObj == null ? new Uint8Array(0) : enc.encode(typeof bodyObj === 'string' ? bodyObj : JSON.stringify(bodyObj));
  const sig = await hmacHex(key, await requestBase(method, path, ts, nonce, body));
  const headers = { 'cf-access-jwt-assertion': token || await svcJwt(), 'x-fl-time': String(ts), 'x-fl-nonce': nonce, 'x-fl-signature': sig };
  if (body.length) headers['content-type'] = 'application/json';
  return { req: new Request(ORIGIN + path, { method, headers, body: body.length ? body : undefined }), nonce };
}

function snapshot(items = [{ t: 'Milch', d: false }, { t: 'Brot', d: true }]) {
  return { v: 1, at: Math.floor(Date.now() / 1000), lists: [{ id: uuid(), name: 'Einkauf', cats: [{ id: 'dairy', name: 'Milch' }, { id: 'other', name: 'Sonstiges' }],
    items: items.map((i) => ({ id: uuid(), t: i.t, c: 'other', d: i.d })) }] };
}

async function upload(snap) {
  const { req, nonce } = await syncReq('PUT', '/api/sync/lists', snap);
  const res = await call(req);
  assert.equal(res.status, 200);
  const body = new Uint8Array(await res.arrayBuffer());
  const expect = await hmacHex(KEY_RES, await responseBase(nonce, res.headers.get('x-fl-time'), 200, body));
  assert.equal(res.headers.get('x-fl-signature'), expect, 'response must be signed with key B for this nonce');
  return JSON.parse(new TextDecoder().decode(body));
}

async function check(id, done, extra = {}) {
  return call(new Request(ORIGIN + '/api/check', { method: 'POST', headers: { 'cf-access-jwt-assertion': await userJwt(), origin: ORIGIN,
    'content-type': 'application/json', 'x-fl-app': '1', 'sec-fetch-site': 'same-origin', ...extra }, body: JSON.stringify({ id, done }) }));
}

async function changes() {
  const { req } = await syncReq('GET', '/api/sync/changes', null);
  const res = await call(req);
  assert.equal(res.status, 200);
  return res.json();
}

// ------------------------------------------------------------------------------------------------ happy path
test('full round: upload, tick on the page, Home Assistant fetches and acknowledges', async () => {
  const snap = snapshot();
  assert.deepEqual(await upload(snap), { v: 1, rev: 1 });
  const [milk, bread] = snap.lists[0].items;
  const page = await (await call(new Request(ORIGIN + '/api/lists', { headers: { 'cf-access-jwt-assertion': await userJwt() } }))).json();
  assert.equal(page.lists[0].items.length, 2);
  assert.equal((await check(milk.id, true)).status, 200);
  assert.equal((await check(bread.id, false)).status, 200);
  assert.deepEqual(await changes(), { v: 1, done: [milk.id], undone: [bread.id] });
  const view = await (await call(new Request(ORIGIN + '/api/lists', { headers: { 'cf-access-jwt-assertion': await userJwt() } }))).json();
  assert.deepEqual(view.lists[0].items.map((i) => [i.d, i.p]), [[true, true], [false, true]]);
  // Home Assistant took the ticks over: next snapshot carries the new state -> nothing pending any more
  milk.d = true; bread.d = false;
  assert.equal((await upload(snap)).rev, 2);
  assert.deepEqual(await changes(), { v: 1, done: [], undone: [] });
});

test('untick before the sync cancels the change', async () => {
  const snap = snapshot(); await upload(snap);
  const milk = snap.lists[0].items[0];
  await check(milk.id, true); await check(milk.id, false);
  assert.deepEqual(await changes(), { v: 1, done: [], undone: [] });
});

test('pages and assets have strict security headers', async () => {
  const res = await call(new Request(ORIGIN + '/', { headers: { 'cf-access-jwt-assertion': await userJwt() } }));
  assert.equal(res.status, 200);
  const csp = res.headers.get('content-security-policy');
  assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self'/); assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /unsafe/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
  assert.match(res.headers.get('strict-transport-security'), /max-age=\d+/);
  const html = await res.text();
  assert.doesNotMatch(html, /<script>|style=|onclick|https?:\/\/(?!www\.w3\.org)/i, 'no inline code, no third parties');
});

// ------------------------------------------------------------------------------------------------ access control
test('no or bad Access token: everything refused', async () => {
  const bad = [undefined, 'x.y.z', await jwt({ email: 'user@example.org' }, { key: evil.privateKey }), await jwt({ email: 'other@example.org' }),
    await jwt({ email: 'user@example.org', aud: ['other'] }), await jwt({ email: 'user@example.org', iss: 'https://evil.example' }),
    await jwt({ email: 'user@example.org', exp: 1 }), await jwt({ email: 'user@example.org' }, { alg: 'HS256' }),
    await jwt({ common_name: 'other.access' })];
  for (const token of bad) {
    const headers = token ? { 'cf-access-jwt-assertion': token } : {};
    for (const path of ['/', '/api/lists']) assert.equal((await call(new Request(ORIGIN + path, { headers }))).status, 403, `${path} ${token}`);
  }
});

test('the browser user can never use the sync endpoints and the service token never the page', async () => {
  const { req } = await syncReq('GET', '/api/sync/changes', null, { token: await userJwt() });
  assert.equal((await call(req)).status, 403);
  assert.equal((await call(new Request(ORIGIN + '/api/lists', { headers: { 'cf-access-jwt-assertion': await svcJwt() } }))).status, 403);
});

test('refuses to run when not fully configured', async () => {
  for (const missing of ['ACCESS_TEAM_DOMAIN', 'KEY_REQUEST', 'ALLOWED_EMAILS', 'SERVICE_TOKEN_CLIENT_ID']) {
    const env = { ...ENV, [missing]: '' };
    assert.equal((await call(new Request(ORIGIN + '/', { headers: { 'cf-access-jwt-assertion': await userJwt() } }), env)).status, 503);
  }
  assert.equal((await call(new Request(ORIGIN + '/', { headers: { 'cf-access-jwt-assertion': await userJwt() } }), { ...ENV, KEY_RESPONSE: KEY_REQ })).status, 503);
});

// ------------------------------------------------------------------------------------------------ sync signatures
test('sync requests: wrong key, tampered body, old time and replays are refused', async () => {
  const snap = snapshot();
  let r = await syncReq('PUT', '/api/sync/lists', snap, { key: hex(32) });
  assert.equal((await call(r.req)).status, 401);
  r = await syncReq('PUT', '/api/sync/lists', snap, { ts: Math.floor(Date.now() / 1000) - 120 });
  assert.equal((await call(r.req)).status, 401);
  r = await syncReq('PUT', '/api/sync/lists', snap);
  const tampered = new Request(r.req.url, { method: 'PUT', headers: r.req.headers, body: JSON.stringify(snapshot()) });
  assert.equal((await call(tampered)).status, 401);
  const nonce = hex(16);
  r = await syncReq('GET', '/api/sync/changes', null, { nonce });
  assert.equal((await call(r.req)).status, 200);
  r = await syncReq('GET', '/api/sync/changes', null, { nonce });
  assert.equal((await call(r.req)).status, 401, 'same nonce twice = replay');
  // signature for one path cannot be used for another
  const ok = await syncReq('GET', '/api/sync/changes', null);
  const moved = new Request(ORIGIN + '/api/sync/lists', { method: 'GET', headers: ok.req.headers });
  assert.equal((await call(moved)).status, 404);
});

test('snapshot schema is strict', async () => {
  const bad = [
    { ...snapshot(), extra: 1 },
    { v: 2, at: 1, lists: [] },
    { v: 1, at: 1, lists: [{ id: 'not-a-uuid', name: 'x', cats: [], items: [] }] },
    { v: 1, at: 1, lists: [{ id: uuid(), name: 'x'.repeat(61), cats: [], items: [] }] },
    { v: 1, at: 1, lists: [{ id: uuid(), name: 'x', cats: [{ id: 'A B', name: 'x' }], items: [] }] },
    { v: 1, at: 1, lists: [{ id: uuid(), name: 'x', cats: [], items: [{ id: uuid(), t: 'x', c: 'other', d: 'yes' }] }] },
    { v: 1, at: 1, lists: [{ id: uuid(), name: 'x', cats: [], items: [{ id: uuid(), t: 'x', c: 'other', d: true, html: '<b>' }] }] },
  ];
  for (const b of bad) {
    assert.throws(() => validateSnapshot(b));
    const { req } = await syncReq('PUT', '/api/sync/lists', b);
    assert.equal((await call(req)).status, 400);
  }
  const { req } = await syncReq('PUT', '/api/sync/lists', '{"v":1,');
  assert.equal((await call(req)).status, 400);
});

test('oversized upload refused', async () => {
  const { req } = await syncReq('PUT', '/api/sync/lists', 'x'.repeat(1024 * 1024 + 10));
  assert.equal((await call(req)).status, 413);
});

// ------------------------------------------------------------------------------------------------ page input
test('tick: CSRF protection, schema and unknown ids', async () => {
  const snap = snapshot(); await upload(snap);
  const id = snap.lists[0].items[0].id;
  assert.equal((await check(id, true, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await check(id, true, { 'x-fl-app': '' })).status, 403);
  assert.equal((await check(id, true, { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await check(id, true, { 'content-type': 'text/plain' })).status, 403);
  assert.equal((await check(uuid(), true)).status, 404);
  assert.equal((await check('todo.einkauf', true)).status, 400);
  const res = await call(new Request(ORIGIN + '/api/check', { method: 'POST', headers: { 'cf-access-jwt-assertion': await userJwt(), origin: ORIGIN,
    'content-type': 'application/json', 'x-fl-app': '1' }, body: JSON.stringify({ id, done: true, cmd: 'x' }) }));
  assert.equal(res.status, 400);
  assert.deepEqual(await changes(), { v: 1, done: [], undone: [] });
});

test('rate limit on ticks', async () => {
  const snap = snapshot(); await upload(snap);
  const id = snap.lists[0].items[0].id;
  let last;
  for (let i = 0; i < 125; i += 1) last = await check(id, i % 2 === 0);
  assert.equal(last.status, 429);
});

test('errors never echo details and unknown routes are 404/405', async () => {
  const headers = { 'cf-access-jwt-assertion': await userJwt() };
  assert.equal((await call(new Request(ORIGIN + '/etc/passwd', { headers }))).status, 404);
  assert.equal((await call(new Request(ORIGIN + '/api/lists', { method: 'DELETE', headers }))).status, 405);
  const res = await call(new Request('http://lists.example.org/', { headers }));
  assert.equal(res.status, 400);
});

// ------------------------------------------------------------------------------------------------ 0.4: display settings and category styles
test('0.4 snapshot: ui and category styles are validated, old snapshots still work', async () => {
  const base = () => ({ v: 1, at: 1, ui: { cc: 'card', hide: 5 }, lists: [{ id: uuid(), name: 'Einkauf',
    cats: [{ id: 'dairy', name: 'Käse, Milch & Eier', k: 'dairy', co: '' }, { id: 'c1', name: 'Eigene', k: '', co: 'violet' }], items: [] }] });
  assert.deepEqual(validateSnapshot(base()).ui, { cc: 'card', hide: 5 });
  const old = { v: 1, at: 1, lists: [{ id: uuid(), name: 'x', cats: [{ id: 'other', name: 'Sonstiges' }], items: [] }] };
  assert.doesNotThrow(() => validateSnapshot(old));
  const bad = [
    (s) => { s.ui.cc = 'neon'; }, (s) => { s.ui.hide = 7; }, (s) => { s.ui.x = 1; }, (s) => { s.ui = 'card'; },
    (s) => { s.lists[0].cats[0].co = 'url(x)'; }, (s) => { s.lists[0].cats[0].k = 'A<b>'; }, (s) => { delete s.lists[0].cats[0].co; },
    (s) => { s.lists[0].cats[0].icon = 'mdi:x'; },
  ];
  for (const f of bad) { const s = base(); f(s); assert.throws(() => validateSnapshot(s), JSON.stringify(s.ui)); }
  await upload(base());
  const page = await (await call(new Request(ORIGIN + '/api/lists', { headers: { 'cf-access-jwt-assertion': await userJwt() } }))).json();
  assert.deepEqual(page.ui, { cc: 'card', hide: 5 });
  assert.equal(page.lists[0].cats[1].co, 'violet');
});

test('page assets: no inline code, design classes present', async () => {
  const get = async (p) => call(new Request(ORIGIN + p, { headers: { 'cf-access-jwt-assertion': await userJwt() } }));
  const html = await (await get('/')).text();
  assert.doesNotMatch(html, /<script>|<style|style="|\son[a-z]+="/i);
  const css = await (await get('/app.css')).text();
  for (const c of ['.t-light', '.t-dark', '.t-rainbow', '.t-space', '.s-glass', '.cc-violet', '.sec.tint']) assert.ok(css.includes(c), c);
  const js = await (await get('/app.js')).text();
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function/);
  const res = await get('/');
  assert.match(res.headers.get('content-security-policy'), /default-src 'none'/);
});

// ------------------------------------------------------------------------------------------------ device mode (no Cloudflare Access)
const DEV_ENV = { KEY_REQUEST: KEY_REQ, KEY_RESPONSE: KEY_RES };
const dcall = (req) => handle(req, DEV_ENV, { store, fetcher: () => { throw new Error('no network in device mode'); } });

async function dsync(method, path, obj) {
  const { req, nonce } = await syncReq(method, path, obj, { token: 'unused' });
  const headers = new Headers(req.headers); headers.delete('cf-access-jwt-assertion');
  const res = await dcall(new Request(req.url, { method, headers, body: obj == null ? undefined : JSON.stringify(obj) }));
  return { res, nonce };
}
async function auth(body) {
  const { res } = await dsync('PUT', '/api/sync/auth', { v: 1, idle: 90, pair: null, remove: [], ...body });
  return res.status === 200 ? res.json() : res.status;
}
const pairing = async (code, name = 'Handy A', exp = Math.floor(Date.now() / 1000) + 600) => auth({ pair: { h: await hmacHex(KEY_REQ, `FL1-PAIR\n${code}`), exp, name } });
const pageReq = (path, { method = 'GET', body, headers = {} } = {}) => new Request(ORIGIN + path, { method,
  headers: method === 'POST' ? { origin: ORIGIN, 'content-type': 'application/json', 'x-fl-app': '1', 'sec-fetch-site': 'same-origin', 'cf-connecting-ip': '198.51.100.7', ...headers } : headers,
  body: body == null ? undefined : JSON.stringify(body) });
const tryCode = (code, headers) => dcall(pageReq('/api/pair', { method: 'POST', body: { code }, headers }));

test('device mode: page code is public, data needs a paired device', async () => {
  assert.equal((await dcall(pageReq('/'))).status, 200);
  assert.equal((await dcall(pageReq('/app.js'))).status, 200);
  const r = await dcall(pageReq('/api/lists'));
  assert.equal(r.status, 401);
  assert.deepEqual(await r.json(), { error: 'pair', decoy: true });
  assert.equal((await dcall(pageReq('/api/check', { method: 'POST', body: { id: uuid(), done: true } }))).status, 401);
});

test('device mode: one-time code pairs exactly one device, then the key works (header or cookie)', async () => {
  const snap = snapshot();
  assert.equal((await dsync('PUT', '/api/sync/lists', snap)).res.status, 200);
  await pairing('482913');
  const ok = await tryCode('482913');
  assert.equal(ok.status, 200);
  const { t } = await ok.json();
  assert.match(t, /^[A-Za-z0-9_-]{43}$/);
  const cookie = ok.headers.get('set-cookie');
  assert.match(cookie, /^__Host-fl=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=7776000; Secure; HttpOnly; SameSite=Strict$/);
  assert.equal((await tryCode('482913')).status, 400, 'code is used up');
  const byHeader = await dcall(pageReq('/api/lists', { headers: { 'x-fl-device': t } }));
  assert.equal(byHeader.status, 200);
  assert.equal((await byHeader.json()).lists[0].items.length, 2);
  assert.match(byHeader.headers.get('set-cookie'), /^__Host-fl=/, 'cookie renewed on every visit');
  assert.equal((await dcall(pageReq('/api/lists', { headers: { cookie: `x=1; __Host-fl=${t}` } }))).status, 200);
  const id = snap.lists[0].items[0].id;
  assert.equal((await dcall(pageReq('/api/check', { method: 'POST', body: { id, done: true }, headers: { 'x-fl-device': t } }))).status, 200);
  assert.equal((await dcall(pageReq('/api/check', { method: 'POST', body: { id, done: true }, headers: { 'x-fl-device': t, origin: 'https://evil.example' } }))).status, 403);
  // the device key never opens the sync side, and Home Assistant sees the device without its key
  assert.equal((await dcall(new Request(ORIGIN + '/api/sync/changes', { headers: { 'x-fl-device': t, cookie: `__Host-fl=${t}` } }))).status, 401);
  const devs = (await auth({})).devices;
  assert.equal(devs.length, 1);
  assert.deepEqual(Object.keys(devs[0]).sort(), ['created', 'id', 'name', 'seen']);
  assert.equal(devs[0].name, 'Handy A');
});

test('device mode: wrong codes of a stranger do not use up the code of the family', async () => {
  await pairing('121212');
  const stranger = { 'cf-connecting-ip': '203.0.113.50' };
  for (const c of ['000000', '000001', '000002']) assert.equal((await tryCode(c, stranger)).status, 400);
  assert.equal((await tryCode('121212', stranger)).status, 400, 'the stranger has no tries left');
  assert.equal((await tryCode('121212')).status, 200, 'the family still pairs');
  // in total at most PAIR_TRIES (20) per code, from any number of addresses
  await pairing('343434');
  for (let i = 0; i < 20; i += 1) assert.equal((await tryCode('000000', { 'cf-connecting-ip': `203.0.113.${100 + i}` })).status, 400);
  assert.equal((await tryCode('343434', { 'cf-connecting-ip': '192.0.2.1' })).status, 400, 'code used up after 20 tries');
});

test('device mode: data requests are rate-limited per address before the key check', async () => {
  const ip = { 'cf-connecting-ip': '203.0.113.77' };
  let last;
  for (let i = 0; i < 301; i += 1) last = await dcall(pageReq('/api/lists', { headers: { 'x-fl-device': 'x'.repeat(43), ...ip } }));
  assert.equal(last.status, 429);
  assert.equal((await dcall(pageReq('/api/check', { method: 'POST', body: { id: uuid(), done: true }, headers: ip }))).status, 429);
  assert.equal((await dcall(pageReq('/api/lists', { headers: { 'cf-connecting-ip': '203.0.113.78' } }))).status, 401, 'other addresses are not affected');
});

test('device mode: 3 tries per address, expiry, wrong format and rate limit', async () => {
  await pairing('111111');
  for (const c of ['000000', '000001', '000002']) assert.equal((await tryCode(c)).status, 400);
  assert.equal((await tryCode('111111')).status, 400, 'right code after 3 wrong tries is refused');
  await pairing('222222', 'x');
  store.pairing.exp = Math.floor(Date.now() / 1000) - 1;
  assert.equal((await tryCode('222222')).status, 400, 'expired');
  for (const c of ['12345', '1234567', 'abcdef', 123456]) assert.equal((await tryCode(c)).status, 400);
  assert.equal((await dcall(pageReq('/api/pair', { method: 'POST', body: { code: '123456', x: 1 } }))).status, 400);
  assert.equal((await tryCode('123456', { 'x-fl-app': '' })).status, 403);
  let last;
  for (let i = 0; i < 12; i += 1) last = await tryCode('999999', { 'cf-connecting-ip': '203.0.113.9' });
  assert.equal(last.status, 429);
});

test('device mode: Home Assistant removes devices, idle devices expire', async () => {
  await pairing('333333'); const a = (await (await tryCode('333333')).json()).t;
  await pairing('444444', 'Handy B'); const b = (await (await tryCode('444444')).json()).t;
  const devs = (await auth({})).devices;
  assert.equal(devs.length, 2);
  await auth({ remove: [devs.find((d) => d.name === 'Handy A').id] });
  assert.equal((await dcall(pageReq('/api/lists', { headers: { 'x-fl-device': a } }))).status, 401, 'removed at once');
  assert.equal((await dcall(pageReq('/api/lists', { headers: { 'x-fl-device': b } }))).status, 200);
  await auth({ idle: 7 });
  for (const d of store.devices.values()) d.seen -= 8 * 86400;
  assert.equal((await dcall(pageReq('/api/lists', { headers: { 'x-fl-device': b } }))).status, 401, 'unused for longer than the limit');
  assert.equal((await auth({})).devices.length, 0);
  await pairing('555555'); await tryCode('555555');
  await auth({ remove: 'all' });
  assert.equal((await auth({})).devices.length, 0);
});

test('device mode: auth sync is strict', async () => {
  const now = Math.floor(Date.now() / 1000); const h = 'a'.repeat(64);
  const bad = [
    { v: 1, idle: 90, pair: null }, { v: 1, idle: 5, pair: null, remove: [] }, { v: 1, idle: 90, pair: null, remove: ['x'] },
    { v: 1, idle: 90, pair: { h, exp: now + 3600, name: 'x' }, remove: [] }, { v: 1, idle: 90, pair: { h: 'zz', exp: now + 60, name: 'x' }, remove: [] },
    { v: 1, idle: 90, pair: { h, exp: now + 60, name: '<b>' }, remove: [] }, { v: 1, idle: 90, pair: { h, exp: now + 60, name: '' }, remove: [] },
    { v: 1, idle: 90, pair: { h, exp: now + 60, name: 'x', code: '1' }, remove: [] },
  ];
  for (const b of bad) assert.equal((await dsync('PUT', '/api/sync/auth', b)).res.status, 400, JSON.stringify(b));
  // in Access mode there is no pairing at all
  const { req } = await syncReq('PUT', '/api/sync/auth', { v: 1, idle: 90, pair: null, remove: [] });
  assert.equal((await call(req)).status, 404);
  assert.equal((await call(new Request(ORIGIN + '/api/pair', { method: 'POST', headers: { 'cf-access-jwt-assertion': await userJwt(), origin: ORIGIN,
    'content-type': 'application/json', 'x-fl-app': '1' }, body: '{"code":"123456"}' }))).status, 405);
});

test('search engines and AI crawlers are told to stay away', async () => {
  const r = await dcall(pageReq('/robots.txt'));
  assert.equal(await r.text(), 'User-agent: *\nDisallow: /\n');
  assert.match((await dcall(pageReq('/'))).headers.get('x-robots-tag'), /noindex, nofollow/);
  assert.match((await dcall(pageReq('/api/lists'))).headers.get('x-robots-tag'), /noindex/);
});

test('page script: regexes survive the template string (no lost backslashes)', async () => {
  const { APP_JS } = await import('../src/page.js');
  assert.ok(APP_JS.includes('/^#pair=([0-9]{6})$/'));
  assert.doesNotMatch(APP_JS, /\/\^?[^/\n]*\(d\{|\.replace\(\/D\//);
});

test('keys pasted with spaces or a line break still work', async () => {
  const env = { KEY_REQUEST: ` ${KEY_REQ.toUpperCase()}\n`, KEY_RESPONSE: `${KEY_RES} ` };
  const { req } = await syncReq('GET', '/api/sync/changes', null);
  const headers = new Headers(req.headers); headers.delete('cf-access-jwt-assertion');
  const res = await handle(new Request(req.url, { headers }), env, { store });
  assert.equal(res.status, 200);
});

test('app icons for iPhone and Android are PNG', async () => {
  for (const p of ['/apple-touch-icon.png', '/icon-192.png', '/icon-512.png']) {
    const r = await dcall(pageReq(p));
    assert.equal(r.status, 200, p);
    assert.equal(r.headers.get('content-type'), 'image/png');
    assert.deepEqual([...new Uint8Array(await r.arrayBuffer()).slice(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
  }
  assert.match(await (await dcall(pageReq('/'))).text(), /apple-touch-icon\.png/);
});

test('device mode: decoy setting from Home Assistant, old auth body still accepted', async () => {
  let r = await dcall(pageReq('/api/lists'));
  assert.deepEqual(await r.json(), { error: 'pair', decoy: true }, 'default: decoy page');
  assert.equal((await dsync('PUT', '/api/sync/auth', { v: 1, idle: 90, pair: null, remove: [], decoy: false })).res.status, 200);
  r = await dcall(pageReq('/api/lists'));
  assert.deepEqual(await r.json(), { error: 'pair', decoy: false });
  assert.equal((await dsync('PUT', '/api/sync/auth', { v: 1, idle: 90, pair: null, remove: [] })).res.status, 200, '0.4.0 body');
  assert.equal((await dsync('PUT', '/api/sync/auth', { v: 1, idle: 90, pair: null, remove: [], decoy: 'yes' })).res.status, 400);
  const html = await (await dcall(pageReq('/'))).text();
  assert.match(html, /<html lang="de" class="t-auto decoy">/);
  assert.match(html, /<title>Hallo<\/title>/);
});

test('limits count per IPv6 network', () => {
  assert.equal(network('203.0.113.9'), '203.0.113.9');
  assert.equal(network('unknown'), 'unknown');
  assert.equal(network('2001:db8:1:2:aaaa::1'), '2001:db8:1:2::/64');
  assert.equal(network('2001:0DB8:0001:0002:ffff:1:2:3'), network('2001:db8:1:2::9'));
  assert.notEqual(network('2001:db8:1:3::1'), network('2001:db8:1:2::1'));
  assert.equal(network('2001:db8::1'), '2001:db8:0:0::/64');
});
