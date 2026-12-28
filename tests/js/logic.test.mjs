// Shared panel/card helpers (family-lists-logic.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD_DEFAULTS, ICON, TXT, ago, cardConfig, fmt, groupItems, moveList, pickList, visibleLists } from '../../custom_components/family_lists/frontend/family-lists-logic.js';

test('card config: defaults, valid values kept, everything else dropped', () => {
  assert.deepEqual(cardConfig(undefined), { ...CARD_DEFAULTS });
  assert.deepEqual(cardConfig('x'), { ...CARD_DEFAULTS });
  const c = cardConfig({ type: 'custom:family-lists-card', list: 'todo.einkauf', start_list: 'todo.x', show_tabs: false, compact: true,
    columns: 2, background: 'card', height: '100vh', show_add: 'yes', evil: '<script>' });
  assert.equal(c.list, 'todo.einkauf'); assert.equal(c.start_list, 'todo.x'); assert.equal(c.show_tabs, false); assert.equal(c.compact, true);
  assert.equal(c.columns, '2'); assert.equal(c.background, 'card'); assert.equal(c.height, '100vh'); assert.equal(c.show_add, true);
  assert.equal('evil' in c, false); assert.equal('type' in c, false);
});

test('card config rejects bad entity ids, sizes and css injection', () => {
  const c = cardConfig({ list: 'light.kitchen', start_list: 'todo.a;b', columns: '9', background: 'red', height: '100%;background:url(x)' });
  assert.deepEqual(c, { ...CARD_DEFAULTS });
  for (const h of ['auto', '600px', '100vh', '80%', '50dvh']) assert.equal(cardConfig({ height: h }).height, h);
});

test('visible lists and selection', () => {
  const ls = [{ id: 'todo.a' }, { id: 'todo.b' }, { id: 'todo.c' }];
  assert.deepEqual(visibleLists(ls, cardConfig({ list: 'todo.b' })), [{ id: 'todo.b' }]);
  assert.equal(visibleLists(ls, cardConfig({ list: 'todo.z' })).length, 0);
  assert.equal(visibleLists(ls, null).length, 3);
  assert.equal(pickList(ls, 'todo.c', 'todo.b').id, 'todo.c');
  assert.equal(pickList(ls, 'todo.gone', 'todo.b').id, 'todo.b');
  assert.equal(pickList(ls, null, '').id, 'todo.a');
  assert.equal(pickList([], 'x', 'y'), null);
});

test('items are grouped by category in category order, unknown ones are pending', () => {
  const list = { categories: [{ id: 'dairy', name: 'Milch', icon: 'mdi:cheese' }, { id: 'produce', name: 'Obst' }, { id: 'other', name: 'Sonstiges' }],
    map: { Milch: 'dairy', Apfel: 'produce', Kerzen: 'other', Alt: 'gone' } };
  const items = [{ summary: 'Apfel', status: 'needs_action' }, { summary: 'Milch', status: 'needs_action' }, { summary: 'Neu', status: 'needs_action' },
    { summary: 'Alt', status: 'needs_action' }, { summary: 'Brot', status: 'completed' }];
  const g = groupItems(list, items);
  assert.deepEqual(g.sections.map((s) => s.id), ['dairy', 'produce']);
  assert.deepEqual(g.pending.map((i) => i.summary), ['Neu', 'Alt']);
  assert.equal(g.open.length, 4); assert.equal(g.done.length, 1);
});

test('moving lists keeps the off lists at the end', () => {
  const rows = [{ id: 'a', mode: 'web' }, { id: 'b', mode: 'ha' }, { id: 'x', mode: 'off' }, { id: 'c', mode: 'web' }];
  assert.deepEqual(moveList(rows, 'c', -1).map((r) => r.id), ['a', 'c', 'b', 'x']);
  assert.deepEqual(moveList(rows, 'a', -1), rows);
  assert.deepEqual(moveList(rows, 'x', 1), rows);
});

test('texts: German and English have the same keys; helpers', () => {
  const keys = (o) => Object.keys(o).sort();
  assert.deepEqual(keys(TXT.de), keys(TXT.en));
  assert.equal(TXT.de.title, 'Family Listen'); assert.equal(TXT.en.title, 'Family Lists');
  assert.equal(fmt('{n} offen', { n: 3 }), '3 offen');
  assert.equal(ICON('mdi:cart'), 'mdi:cart'); assert.equal(ICON('javascript:x'), 'mdi:tag-outline'); assert.equal(ICON('<b>'), 'mdi:tag-outline');
  const now = Date.parse('2026-12-04T12:00:00Z');
  assert.equal(ago(null, TXT.de, now), 'noch nie');
  assert.equal(ago('2026-12-04T11:50:00Z', TXT.de, now), 'vor 10 Min.');
});

test('a ticked item keeps its place while it fades, even if the list moves it to the end', async () => {
  const { groupItems } = await import('../../custom_components/family_lists/frontend/family-lists-logic.js');
  const list = { categories: [{ id: 'dairy', name: 'Milch' }, { id: 'other', name: 'Sonstiges' }], map: { A: 'dairy', B: 'dairy', C: 'dairy' } };
  const before = [{ uid: '1', summary: 'A', status: 'needs_action' }, { uid: '2', summary: 'B', status: 'needs_action' }, { uid: '3', summary: 'C', status: 'needs_action' }];
  const pos = new Map(before.map((i, n) => [i.uid, n]));
  // CalDAV: the ticked item comes back at the end
  const after = [before[0], before[2], { ...before[1], status: 'completed' }];
  const g = groupItems(list, after, new Set(['2']), false, pos);
  assert.deepEqual(g.sections[0].items.map((i) => i.summary), ['A', 'B', 'C']);
  assert.equal(g.openCount, 2);
  // without the remembered position the old behaviour (B last) stays possible
  assert.deepEqual(groupItems(list, after, new Set(['2'])).sections[0].items.map((i) => i.summary), ['A', 'C', 'B']);
});

test('card option item_button', () => {
  assert.equal(cardConfig({}).item_button, 'edit');
  assert.equal(cardConfig({ item_button: 'move' }).item_button, 'move');
  assert.equal(cardConfig({ item_button: '<b>' }).item_button, 'edit');
});

test('card option show_source', () => {
  assert.equal(cardConfig({}).show_source, true);
  assert.equal(cardConfig({ show_source: false }).show_source, false);
  assert.equal(cardConfig({ show_source: 'x' }).show_source, true);
});

test('masonry: shortest column first, no gaps, order kept', async () => {
  const { masonry, columnCount } = await import('../../custom_components/family_lists/frontend/family-lists-logic.js');
  // screenshot case: 1 | 1 | 4 / 2 | 4 | 1 / 2 | 1 | 7 items
  const h = [1, 1, 4, 2, 4, 1, 2, 1, 7].map((k) => 72 + k * 54);
  const cols = masonry(h, 3);
  assert.deepEqual(cols.flat().sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(cols.map((c) => c[0]), [0, 1, 2], 'first row in order');
  const heights = cols.map((c) => c.reduce((s, i) => s + h[i], 0));
  assert.ok(Math.max(...heights) - Math.min(...heights) <= 72 + 7 * 54, 'columns roughly balanced');
  assert.deepEqual(masonry([10, 10], 1), [[0, 1]]);
  assert.equal(columnCount(390), 1); assert.equal(columnCount(800), 2); assert.equal(columnCount(1024), 3); assert.equal(columnCount(1600), 4);
  assert.equal(columnCount(1600, '2'), 2);
  assert.equal(cardConfig({ columns: 4 }).columns, '4');
  assert.equal(cardConfig({ columns: '9' }).columns, 'auto');
});

test('done items the list could not delete stay hidden', () => {
  const list = { categories: [{ id: 'other', name: 'Sonstiges' }], map: {}, hidden_done: ['2'] };
  const items = [{ uid: '1', summary: 'A', status: 'needs_action' }, { uid: '2', summary: 'B', status: 'completed' }, { uid: '3', summary: 'C', status: 'completed' }];
  const g = groupItems(list, items);
  assert.deepEqual(g.done.map((i) => i.uid), ['3']);
  // ticked open again: visible again even if it was hidden once
  assert.equal(groupItems(list, [{ uid: '2', summary: 'B', status: 'needs_action' }]).openCount, 1);
  assert.equal(cardConfig({}).show_pair, true);
});

test('panel: one control per row, tools in the ⋮ menu (shared design 2026-12-14)', async () => {
  const fs = await import('node:fs');
  const view = fs.readFileSync(new URL('../../custom_components/family_lists/frontend/family-lists-view.js', import.meta.url), 'utf8');
  assert.ok(view.includes("const tools = card && cfg.show_tools;"));
  assert.ok(view.includes("h('button', { class: 'cbb', role: 'checkbox'"));
  assert.ok(view.includes('_moreMenu(l)') && view.includes("'mdi:dots-vertical'"));
  assert.ok(view.includes(':host([mode=panel]) .bar::after'));
  assert.ok(!view.includes("this._panel ? 'both'"));
});
