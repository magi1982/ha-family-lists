// The single-file build (dist/worker.js, pasted into the Cloudflare dashboard) against a real SQLite database
// that behaves like D1 – checks the bundle and every SQL statement of D1Store.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../dist/worker.js';
import { hmacHex, requestBase } from '../src/security.js';

const enc = new TextEncoder();
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

class FakeD1 {
  constructor() { this.db = new DatabaseSync(':memory:'); this.db.exec(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')); }
  prepare(sql) {
    const db = this.db;
    const make = (args) => ({
      bind: (...a) => make(a),
      first: async () => db.prepare(sql).get(...args) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...args) }),
      run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
    });
    return make([]);
  }
  async batch(stmts) { for (const s of stmts) await s.run(); }
}

test('bundle runs end to end on a D1-like database', async () => {
  const TEAM = 't.cloudflareaccess.com'; const AUD = 'a'; const KREQ = hex(32); const KRES = hex(32);
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k' };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ keys: [jwk] }));
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const jwt = async (claims) => { const h = b64({ alg: 'RS256', kid: 'k' }); const c = b64({ iss: `https://${TEAM}`, aud: [AUD], exp: Math.floor(Date.now() / 1000) + 600, ...claims });
    return `${h}.${c}.${Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, enc.encode(`${h}.${c}`))).toString('base64url')}`; };
  const env = { DB: new FakeD1(), ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, SERVICE_TOKEN_CLIENT_ID: 's', KEY_REQUEST: KREQ, KEY_RESPONSE: KRES, ALLOWED_EMAILS: 'user@example.org' };
  const O = 'https://lists.example.org';
  async function sync(method, path, obj) {
    const body = obj ? enc.encode(JSON.stringify(obj)) : new Uint8Array(0); const ts = Math.floor(Date.now() / 1000); const nonce = hex(16);
    const headers = { 'cf-access-jwt-assertion': await jwt({ common_name: 's' }), 'x-fl-time': String(ts), 'x-fl-nonce': nonce,
      'x-fl-signature': await hmacHex(KREQ, await requestBase(method, path, ts, nonce, body)) };
    return worker.fetch(new Request(O + path, { method, headers, body: obj ? body : undefined }), env);
  }
  try {
    const id = crypto.randomUUID(); const lid = crypto.randomUUID();
    const snap = { v: 1, at: 1, lists: [{ id: lid, name: 'Einkauf', cats: [{ id: 'other', name: 'Sonstiges' }], items: [{ id, t: 'Milch', c: 'other', d: false }] }] };
    let r = await sync('PUT', '/api/sync/lists', snap); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { v: 1, rev: 1 });
    r = await sync('PUT', '/api/sync/lists', snap); assert.equal((await r.json()).rev, 2);
    const user = { 'cf-access-jwt-assertion': await jwt({ email: 'user@example.org' }) };
    r = await worker.fetch(new Request(O + '/api/check', { method: 'POST', headers: { ...user, origin: O, 'content-type': 'application/json', 'x-fl-app': '1' }, body: JSON.stringify({ id, done: true }) }), env);
    assert.equal(r.status, 200);
    r = await sync('GET', '/api/sync/changes'); assert.deepEqual(await r.json(), { v: 1, done: [id], undone: [] });
    r = await worker.fetch(new Request(O + '/api/lists', { headers: user }), env);
    assert.deepEqual((await r.json()).lists[0].items[0], { id, t: 'Milch', c: 'other', d: true, p: true });
    snap.lists[0].items[0].d = true; await sync('PUT', '/api/sync/lists', snap);
    r = await sync('GET', '/api/sync/changes'); assert.deepEqual(await r.json(), { v: 1, done: [], undone: [] });
    r = await worker.fetch(new Request(O + '/', { headers: user }), env); assert.equal(r.status, 200);
    assert.equal((await worker.fetch(new Request(O + '/'), env)).status, 403);
  } finally { globalThis.fetch = realFetch; }
});

test('dist/worker.js is up to date with src', async () => {
  const before = fs.readFileSync(new URL('../dist/worker.js', import.meta.url), 'utf8');
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, [new URL('../../tools/bundle.mjs', import.meta.url).pathname]);
  assert.equal(fs.readFileSync(new URL('../dist/worker.js', import.meta.url), 'utf8'), before, 'run: node tools/bundle.mjs');
});

test('dist/_worker.js (Cloudflare Pages) is the same file as dist/worker.js', () => {
  assert.equal(fs.readFileSync(new URL('../dist/_worker.js', import.meta.url), 'utf8'),
    fs.readFileSync(new URL('../dist/worker.js', import.meta.url), 'utf8'));
});
