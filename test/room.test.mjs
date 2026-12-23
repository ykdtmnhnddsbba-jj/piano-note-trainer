import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as SH from '../js/shop.js';
import * as RM from '../js/room.js';
import { mergeSettings } from '../js/sync.js';

const file = f => new URL('../' + f, import.meta.url);
const all = new Set(SH.ITEMS.map(i => i.id));
const roomItems = SH.ITEMS.filter(SH.isRoom);
const over = ([x, y, w, h], [x2, y2, w2, h2]) => Math.max(x2 - x - w, x - x2 - w2, y2 - y - h, y - y2 - h2);   // 正なら、その分だけはなれている

test('部屋：家が大きくなるたびに、広くなったりふえたりする', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(h => RM.roomsFor(h).length), [1, 1, 2, 3, 4]);
  assert.ok(RM.roomPlace('main', 2).spots.length > RM.roomPlace('main', 1).spots.length);
  assert.equal(RM.roomPlace('tower', 2).id, 'main', 'まだない部屋には入れない');
  for (const n of [2, 3, 4, 5]) assert.ok(RM.HOME_INSIDE[n]);
});

test('置き場所：どの段階・どの部屋でも、指でおしやすい大きさで、重ならず、青い扉をかくさない', () => {
  for (let h = 1; h <= 5; h++) for (const r of RM.roomsFor(h)) {
    const p = RM.roomPlace(r.id, h), pads = p.spots.filter(([sp]) => !p.whole(sp)).map(([sp]) => [sp, p.rect(sp)]);
    for (const [sp, a] of pads) {
      const [x, y, w, t] = a;
      assert.ok(w >= 170 && t >= 150 && x >= 0 && y >= 0 && x + w <= 1200 && y + t <= 900, `${h} ${sp}`);
      for (const [q, b] of pads) if (q !== sp) assert.ok(over(a, b) >= 28, `${h} ${sp} と ${q}：${over(a, b)}`);
    }
    for (const [sp] of p.spots) if (!p.whole(sp)) for (const it of roomItems) if (p.fits(sp, it.id)) {
      const c = p.rect(sp, it.id);
      assert.ok(c[0] >= -1 && c[1] >= -1 && c[0] + c[2] <= 1201 && c[1] + c[3] <= 901, `${sp} ${it.id} がはみ出す ${c}`);
      assert.ok(over(c, RM.DOOR) >= -6 || (sp.endsWith('-hang') && c[1] + c[3] <= RM.DOOR[1] + 10), `${h} ${sp} ${it.id} が扉に重なる ${c}`);
    }
  }
});

test('品：どの家具も、はじめの小さな家から置ける。絵がそろっている', () => {
  const p = RM.roomPlace('main', 1);
  for (const it of roomItems) {
    assert.ok(p.spots.some(([sp]) => p.fits(sp, it.id)), it.id);
    assert.ok(fs.existsSync(file(`img/room/${it.id}.webp`)), it.id);
    assert.ok(SH.KIND_NAMES[it.kind], it.kind);
  }
  assert.ok(!roomItems.some(i => i.price === 'gift'), '季節のおくり物の数（実績）を変えない');
  assert.ok(!SH.shopItems('2026-12-24').some(i => i.id === 'bed-wood') && SH.shopItems('2026-12-24').some(i => i.id === 'kotatsu') && !SH.shopItems('2026-07-01').some(i => i.id === 'kotatsu'));
});

test('並べ方：はじめは持っている物が置いてある。買っても、庭の並びや音符はこわれない', () => {
  const st = { garden: { s1: 'flowers' }, own: { flowers: 't' }, led: { 'a:x': 500, 'b:flowers': 50 } }, own = () => SH.ownedSet(st);
  const g = RM.roomOf(st, own());
  assert.deepEqual(new Set(Object.values(g)), new Set(['bed-wood', 'stool', 'rug-blue', 'win-wood']));
  assert.equal(SH.notesNow(st), 450, 'はじめからある物は、音符を使わない');
  assert.equal(SH.buy(st, 'sofa', { balance: 450, owned: own(), day: '2026-12-24' }), null);
  assert.equal(SH.notesNow(st), 230);
  st.room = SH.placeAt(g, 'main-big', 'sofa', RM.roomFits);
  assert.equal(RM.roomOf(st, own())['main-big'], 'sofa');
  assert.deepEqual(SH.gardenOf(st, own()), { s1: 'flowers' });
  assert.deepEqual(RM.roomOf({ room: { 'main-big': 'crown', 'main-s1': 'teddy', 'bed-big': 'sofa', nai: 'sofa' } }, own()), { 'bed-big': 'sofa' }, '持っていない物・合わない所は出さない');
});

test('並べ方：家具はほかの部屋へうつり、かべ紙とゆかは、いくつの部屋にも使える', () => {
  assert.deepEqual(SH.placeAt({ 'main-big': 'sofa', 'main-wall': 'wall-star' }, 'bed-big', 'sofa', RM.roomFits), { 'main-big': '', 'main-wall': 'wall-star', 'bed-big': 'sofa' });
  assert.deepEqual(SH.placeAt({ 'main-wall': 'wall-star' }, 'bed-wall', 'wall-star', RM.roomFits), { 'main-wall': 'wall-star', 'bed-wall': 'wall-star' });
});

test('同期：家の中を飾っていない端末が、飾った端末の並べ方を消さない', () => {
  const a = { updated_at: '1', room: { 'main-big': 'sofa' }, own: { sofa: 't' } }, b = { updated_at: '2', room: null, own: {} }, c = { updated_at: '3' };
  assert.deepEqual(mergeSettings(a, b).room, a.room);
  assert.deepEqual(mergeSettings(b, a).room, a.room);
  assert.deepEqual(mergeSettings(a, c).room, a.room);
  assert.deepEqual(mergeSettings(a, { updated_at: '2', room: { 'main-big': 'bed-wood' } }).room, { 'main-big': 'bed-wood' }, '両方が飾っていれば、新しい方');
});

test('絵：どの部屋・どの時間でもこわれずに組み立てられる。夜は、ベッドのある部屋でねる', () => {
  for (let h = 1; h <= 5; h++) for (const r of RM.roomsFor(h)) for (const [hour, month] of [[6, 1], [12, 5], [17, 10], [23, 12]]) {
    const p = RM.roomPlace(r.id, h), items = {};
    for (const [sp] of p.spots) items[sp] = roomItems.find(i => p.fits(sp, i.id) && !Object.values(items).includes(i.id)).id;
    const html = p.html({ items, wear: { H: 'crown' }, hour, month });
    assert.ok(!/NaN|undefined/.test(html));
    for (const m of html.matchAll(/src="([^"?]+)/g)) assert.ok(fs.existsSync(file(m[1])), m[1]);
    assert.equal(html.includes('rm-inbed'), hour === 23);
    assert.equal((html.match(/gd-gachan/g) || []).length, 1, 'がちゃんは1人');
  }
  assert.ok(!RM.roomHtml({ items: { 'main-big': 'sofa' }, hour: 23 }).includes('rm-inbed'));
  for (const r of RM.ROOMS) assert.ok(RM.roomLine(r.id, { [`${r.id}-big`]: 'bed-wood' }, { night: true }).length > 0);
});
