// End-to-end tests of the Worker with an in-memory store and a fake Cloudflare Access (real RS256 + HMAC).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/index.js';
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
  for (const missing of ['ACCESS_AUD', 'KEY_REQUEST', 'ALLOWED_EMAILS', 'SERVICE_TOKEN_CLIENT_ID']) {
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
