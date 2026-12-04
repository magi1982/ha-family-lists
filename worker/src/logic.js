// Data rules of the Worker: strict validation of the snapshot from Home Assistant and of the ticks from the page.
import { CC_CHOICES as UI_CC, COLOR_KEYS, HIDE_CHOICES as UI_HIDE } from '../../custom_components/family_lists/frontend/family-lists-style.js';

export const MAX_BODY = 1024 * 1024;
export const MAX_LISTS = 50;
export const MAX_ITEMS = 500;
export const MAX_CATS = 21;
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
}

/** Same interface in memory (tests). */
export class MemoryStore {
  constructor() { this.state = null; this.changes = new Map(); this.nonces = new Map(); this.rate = new Map(); }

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
}
