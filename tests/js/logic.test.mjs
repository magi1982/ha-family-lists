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
