// Family Lists – Cloudflare Worker.
//
//  Browser (behind Cloudflare Access, allowed e-mail only)      Home Assistant (Access service token + HMAC)
//    GET  /                 page                                  PUT /api/sync/lists    snapshot of the lists
//    GET  /api/lists        lists with pending ticks              GET /api/sync/changes  ticks not yet taken over
//    POST /api/check        tick / untick one item
//
// The Worker never contacts Home Assistant. It only stores what Home Assistant sends and the ticks from the page.

import { sha256Hex, signResponse, verifyAccessJwt, verifyRequest } from './security.js';
import { D1Store, MAX_BODY, changesAnswer, itemIndex, pageView, staleChanges, validateCheck, validateSnapshot } from './logic.js';
import { APP_CSS, APP_JS, ICON_SVG, INDEX_HTML, MANIFEST } from './page.js';

const RATE_PER_MINUTE = 120;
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
  return { team: env.ACCESS_TEAM_DOMAIN, aud: env.ACCESS_AUD, emails, serviceId: env.SERVICE_TOKEN_CLIENT_ID,
    keyReq: env.KEY_REQUEST, keyRes: env.KEY_RESPONSE };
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
  if (!((method === 'PUT' && path === '/api/sync/lists') || (method === 'GET' && path === '/api/sync/changes'))) return fail(404, 'not_found');
  if (url.search) return fail(400, 'query');
  let body;
  try { body = method === 'PUT' ? await readBody(request, MAX_BODY) : new Uint8Array(0); } catch (e) { return fail(413, 'too_large'); }
  let sig;
  try { sig = await verifyRequest(cfg.keyReq, method, path, request.headers, body); } catch (e) { return fail(401, 'signature'); }
  if (!(await store.useNonce(sig.nonce, Math.floor(Date.now() / 1000)))) return fail(401, 'replay');

  let answer;
  if (method === 'PUT') {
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

async function handleUser(request, url, user, store) {
  const { method } = request; const path = url.pathname;
  if (method === 'GET') {
    if (path === '/' || path === '/index.html') return respond(INDEX_HTML, 200, 'text/html; charset=utf-8');
    if (path === '/app.js') return respond(APP_JS, 200, 'text/javascript; charset=utf-8');
    if (path === '/app.css') return respond(APP_CSS, 200, 'text/css; charset=utf-8');
    if (path === '/icon.svg') return respond(ICON_SVG, 200, 'image/svg+xml');
    if (path === '/manifest.webmanifest') return respond(MANIFEST, 200, 'application/manifest+json');
    if (path === '/api/lists') {
      const state = await store.getState();
      return json(pageView(state && state.snapshot, await store.listChanges()));
    }
    return fail(404, 'not_found');
  }
  if (method === 'POST' && path === '/api/check') {
    if (!sameOrigin(request, url)) return fail(403, 'origin');
    const now = Math.floor(Date.now() / 1000);
    if ((await store.hit((await sha256Hex(utf8.encode(user.email))).slice(0, 16), now)) > RATE_PER_MINUTE) return fail(429, 'rate');
    let check;
    try { check = validateCheck(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readBody(request, 1024)))); } catch (e) { return fail(400, 'schema'); }
    const state = await store.getState();
    const item = itemIndex(state && state.snapshot).get(check.id);
    if (!item) return fail(404, 'unknown_item');
    if (item.d === check.done) await store.deleteChanges([check.id]); // undo before the sync: nothing to send
    else await store.setChange(check.id, check.done, now);
    return json({ id: check.id, d: check.done, p: item.d !== check.done });
  }
  return fail(405, 'method');
}

export async function handle(request, env, { store = new D1Store(env.DB), fetcher = fetch } = {}) {
  const url = new URL(request.url);
  if (url.protocol !== 'https:') return fail(400, 'https');
  const cfg = config(env);
  if (!cfg.team || !cfg.aud || !cfg.serviceId || !cfg.keyReq || !cfg.keyRes || cfg.keyReq === cfg.keyRes || !cfg.emails.length) {
    return fail(503, 'not_configured');
  }
  let who;
  try { who = await identify(request, cfg, fetcher); } catch (e) { who = null; }
  if (!who) return fail(403, 'forbidden');
  try {
    if (url.pathname.startsWith('/api/sync/')) return who.kind === 'service' ? await handleSync(request, url, cfg, store) : fail(403, 'forbidden');
    if (who.kind !== 'user') return fail(403, 'forbidden');
    return await handleUser(request, url, who, store);
  } catch (e) {
    return fail(500, 'error'); // never echo details
  }
}

export default { fetch: (request, env) => handle(request, env) };
