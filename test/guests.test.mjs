import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GUESTS, GUEST } from '../js/guests-data.js';
import * as R from '../js/guests.js';
import { GUEST_ART } from '../js/guest-art-data.js';
import { ITEM } from '../js/shop.js';
import { balance, settle } from '../js/notes.js';
import { questOf } from '../js/quest.js';
import { mergeSettings } from '../js/sync.js';

const day0 = R.GUEST_FROM, add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/* どのおつかいも達成する1日分（ヘ音・ト音・耳・苦手・メロディ・和音・速い正解） */
const fullDay = (d, h = 13) => Array.from({ length: 48 }, (_, i) => { const [y, m, x] = d.split('-').map(Number), t = new Date(y, m - 1, x, h, 0, i * 3).getTime();
  return { id: `${t.toString(36)}-t-${i}`, t, d, c: ['treble', 'bass', 'ear'][i % 3], n: 'E4', ok: true, ms: 1200, lv: i % 2 ? 'weak' : 'beginner', qt: i < 24 ? 'mel' : 'chd', qg: `${d}-${i < 24 ? 'm' + (i >> 2) : 'c' + Math.floor(i / 3)}` }; });
const few = (d, n, h) => fullDay(d, h).slice(0, n);
const opt = (o = {}) => ({ today: day0, garden: new Set(['tree', 'pond', 'flowers']), home: 2, streakAt: () => 1, pool: GUESTS, ...o });
const ctx = o => ({ day: '2027-05-10', hour: 12, garden: new Set(), home: 1, streak: 1, ...o });

test('一覧：IDが重ならず、好きな物・段階・絵がそろっている', () => {
  assert.equal(GUEST_ART.kotori.length, 2);
  assert.equal(new Set(GUESTS.map(g => g.id)).size, GUESTS.length);
  assert.deepEqual([GUESTS.filter(g => g.big && !g.old).length, GUESTS.filter(g => g.old).length], [6, 6]);
  assert.equal(new Set(GUESTS.filter(g => g.big && !g.old).map(g => g.note)).size, 6);   // ドからラが1匹ずつ
  for (const g of GUESTS) {
    for (const i of [...g.likes, ...(g.alt || [])]) assert.ok(ITEM[i], `${g.id}: ${i}`);
    assert.ok(g.kind && g.like && g.hint && g.say.some(([l]) => l === 1) && g.say.some(([l]) => l === 5), g.id);
    if (g.big) assert.ok(g.name && g.note && g.h);
    else assert.ok(GUEST_ART[g.id], `絵がない: ${g.id}`);
  }
  for (const id of Object.keys(GUEST_ART)) { assert.ok(GUEST[id], id); assert.ok(fs.existsSync(new URL(`../img/guest/${id}.webp`, import.meta.url)), id); }
});
test('一年のどの日の、朝・昼・夜でも、だれかは来られる（主役の絵がなくても、庭に何もなくても）', () => {
  const small = GUESTS.filter(g => !g.big);
  for (let i = 0; i < 366; i++) for (const hour of [6, 12, 20, 2]) assert.ok(small.some(g => R.canCome(g, ctx({ day: add('2028-01-01', i), hour }))), `${add('2028-01-01', i)} ${hour}時`);
  // どの子にも、来られる時がある
  for (const g of GUESTS) assert.ok(Array.from({ length: 366 }, (_, i) => [8, 21].some(hour => R.canCome(g, ctx({ day: add('2028-01-01', i), hour, garden: new Set(g.likes), home: 5, streak: 9 })))).some(Boolean), g.id);
});
test('来る条件：池・季節・時間・家・続けた日', () => {
  const can = (id, o) => R.canCome(GUEST[id], ctx(o));
  assert.ok(!can('kaeru', {})); assert.ok(can('kaeru', { garden: new Set(['pond']) })); assert.ok(!can('kaeru', { garden: new Set(['pond']), day: '2027-01-10' }));
  assert.ok(!can('koumori', { day: '2027-10-10' })); assert.ok(can('koumori', { day: '2027-10-10', hour: 22 })); assert.ok(can('koumori', { day: '2027-10-10', hour: 3 }));
  assert.ok(!can('tsubame', {})); assert.ok(can('tsubame', { home: 2 }));
  assert.ok(!can('aoichou', { streak: 6 })); assert.ok(can('aoichou', { streak: 7 }));
  assert.ok(!can('penguin', {})); assert.ok(can('penguin', { day: '2027-01-10' })); assert.ok(can('penguin', { garden: new Set(['pool']) }));
});
test('12月27日までの分は、10問で1人、おつかいでもう1人。何度数えても、ふえない', () => {
  const s = { led: {} };
  assert.equal(R.settleGuests(s, few(day0, 9), opt()).changed, false);
  assert.equal(s.guests, undefined);
  const r = R.settleGuests(s, fullDay(day0), opt());
  assert.equal(r.news.length, 2);
  assert.equal(R.guestsOn(s.guests, day0).length, 2);
  assert.equal(R.guestsOn(s.guests, day0).filter(id => GUEST[id].big).length, 2);   // 2人とも主役
  assert.equal(balance(s.led), 20);
  const was = JSON.stringify(s);
  assert.equal(R.settleGuests(s, fullDay(day0), opt()).changed, false);
  assert.equal(JSON.stringify(s), was);
  // 同じ日に、あとからおつかいができた時は、先に来た子はそのまま
  const t = { led: {} };
  R.settleGuests(t, few(day0, 10), opt());
  const a = R.guestsOn(t.guests, day0)[0];
  R.settleGuests(t, fullDay(day0), opt({ garden: new Set() }));
  assert.equal(R.guestsOn(t.guests, day0)[0], a);
});
test('はじまりの日より前と、聞き取れなかった問題は数えない', () => {
  const s = {};
  assert.equal(R.settleGuests(s, fullDay(add(day0, -1)), opt()).changed, false);
  assert.equal(R.settleGuests(s, fullDay(day0).map(a => ({ ...a, v: 'fail' })), opt()).changed, false);
});
test('アプリを開かなかった日の分も、あとから数える', () => {
  const s = {}, d1 = add(day0, 1), d2 = add(day0, 2);
  R.settleGuests(s, [...fullDay(day0), ...fullDay(d2)], opt({ today: d2 }));
  assert.deepEqual(Object.keys(s.guests).sort(), [day0, d2]);
  R.settleGuests(s, [...fullDay(day0), ...fullDay(d1), ...fullDay(d2)], opt({ today: d2 }));
  assert.equal(s.guests[d1].length, 2);
});
test('同じ記録なら、別の端末でも同じ子が来る', () => {
  const a = {}, b = {};
  for (let i = 0; i < 20; i++) { const d = add(day0, i), all = Array.from({ length: i + 1 }, (_, k) => fullDay(add(day0, k))).flat(); R.settleGuests(a, all, opt({ today: d })); }
  R.settleGuests(b, Array.from({ length: 20 }, (_, k) => fullDay(add(day0, k))).flat(), opt({ today: add(day0, 19) }));
  assert.deepEqual(a.guests, b.guests);
});
test('2台で別々に会っても、会った記録は消えず、おみやげは二重にならない', () => {
  const A = { updated_at: '2', led: {}, guests: { [day0]: ['a:kuma'] } }, B = { updated_at: '1', led: {}, guests: { [day0]: ['a:kuma', 'b:risu'], [add(day0, 1)]: ['a:risu'] } };
  for (const s of [A, B]) R.settleGuests(s, [], opt());
  for (const [x, y] of [[A, B], [B, A], [A, { updated_at: '3', led: {} }], [{ updated_at: '3' }, B]]) {
    const m = mergeSettings(x, y);
    for (const s of [x, y]) for (const [d, l] of Object.entries(s.guests || {})) for (const e of l) assert.ok(m.guests[d].includes(e));
    R.settleGuests(m, [], opt());
    const got = Object.entries(R.meetings(m.guests)).reduce((n, [id, days]) => n + R.GIFT.slice(1, R.levelOf(id, days.length) + 1).reduce((p, q) => p + q, 0), 0);
    assert.equal(balance(m.led), got);
  }
  assert.equal(mergeSettings({ updated_at: '1' }, { updated_at: '2' }).guests, undefined);
});
test('なかよしは会った日の数で上がり、来ない日が続いても下がらない', () => {
  assert.deepEqual([0, 1, 2, 3, 7, 15, 30, 99].map(n => R.levelOf('kuma', n)), [0, 1, 1, 2, 3, 4, 5, 5]);
  const f = R.friendOf('risu', ['2026-12-24', '2026-12-25']);
  assert.deepEqual([f.level, f.next, f.first, f.last], [2, 2, '2026-12-24', '2026-12-25']);
  assert.ok(R.linesOf('risu', 5).length > R.linesOf('risu', 1).length);
  for (const g of GUESTS) for (let i = 0; i < 5; i++) assert.ok(R.sayOf(g.id, 1, g.say[0][1]));
});
test('まだ会っていない子が来られるなら、長く待たせない（主役も、小さなお客さんも）', () => {
  for (const slot of ['a', 'c']) for (const [hour, items] of [[8, ['tree']], [21, []], [17, ['pond', 'flowers', 'tree']]]) {
    const log = {}; let dry = 0;
    for (let i = 0; i < 400; i++) {
      const c = ctx({ day: add(day0, i), hour, garden: new Set(items), streak: i + 1 }), met = R.meetings(log), left = GUESTS.some(g => !!g.big === (slot === 'a') && !R.isAway(g.id) && !met[g.id] && R.canCome(g, c));
      const id = R.choose(slot, c, log); log[c.day] = [`${slot}:${id}`];
      assert.ok(!R.isAway(id), id);   // もう来ない子は来ない
      dry = left && met[id] ? dry + 1 : 0;
      assert.ok(dry <= R.NEWCOMER, `${c.day}`);
    }
  }
});
test('音符の通帳：おみやげは、ほかの行に影響しない', () => {
  const s = { led: settle({}, { answers: fullDay(day0), day: day0, questDone: (d, l) => questOf(d).count(l) >= questOf(d).target }) }, before = balance(s.led);
  R.settleGuests(s, fullDay(day0), opt());
  assert.equal(balance(s.led), before + 20);
  assert.ok(Object.keys(s.led).filter(k => k.startsWith('a:g:')).length === 2);
});
test('前の主役に会った記録は、入れかえのあとも消えない。おみやげも二重にならない', () => {
  const s = { led: {}, guests: { [day0]: ['a:kuma', 'b:risu'], [add(day0, 1)]: ['a:penguin'] } }, was = JSON.stringify(s.guests);
  R.settleGuests(s, [], opt()); assert.equal(balance(s.led), 30);
  const d2 = add(day0, 2), all = [0, 1, 2].flatMap(i => fullDay(add(day0, i)));
  R.settleGuests(s, all, opt({ today: d2 }));
  assert.deepEqual(s.guests[day0], JSON.parse(was)[day0]); assert.ok(s.guests[add(day0, 1)].includes('a:penguin'));
  assert.ok(R.guestsOn(s.guests, d2).every(id => !GUEST[id].old));
  const m = mergeSettings({ updated_at: '2', guests: {}, led: {} }, { updated_at: '1', guests: { [day0]: ['a:neko'] }, led: {} });
  assert.deepEqual(m.guests[day0], ['a:neko']);
});
const SIX = ['risu', 'shimaenaga', 'fukurou', 'kogamo', 'hamster', 'tareusagi'];
test('小さなお客さんは、描き直した6匹だけ。季節・時刻・庭の物に関係なく、6匹とも来る。虫と前の絵の子は、1年中来ない', () => {
  assert.deepEqual(GUESTS.filter(g => !g.big && !R.isAway(g.id)).map(g => g.id), SIX); assert.equal(GUESTS.filter(g => g.rest).length, 14);
  for (const items of [new Set(), new Set(GUESTS.flatMap(g => g.likes))]) {
    const log = {}, n = {};
    for (let i = 0; i < 366; i++) {
      const c = ctx({ day: add(R.SMALL_FROM, i), hour: [6, 12, 18, 23][i % 4], garden: items }), a = R.choose('a', c, log), b = R.choose('b', c, log, { there: [a] }), s = R.choose('c', c, log, { there: [a, b] });
      assert.ok(GUEST[a].big && GUEST[b].big && a !== b && !R.isAway(a) && !R.isAway(b), `${a} ${b}`); assert.ok(SIX.includes(s), s);
      n[s] = (n[s] || 0) + 1; log[c.day] = ['a:' + a, 'b:' + b, 'c:' + s];
      if (i === 23) assert.ok(SIX.every(id => n[id]), JSON.stringify(n));   // 24日のうちに、みんなに会える
    }
    for (const id of SIX) assert.ok(n[id] > 35, JSON.stringify(n));
  }
});
test('10問で、主役と小さなお客さんが1人ずつ。おつかいで主役がもう1人。始まりの日より前の日には、小さな子をふやさない', () => {
  const d = R.SMALL_FROM, before = add(d, -1), all = [...fullDay(before), ...few(d, 10)], s = { led: {} };
  R.settleGuests(s, all, opt({ today: d }));
  const kinds = x => R.guestsOn(s.guests, x).map(id => !!GUEST[id].big);
  assert.deepEqual(kinds(before), [true, true]); assert.equal(kinds(d).filter(x => !x).length, 1); assert.ok(kinds(d).includes(true));
  const more = [...fullDay(before), ...fullDay(d)]; R.settleGuests(s, more, opt({ today: d }));
  assert.equal(kinds(d).filter(Boolean).length, 2); assert.equal(kinds(d).filter(x => !x).length, 1);
  const was = JSON.stringify(s); assert.equal(R.settleGuests(s, more, opt({ today: d, garden: new Set() })).changed, false); assert.equal(JSON.stringify(s), was);
});
test('小さなお客さんがいてもいなくても、主役の来かたは同じ', () => {
  const x = {}, y = {};
  for (let i = 0; i < 200; i++) {
    const c = ctx({ day: add(R.SMALL_FROM, i) }), a = R.choose('a', c, x), b = R.choose('b', c, x, { there: [a] });
    assert.equal(R.choose('a', c, y), a); assert.equal(R.choose('b', c, y, { there: [a, 'risu'] }), b);
    x[c.day] = ['a:' + a, 'b:' + b, 'c:' + R.choose('c', c, x)]; y[c.day] = ['a:' + a, 'b:' + b];
  }
});
test('きょう、前の版が小さな子を書いていても、記録は残して、主役が来る。小さな子は1人のまま。前の日の分はふやさない', () => {
  const d1 = R.SMALL_FROM, d0 = add(d1, -1), all = [...fullDay(d0), ...fullDay(d1)];
  const s = { led: {}, guests: { [d0]: ['a:kotori', 'b:raion'], [d1]: ['a:risu', 'b:chou'] } };
  R.settleGuests(s, all, opt({ today: d1 }));
  assert.deepEqual(s.guests[d0], ['a:kotori', 'b:raion']); assert.deepEqual(s.guests[d1].slice(0, 2), ['a:risu', 'b:chou']);
  const now = R.guestsOn(s.guests, d1).filter(id => !R.isAway(id)); assert.deepEqual([now.filter(id => GUEST[id].big).length, now.filter(id => !GUEST[id].big)], [2, ['risu']]);
  const was = JSON.stringify(s); assert.equal(R.settleGuests(s, all, opt({ today: d1 })).changed, false); assert.equal(JSON.stringify(s), was);
  assert.equal(R.settleGuests(s, all, opt({ today: add(d1, 1) })).changed, false);   // つぎの日になっても、ふえない
});
test('描き直した4匹に前に会った回数は、そのまま続きから数える', () => {
  const s = { led: {}, guests: { [day0]: ['a:risu', 'b:raion'], [add(day0, 1)]: ['a:koara', 'b:risu'] } };
  R.settleGuests(s, [], opt()); const n = balance(s.led);
  s.guests[R.SMALL_FROM] = ['a:raion', 'c:risu']; R.settleGuests(s, [], opt({ today: R.SMALL_FROM }));
  assert.equal(R.friendOf('risu', R.meetings(s.guests).risu).times, 3); assert.equal(balance(s.led), n);
});
test('前の版の端末が、あとから小さなお客さんを書いても、記録はまざって残り、2台とも同じになる', () => {
  const A = { updated_at: '2', led: {}, guests: {} }, B = { updated_at: '1', led: {}, guests: { [day0]: ['a:kotori', 'b:raion'] } }, all = fullDay(day0);
  R.settleGuests(A, all, opt());
  const x = mergeSettings(A, B), y = mergeSettings(B, A);
  for (const s of [x, y]) { R.settleGuests(s, all, opt()); assert.ok(s.guests[day0].includes('a:kotori')); assert.equal(R.settleGuests(s, all, opt()).changed, false); }
  assert.deepEqual(x.guests, y.guests); assert.equal(balance(x.led), balance(y.led));
});
test('主役は、時刻や庭の物に関係なく、同じくらいの割合で来る', () => {
  const now = GUESTS.filter(g => g.big && !g.old), log = { [day0]: ['a:raion'] };
  const pick = (d, o) => R.choose('a', ctx({ day: d, ...o }), log, { pool: now });
  const n = {};
  for (let i = 1; i <= 3000; i++) {
    const d = add('2027-01-01', i), id = pick(d, { hour: 8 }); n[id] = (n[id] || 0) + 1;
    for (const o of [{ hour: 13 }, { hour: 22 }, { hour: 2, garden: new Set(['tree', 'pond', 'lamp', 'himawari']) }]) assert.equal(pick(d, o), id);
  }
  assert.equal(n.raion, undefined);   // きのう来た子は、続けては来ない
  assert.equal(Object.keys(n).length, 5); for (const x of Object.values(n)) assert.ok(x > 500 && x < 700, JSON.stringify(n));
});
