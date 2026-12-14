// Data rules of the Worker: strict validation of the snapshot from Home Assistant and of the ticks from the page.
import { CC_CHOICES as UI_CC, COLOR_KEYS, HIDE_CHOICES as UI_HIDE } from '../../custom_components/family_lists/frontend/family-lists-style.js';

export const MAX_BODY = 1024 * 1024;
export const MAX_LISTS = 50;
export const MAX_ITEMS = 500;
export const MAX_CATS = 21;
export const PAIR_TRIES = 20; // tries per code in total (all addresses) ...
export const PAIR_TRIES_IP = 3; // ... and per address, so a stranger with wrong codes cannot use up the code of the family
const PAIR_WIN = 1e9; // rate rows with a window above this hold tries per code (window = end time of the code), see tryPairing
export const PAIR_TTL = 900; // a code from Home Assistant is valid 10 min; 15 min is the hard upper limit
export const IDLE_CHOICES = [0, 7, 30, 90, 180, 365];
export const MAX_DEVICES = 20;
const DEVICE_NAME = /^[^\u0000-\u001f\u007f<>"'`\\]{1,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const CAT = /^[a-z0-9_]{1,24}$/;
const KB = /^[a-z_]{0,24}$/;
export const UI_DEFAULT = Object.freeze({ cc: 'icon', hide: 5 });

export const isId = (v) => typeof v === 'string' && UUID.test(v);
const isStr = (v, max) => typeof v === 'string' && v.length <= max;
const exactKeys = (o, keys) => o && typeof o === 'object' && !Array.isArray(o)
  && Object.keys(o).length === keys.length && keys.every((k) => Object.prototype.hasOwnProperty.call(o, k));

/** Returns a clean copy of the snapshot or throws. Unknown fields anywhere are rejected. */
export function validateSnapshot(data) {
  // 0.1–0.3 sent no "ui"; 0.4 sends {cc, hide}
  const withUi = exactKeys(data, ['v', 'at', 'ui', 'lists']);
  if ((!withUi && !exactKeys(data, ['v', 'at', 'lists'])) || data.v !== 1 || !Number.isInteger(data.at) || data.at < 0) throw new Error('schema');
  let ui = { ...UI_DEFAULT };
  if (withUi) {
    if (!exactKeys(data.ui, ['cc', 'hide']) || !UI_CC.includes(data.ui.cc) || !UI_HIDE.includes(data.ui.hide)) throw new Error('schema');
    ui = { cc: data.ui.cc, hide: data.ui.hide };
  }
  if (!Array.isArray(data.lists) || data.lists.length > MAX_LISTS) throw new Error('schema');
  const seen = new Set();
  const lists = data.lists.map((l) => {
    if (!exactKeys(l, ['id', 'name', 'cats', 'items']) || !isId(l.id) || !isStr(l.name, 60)) throw new Error('schema');
    if (!Array.isArray(l.cats) || l.cats.length > MAX_CATS || !Array.isArray(l.items) || l.items.length > MAX_ITEMS) throw new Error('schema');
    const cats = l.cats.map((c) => {
      const styled = exactKeys(c, ['id', 'name', 'k', 'co']);
      if ((!styled && !exactKeys(c, ['id', 'name'])) || !CAT.test(c.id) || !isStr(c.name, 40)) throw new Error('schema');
      if (styled && (!KB.test(c.k) || (c.co !== '' && !COLOR_KEYS.includes(c.co)))) throw new Error('schema');
      return { id: c.id, name: c.name, k: styled ? c.k : '', co: styled ? c.co : '' };
    });
    const items = l.items.map((i) => {
      if (!exactKeys(i, ['id', 't', 'c', 'd']) || !isId(i.id) || !isStr(i.t, 200) || !CAT.test(i.c) || typeof i.d !== 'boolean') throw new Error('schema');
      if (seen.has(i.id)) throw new Error('schema');
      seen.add(i.id);
      return { id: i.id, t: i.t, c: i.c, d: i.d };
    });
    if (seen.has(l.id)) throw new Error('schema');
    seen.add(l.id);
    return { id: l.id, name: l.name, cats, items };
  });
  return { v: 1, at: data.at, ui, lists };
}

export function itemIndex(snapshot) {
  const idx = new Map();
  for (const l of (snapshot && snapshot.lists) || []) for (const i of l.items) idx.set(i.id, i);
  return idx;
}

/** After a new snapshot: drop ticks whose item is gone or that Home Assistant has taken over. */
export function staleChanges(snapshot, changes) {
  const idx = itemIndex(snapshot);
  return changes.filter((c) => { const it = idx.get(c.id); return !it || it.d === c.done; }).map((c) => c.id);
}

export function changesAnswer(snapshot, changes) {
  const idx = itemIndex(snapshot);
  const done = []; const undone = [];
  for (const c of changes) {
    const it = idx.get(c.id);
    if (!it || it.d === c.done) continue;
    (c.done ? done : undone).push(c.id);
  }
  return { v: 1, done: done.sort(), undone: undone.sort() };
}

/** What the page sees: the snapshot with the not yet synced ticks applied ("p" = pending). */
export function pageView(snapshot, changes) {
  if (!snapshot) return { v: 1, at: 0, ui: { ...UI_DEFAULT }, lists: [] };
  const pending = new Map(changes.map((c) => [c.id, c.done]));
  return {
    v: 1,
    at: snapshot.at,
    ui: snapshot.ui || { ...UI_DEFAULT },
    lists: snapshot.lists.map((l) => ({
      id: l.id, name: l.name, cats: l.cats,
      items: l.items.map((i) => {
        const p = pending.has(i.id) && pending.get(i.id) !== i.d;
        return { id: i.id, t: i.t, c: i.c, d: p ? pending.get(i.id) : i.d, p };
      }),
    })),
  };
}

export function validateCheck(data) {
  if (!exactKeys(data, ['id', 'done']) || !isId(data.id) || typeof data.done !== 'boolean') throw new Error('schema');
  return { id: data.id, done: data.done };
}

// ------------------------------------------------------------------------------------------------ storage
/** D1 storage. Every query uses bound parameters. */
export class D1Store {
  constructor(db) { this.db = db; }

  async getState() {
    const row = await this.db.prepare('SELECT rev, snapshot FROM state WHERE k = 1').first();
    return row ? { rev: row.rev, snapshot: JSON.parse(row.snapshot) } : null;
  }

  async putState(rev, snapshot) {
    await this.db.prepare('INSERT INTO state (k, rev, snapshot) VALUES (1, ?1, ?2) ON CONFLICT(k) DO UPDATE SET rev = ?1, snapshot = ?2')
      .bind(rev, JSON.stringify(snapshot)).run();
  }

  async listChanges() {
    const { results } = await this.db.prepare('SELECT id, done, at FROM changes ORDER BY at LIMIT 5000').all();
    return (results || []).map((r) => ({ id: r.id, done: !!r.done, at: r.at }));
  }

  async setChange(id, done, at) {
    await this.db.prepare('INSERT INTO changes (id, done, at) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET done = ?2, at = ?3')
      .bind(id, done ? 1 : 0, at).run();
  }

  async deleteChanges(ids) {
    if (!ids.length) return;
    await this.db.batch(ids.map((id) => this.db.prepare('DELETE FROM changes WHERE id = ?1').bind(id)));
  }

  /** true if the nonce was new (stored), false if it was seen before (replay). */
  async useNonce(nonce, now) {
    await this.db.prepare('DELETE FROM nonces WHERE at < ?1').bind(now - 600).run();
    const res = await this.db.prepare('INSERT OR IGNORE INTO nonces (n, at) VALUES (?1, ?2)').bind(nonce, now).run();
    return !!(res && res.meta && res.meta.changes === 1);
  }

  /** Count a hit in the current minute; returns the count. */
  async hit(key, now) {
    const win = Math.floor(now / 60);
    await this.db.prepare('DELETE FROM rate WHERE win < ?1').bind(win - 1).run();
    const row = await this.db.prepare('INSERT INTO rate (k, win, n) VALUES (?1, ?2, 1) ON CONFLICT(k, win) DO UPDATE SET n = n + 1 RETURNING n')
      .bind(key, win).first();
    return row ? row.n : 1;
  }

  // ---- devices (sign-in with a one-time code)
  async setPairing(p) {
    if (!p) { await this.db.prepare('DELETE FROM pairing WHERE k = 1').run(); return; }
    await this.db.prepare('INSERT INTO pairing (k, h, exp, tries, name) VALUES (1, ?1, ?2, 0, ?3) ON CONFLICT(k) DO UPDATE SET h = ?1, exp = ?2, tries = 0, name = ?3')
      .bind(p.h, p.exp, p.name).run();
  }

  /** Counts one attempt of one address (`who`, a hash) and returns the pairing, or null (no valid code, or too many tries:
   * PAIR_TRIES_IP for this address, PAIR_TRIES in total). The tries per address live in the rate table with the end time of
   * the code as window: minute windows are much smaller, so hit() never removes them. */
  async tryPairing(now, who) {
    const p = await this.db.prepare('SELECT h, exp FROM pairing WHERE k = 1 AND tries < ?1 AND exp > ?2').bind(PAIR_TRIES, now).first();
    if (!p) return null;
    await this.db.prepare('DELETE FROM rate WHERE win > ?1 AND win <= ?2').bind(PAIR_WIN, now).run();
    const mine = await this.db.prepare('INSERT INTO rate (k, win, n) VALUES (?1, ?2, 1) ON CONFLICT(k, win) DO UPDATE SET n = n + 1 RETURNING n')
      .bind(`t${who}${p.h.slice(0, 16)}`, p.exp).first();
    if (mine && mine.n > PAIR_TRIES_IP) return null;
    const row = await this.db.prepare('UPDATE pairing SET tries = tries + 1 WHERE k = 1 AND h = ?1 AND tries < ?2 AND exp > ?3 RETURNING h, name')
      .bind(p.h, PAIR_TRIES, now).first();
    return row || null;
  }

  /** Uses the code up. true only for the first caller. */
  async takePairing(h) {
    const res = await this.db.prepare('DELETE FROM pairing WHERE k = 1 AND h = ?1').bind(h).run();
    return !!(res && res.meta && res.meta.changes === 1);
  }

  async listDevices() {
    const { results } = await this.db.prepare('SELECT id, name, created, seen FROM devices ORDER BY created LIMIT 100').all();
    return results || [];
  }

  async addDevice(d) {
    await this.db.prepare('INSERT INTO devices (id, h, name, created, seen) VALUES (?1, ?2, ?3, ?4, ?4)').bind(d.id, d.h, d.name, d.created).run();
  }

  async deviceByHash(h) { return (await this.db.prepare('SELECT id, name, created, seen FROM devices WHERE h = ?1').bind(h).first()) || null; }

  async touchDevice(id, seen) { await this.db.prepare('UPDATE devices SET seen = ?2 WHERE id = ?1').bind(id, seen).run(); }

  async removeDevices(ids) {
    if (ids === 'all') { await this.db.prepare('DELETE FROM devices').run(); return; }
    if (!ids.length) return;
    await this.db.batch(ids.map((id) => this.db.prepare('DELETE FROM devices WHERE id = ?1').bind(id)));
  }

  async getConf(k) { const row = await this.db.prepare('SELECT v FROM conf WHERE k = ?1').bind(k).first(); return row ? row.v : null; }

  async setConf(k, v) { await this.db.prepare('INSERT INTO conf (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?2').bind(k, String(v)).run(); }
}

/** Same interface in memory (tests). */
export class MemoryStore {
  constructor() { this.state = null; this.changes = new Map(); this.nonces = new Map(); this.rate = new Map(); this.pairing = null; this.tries = new Map(); this.devices = new Map(); this.conf = new Map(); }

  async getState() { return this.state ? JSON.parse(JSON.stringify(this.state)) : null; }

  async putState(rev, snapshot) { this.state = { rev, snapshot: JSON.parse(JSON.stringify(snapshot)) }; }

  async listChanges() { return [...this.changes.entries()].map(([id, c]) => ({ id, ...c })); }

  async setChange(id, done, at) { this.changes.set(id, { done, at }); }

  async deleteChanges(ids) { ids.forEach((id) => this.changes.delete(id)); }

  async useNonce(nonce, now) {
    for (const [n, at] of this.nonces) if (at < now - 600) this.nonces.delete(n);
    if (this.nonces.has(nonce)) return false;
    this.nonces.set(nonce, now); return true;
  }

  async hit(key, now) {
    const k = `${key}|${Math.floor(now / 60)}`;
    this.rate.set(k, (this.rate.get(k) || 0) + 1);
    return this.rate.get(k);
  }

  async setPairing(p) { this.pairing = p ? { ...p, tries: 0 } : null; }

  async tryPairing(now, who) {
    const p = this.pairing;
    if (!p || p.tries >= PAIR_TRIES || p.exp <= now) return null;
    const k = `${who}|${p.h}`; const mine = (this.tries.get(k) || 0) + 1; this.tries.set(k, mine);
    if (mine > PAIR_TRIES_IP) return null;
    p.tries += 1; return { h: p.h, name: p.name };
  }

  async takePairing(h) { if (this.pairing && this.pairing.h === h) { this.pairing = null; return true; } return false; }

  async listDevices() { return [...this.devices.values()].map(({ id, name, created, seen }) => ({ id, name, created, seen })); }

  async addDevice(d) { this.devices.set(d.id, { ...d, seen: d.created }); }

  async deviceByHash(h) { const d = [...this.devices.values()].find((x) => x.h === h); return d ? { id: d.id, name: d.name, created: d.created, seen: d.seen } : null; }

  async touchDevice(id, seen) { const d = this.devices.get(id); if (d) d.seen = seen; }

  async removeDevices(ids) { if (ids === 'all') this.devices.clear(); else ids.forEach((id) => this.devices.delete(id)); }

  async getConf(k) { return this.conf.has(k) ? this.conf.get(k) : null; }

  async setConf(k, v) { this.conf.set(k, String(v)); }
}

/** PUT /api/sync/auth from Home Assistant: {v, idle, pair: null | {h, exp, name}, remove: [ids] | 'all'}. */
export function validateAuth(data, now) {
  // 0.4.0 sent no "decoy"; 0.4.2 sends it
  const withDecoy = exactKeys(data, ['v', 'idle', 'pair', 'remove', 'decoy']);
  if ((!withDecoy && !exactKeys(data, ['v', 'idle', 'pair', 'remove'])) || data.v !== 1 || !IDLE_CHOICES.includes(data.idle)) throw new Error('schema');
  if (withDecoy && typeof data.decoy !== 'boolean') throw new Error('schema');
  const p = data.pair;
  if (p !== null && (!exactKeys(p, ['h', 'exp', 'name']) || !/^[0-9a-f]{64}$/.test(p.h) || !Number.isInteger(p.exp)
    || p.exp <= now || p.exp > now + PAIR_TTL || typeof p.name !== 'string' || !DEVICE_NAME.test(p.name))) throw new Error('schema');
  const r = data.remove;
  if (r !== 'all' && (!Array.isArray(r) || r.length > 100 || !r.every((id) => typeof id === 'string' && UUID.test(id)))) throw new Error('schema');
  return { idle: data.idle, pair: p && { h: p.h, exp: p.exp, name: p.name }, remove: r, decoy: withDecoy ? data.decoy : null };
}

export function validatePair(data) {
  if (!exactKeys(data, ['code']) || typeof data.code !== 'string' || !/^\d{6}$/.test(data.code)) throw new Error('schema');
  return data.code;
}
