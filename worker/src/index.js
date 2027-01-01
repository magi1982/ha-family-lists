// Family Lists – Cloudflare Worker (also runs as Cloudflare Pages _worker.js).
//
//  Browser                                                    Home Assistant (HMAC A/B, + Access service token in Access mode)
//    GET  /                 page (code only, no data)            PUT /api/sync/lists    snapshot of the lists
//    POST /api/pair         one-time code -> device key          GET /api/sync/changes  ticks not yet taken over
//    GET  /api/lists        lists with pending ticks             PUT /api/sync/auth     pairing code, remove devices, list devices
//    POST /api/check        tick / untick one item
//
// Sign-in: "device" mode (default) – a phone is paired once with a 6-digit code made in Home Assistant (single use,
// 10 min, 3 tries per address, 20 in total) and then carries a random 256-bit device key. "access" mode – Cloudflare Access in front (set ACCESS_AUD).
//
// The Worker never contacts Home Assistant. It only stores what Home Assistant sends and the ticks from the page.

import { hmacHex, sha256Hex, signResponse, verifyAccessJwt, verifyRequest } from './security.js';
import { D1Store, IDLE_CHOICES, MAX_BODY, MAX_DEVICES, changesAnswer, itemIndex, pageView, staleChanges, validateAuth, validateCheck, validatePair, validateSnapshot } from './logic.js';
import { APP_CSS, APP_JS, ICON_SVG, INDEX_HTML, MANIFEST } from './page.js';
import { APPLE_TOUCH_PNG, ICON_192_PNG, ICON_512_PNG } from './icons.js';

const png = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const PNGS = { '/apple-touch-icon.png': png(APPLE_TOUCH_PNG), '/apple-touch-icon-precomposed.png': png(APPLE_TOUCH_PNG),
  '/icon-192.png': png(ICON_192_PNG), '/icon-512.png': png(ICON_512_PNG) };

const RATE_PER_MINUTE = 120;
const PAIR_RATE_IP = 10; // code attempts per minute and address – the 3 tries per code are the real limit
const PAIR_RATE_ALL = 30;
const API_RATE_IP = 300; // page requests per minute and address, counted before the device key is checked
const COOKIE = '__Host-fl';
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const DEFAULT_IDLE = 90;
const utf8 = new TextEncoder();

const BASE_HEADERS = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai',
};
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; "
  + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function respond(body, status = 200, type = 'application/json; charset=utf-8', extra = {}) {
  return new Response(body, { status, headers: { ...BASE_HEADERS, 'Content-Type': type, 'Content-Security-Policy': CSP, ...extra } });
}
const json = (obj, status = 200, extra = {}) => respond(JSON.stringify(obj), status, 'application/json; charset=utf-8', extra);
const fail = (status, code) => json({ error: code }, status);

async function readBody(request, max) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > max) throw new Error('too_large');
  const buf = new Uint8Array(await request.arrayBuffer());
  if (buf.length > max) throw new Error('too_large');
  return buf;
}

function config(env) {
  const emails = String(env.ALLOWED_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return { mode: env.ACCESS_AUD ? 'access' : 'device', team: env.ACCESS_TEAM_DOMAIN, aud: env.ACCESS_AUD, emails,
    serviceId: env.SERVICE_TOKEN_CLIENT_ID,
    // pasted secrets often carry a space or line break – keys are hex only, so trim and lower-case
    keyReq: String(env.KEY_REQUEST || '').trim().toLowerCase(), keyRes: String(env.KEY_RESPONSE || '').trim().toLowerCase() };
}

function configured(cfg) {
  if (!cfg.keyReq || !cfg.keyRes || cfg.keyReq === cfg.keyRes) return false;
  return cfg.mode === 'device' || !!(cfg.team && cfg.aud && cfg.serviceId && cfg.emails.length);
}

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const pairHash = (cfg, code) => hmacHex(cfg.keyReq, `FL1-PAIR\n${code}`);
const sameHex = (a, b) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i += 1) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };

function cookieOf(request) {
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return v.join('=');
  }
  return '';
}

async function idleDays(store) {
  const raw = await store.getConf('idle');
  return raw !== null && IDLE_CHOICES.includes(Number(raw)) ? Number(raw) : DEFAULT_IDLE;
}

function deviceCookie(token, idle) {
  const age = idle ? idle * 86400 : 400 * 86400; // browsers keep cookies at most 400 days; renewed on every visit
  return `${COOKIE}=${token}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`;
}

/** Device mode: the key from the X-FL-Device header (app storage) or the cookie. Expired devices are removed. */
async function deviceOf(request, store, now) {
  const token = request.headers.get('x-fl-device') || cookieOf(request);
  if (!TOKEN.test(token)) return null;
  const dev = await store.deviceByHash(await sha256Hex(utf8.encode(token)));
  if (!dev) return null;
  const idle = await idleDays(store);
  if (idle && dev.seen < now - idle * 86400) { await store.removeDevices([dev.id]); return null; }
  return { kind: 'user', id: dev.id, token, seen: dev.seen, idle };
}

/** IPv6: one customer owns a whole /64 network, so the limits count per network and not per address. */
export function network(ip) {
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [head, tail] = ip.toLowerCase().split('%')[0].split('::');
  const a = head ? head.split(':') : [];
  const b = tail ? tail.split(':') : [];
  const full = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return full.slice(0, 4).map((h) => h.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

/** Short hash of the client network (never stored in clear). */
async function ipKey(request) {
  return (await sha256Hex(utf8.encode(network(request.headers.get('cf-connecting-ip') || 'unknown')))).slice(0, 16);
}

async function identify(request, cfg, fetcher) {
  const claims = await verifyAccessJwt(request.headers.get('cf-access-jwt-assertion'), { team: cfg.team, aud: cfg.aud, fetcher });
  if (claims.common_name) return claims.common_name === cfg.serviceId && cfg.serviceId ? { kind: 'service' } : null;
  const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : '';
  return email && cfg.emails.includes(email) ? { kind: 'user', email } : null;
}

// ------------------------------------------------------------------------------------------------ Home Assistant
async function handleSync(request, url, cfg, store) {
  const method = request.method;
  const path = url.pathname;
  const authPath = method === 'PUT' && path === '/api/sync/auth' && cfg.mode === 'device';
  if (!((method === 'PUT' && path === '/api/sync/lists') || (method === 'GET' && path === '/api/sync/changes') || authPath)) return fail(404, 'not_found');
  if (url.search) return fail(400, 'query');
  let body;
  try { body = method === 'PUT' ? await readBody(request, MAX_BODY) : new Uint8Array(0); } catch (e) { return fail(413, 'too_large'); }
  let sig;
  try { sig = await verifyRequest(cfg.keyReq, method, path, request.headers, body); } catch (e) { return fail(401, 'signature'); }
  if (!(await store.useNonce(sig.nonce, Math.floor(Date.now() / 1000)))) return fail(401, 'replay');

  let answer;
  if (authPath) {
    const now = Math.floor(Date.now() / 1000);
    let auth;
    try { auth = validateAuth(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body)), now); } catch (e) { return fail(400, 'schema'); }
    await store.setConf('idle', auth.idle);
    if (auth.decoy !== null) await store.setConf('decoy', auth.decoy ? '1' : '0');
    await store.removeDevices(auth.remove);
    if (auth.pair) await store.setPairing(auth.pair);
    answer = { v: 1, devices: await store.listDevices() };
  } else if (method === 'PUT') {
    let snapshot;
    try { snapshot = validateSnapshot(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body))); } catch (e) { return fail(400, 'schema'); }
    const prev = await store.getState();
    const rev = (prev ? prev.rev : 0) + 1;
    await store.putState(rev, snapshot);
    await store.deleteChanges(staleChanges(snapshot, await store.listChanges()));
    answer = { v: 1, rev };
  } else {
    const state = await store.getState();
    answer = changesAnswer(state && state.snapshot, await store.listChanges());
  }
  const out = utf8.encode(JSON.stringify(answer));
  return respond(out, 200, 'application/json; charset=utf-8', await signResponse(cfg.keyRes, sig.nonce, 200, out));
}

// ------------------------------------------------------------------------------------------------ page
function sameOrigin(request, url) {
  const origin = request.headers.get('origin');
  const site = request.headers.get('sec-fetch-site');
  return origin === url.origin && (!site || site === 'same-origin') && request.headers.get('x-fl-app') === '1'
    && (request.headers.get('content-type') || '').split(';')[0].trim() === 'application/json';
}

/** Page code and icons: the same for everyone, contain no data. */
function asset(request, url) {
  if (request.method !== 'GET') return null;
  const path = url.pathname;
  if (path === '/' || path === '/index.html') return respond(INDEX_HTML, 200, 'text/html; charset=utf-8');
  if (path === '/app.js') return respond(APP_JS, 200, 'text/javascript; charset=utf-8');
  if (path === '/app.css') return respond(APP_CSS, 200, 'text/css; charset=utf-8');
  if (path === '/icon.svg') return respond(ICON_SVG, 200, 'image/svg+xml');
  if (path === '/manifest.webmanifest') return respond(MANIFEST, 200, 'application/manifest+json');
  if (PNGS[path]) return respond(PNGS[path], 200, 'image/png');
  if (path === '/robots.txt') return respond('User-agent: *\nDisallow: /\n', 200, 'text/plain; charset=utf-8');
  return null;
}

async function handlePair(request, url, cfg, store) {
  if (!sameOrigin(request, url)) return fail(403, 'origin');
  const now = Math.floor(Date.now() / 1000);
  const who = await ipKey(request);
  if ((await store.hit(`p${who}`, now)) > PAIR_RATE_IP
    || (await store.hit('pair', now)) > PAIR_RATE_ALL) return fail(429, 'rate');
  let code;
  try { code = validatePair(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readBody(request, 256)))); } catch (e) { return fail(400, 'schema'); }
  const pairing = await store.tryPairing(now, who); // counts the attempt; null when there is no valid code (expired, used, too many tries)
  const h = await pairHash(cfg, code);
  if (!pairing || !sameHex(h, pairing.h) || !(await store.takePairing(h))) return fail(400, 'code');
  if ((await store.listDevices()).length >= MAX_DEVICES) return fail(409, 'too_many_devices');
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  await store.addDevice({ id: crypto.randomUUID(), h: await sha256Hex(utf8.encode(token)), name: pairing.name, created: now });
  return json({ ok: true, t: token }, 200, { 'Set-Cookie': deviceCookie(token, await idleDays(store)) });
}

async function handleUser(request, url, user, store) {
  const { method } = request; const path = url.pathname;
  if (method === 'GET' && path === '/api/lists') {
    const state = await store.getState();
    const extra = {};
    if (user.id) { // device: "last seen" at most once an hour, cookie renewed (sliding)
      const now = Math.floor(Date.now() / 1000);
      if (now - user.seen > 3600) await store.touchDevice(user.id, now);
      extra['Set-Cookie'] = deviceCookie(user.token, user.idle);
    }
    return json(pageView(state && state.snapshot, await store.listChanges()), 200, extra);
  }
  if (method === 'POST' && path === '/api/check') {
    if (!sameOrigin(request, url)) return fail(403, 'origin');
    const now = Math.floor(Date.now() / 1000);
    if ((await store.hit((await sha256Hex(utf8.encode(user.id || user.email))).slice(0, 16), now)) > RATE_PER_MINUTE) return fail(429, 'rate');
    let check;
    try { check = validateCheck(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readBody(request, 1024)))); } catch (e) { return fail(400, 'schema'); }
    const state = await store.getState();
    const item = itemIndex(state && state.snapshot).get(check.id);
    if (!item) return fail(404, 'unknown_item');
    if (item.d === check.done) await store.deleteChanges([check.id]); // undo before the sync: nothing to send
    else await store.setChange(check.id, check.done, now);
    return json({ id: check.id, d: check.done, p: item.d !== check.done });
  }
  return fail(method === 'GET' ? 404 : 405, method === 'GET' ? 'not_found' : 'method');
}

export async function handle(request, env, { store = new D1Store(env.DB), fetcher = fetch } = {}) {
  const url = new URL(request.url);
  if (url.protocol !== 'https:') return fail(400, 'https');
  const cfg = config(env);
  if (!configured(cfg)) return fail(503, 'not_configured');
  if (cfg.mode === 'device') {
    try {
      if (url.pathname.startsWith('/api/sync/')) return await handleSync(request, url, cfg, store);
      const page = asset(request, url);
      if (page) return page;
      if (request.method === 'POST' && url.pathname === '/api/pair') return await handlePair(request, url, cfg, store);
      if (!url.pathname.startsWith('/api/')) return fail(404, 'not_found');
      const now = Math.floor(Date.now() / 1000);
      if ((await store.hit(`a${await ipKey(request)}`, now)) > API_RATE_IP) return fail(429, 'rate'); // also before the key check
      const dev = await deviceOf(request, store, now);
      // without a paired device: no data – only whether to show the decoy page (setting in Home Assistant)
      if (!dev) return json({ error: 'pair', decoy: (await store.getConf('decoy')) !== '0' }, 401);
      return await handleUser(request, url, dev, store);
    } catch (e) {
      return fail(500, 'error');
    }
  }
  let who;
  try { who = await identify(request, cfg, fetcher); } catch (e) { who = null; }
  if (!who) return fail(403, 'forbidden');
  try {
    if (url.pathname.startsWith('/api/sync/')) return who.kind === 'service' ? await handleSync(request, url, cfg, store) : fail(403, 'forbidden');
    if (who.kind !== 'user') return fail(403, 'forbidden');
    return asset(request, url) || await handleUser(request, url, who, store);
  } catch (e) {
    return fail(500, 'error'); // never echo details
  }
}

export default { fetch: (request, env) => handle(request, env) };
