import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../js/quest.js';

const rec = (d, extra = {}) => ({ id: Math.random().toString(36), d, t: Date.parse(d + 'T10:00:00') + Math.random() * 1e5, ok: true, ms: 1500, c: 'treble', ...extra });
const solve = (d) => {
  // その日のお題を必ず満たす記録を作る
  const q = Q.questOf(d);
  const out = [];
  for (let i = 0; i < 40; i++) out.push(rec(d, { c: q.id === 'bass10' ? 'bass' : q.id === 'ear10' ? 'ear' : 'treble', lv: q.id === 'weak10' ? 'weak' : 'beginner', ta: q.id === 'ta1' ? 'ta1' : undefined, qt: q.id === 'melody2' ? 'mel' : q.id === 'chord5' ? 'chd' : undefined, qg: 'g' + Math.floor(i / 4) }));
  return out;
};

test('お題は日付で決まり、どの端末でも同じ。いろいろな種類が出る', () => {
  assert.equal(Q.questOf('2026-12-20').id, Q.questOf('2026-12-20').id);
  const ids = new Set();
  for (let i = 1; i <= 60; i++) ids.add(Q.questOf(`2027-01-${String((i % 28) + 1).padStart(2, '0')}`).id + i % 2);
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d++) ids.add(Q.questOf(`2027-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`).id);
  assert.ok(ids.size >= 10);
});

test('タイムアタックのお題：2026-12-24 からは出ない。前の日と、ほかの日のお題は変わらない', () => {
  // 直す前の決め方
  const old = day => {
    let h = 2166136261;
    for (const ch of 'gachan:' + day) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    let r = h % Q.QUESTS.reduce((s, q) => s + q.w, 0);
    return Q.QUESTS.find(q => (r -= q.w) < 0).id;
  };
  const swapped = [];
  for (let t = Date.UTC(2026, 10, 1); t < Date.UTC(2029, 0, 1); t += 864e5) {
    const day = new Date(t).toISOString().slice(0, 10), was = old(day), now = Q.questOf(day).id;
    if (day >= '2026-12-24' && was === 'ta1') { assert.notEqual(now, 'ta1', day); swapped.push(day); } else if (day >= '2026-12-24' && was === 'ear10') assert.equal(now, 'run5x3', day); else assert.equal(now, was, day);
  }
  assert.deepEqual(swapped.slice(0, 4), ['2026-12-28', '2027-01-01', '2027-01-20', '2027-01-24']);
  // 前にタイムアタックでできた日は、できた日のまま
  const past = ['2026-12-04', '2026-12-11', '2026-12-15'];
  assert.deepEqual(Q.questDays(past.map(d => rec(d, { ta: 'ta1' }))), past);
});

test('音を聴くお題：2026-12-24 からは「5問連続の正解を3回」。前にできた日はそのまま', () => {
  const ear = [], was = [];
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) {
    const day = new Date(t).toISOString().slice(0, 10), id = Q.questOf(day).id;
    if (id === 'ear10') was.push(day);
    if (id === 'run5x3') ear.push(day);
  }
  assert.ok(was.length > 3 && was.every(d => d < '2026-12-24'));
  assert.ok(ear.every(d => d >= '2026-12-24'));
  assert.deepEqual(ear.slice(0, 3), ['2027-01-06', '2027-01-20', '2027-01-25']);          // 1/20 は、タイムアタックの引き直しで当たっていた日
  assert.deepEqual(Q.questDays(was.flatMap(d => Array.from({ length: 10 }, () => rec(d, { c: 'ear', ok: false })))), was);
  // 数え方：まちがえたら数え直し。どの譜表、どの問題でも進む
  const run = (n, x) => Array.from({ length: n }, (_, i) => rec('2027-01-06', { t: Date.parse('2027-01-06T10:00:00') + i * 1000, ...x }));
  const cut = run(15); cut[7].ok = false;
  assert.equal(Q.questProgress('2027-01-06', run(14)).done, 2);
  assert.equal(Q.questProgress('2027-01-06', cut).done, 2);
  for (const x of [{ c: 'treble' }, { c: 'bass' }, { c: 'ear' }, { l: 'grand' }, { lv: 'weak' }, { qt: 'mel', qg: 'a' }, { ms: 9000 }]) assert.ok(Q.questProgress('2027-01-06', run(15, x)).complete);
});

test('進みぐあい：その日の記録だけで数え、聞き取れなかった回は数えない', () => {
  const day = '2026-12-20';
  const q = Q.questOf(day);
  const a = solve(day);
  a.push(rec('2026-12-19'), rec(day, { v: 'fail', ok: false }));
  const p = Q.questProgress(day, a);
  assert.equal(p.quest.id, q.id);
  assert.equal(p.complete, true, q.id);
  assert.equal(Q.questProgress(day, []).done, 0);
});

test('連続日数と、いちばん長い記録で飾りが増える（一度ふえた飾りは消えない）', () => {
  const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-07', '2026-12-08'];
  const a = days.flatMap(solve);
  const s = Q.questStreak(a, '2026-12-08');
  assert.deepEqual(s, { current: 2, best: 5, total: 7 });
  assert.deepEqual(Q.decosFor(s.best), ['pinwheel', 'birdhouse', 'sign']);
  assert.equal(Q.nextDeco(s.best).id, 'garland');
  // 昨日できていれば、今日まだでも続いている扱い
  assert.equal(Q.questStreak(a, '2026-12-09').current, 2);
  assert.equal(Q.questStreak(a, '2026-12-10').current, 0);
});

test('連続正解・メロディ・和音のお題の数え方', () => {
  const combo = Q.QUESTS.find(q => q.id === 'combo8');
  const seq = [1, 1, 1, 0, 1, 1, 1, 1, 1].map((ok, i) => ({ t: i, ok: !!ok }));
  assert.equal(combo.count(seq), 5);
  const mel = Q.QUESTS.find(q => q.id === 'melody2');
  assert.equal(mel.count([...Array(6)].map(() => ({ qt: 'mel', qg: 'a' })).concat([{ qt: 'mel', qg: 'b' }])), 1);
});

import { sceneItems, expOf } from '../js/gachan.js';
import { LINES } from '../js/gachan-lines.js';
test('おつかいの飾りは庭に描かれ、EXPにボーナスがつく', () => {
  const a = sceneItems(10, { hour: 12, month: 6, look: { style: 'classic' } }).items.length;
  const b = sceneItems(10, { hour: 12, month: 6, deco: ['pinwheel', 'birdhouse', 'sign', 'garland', 'balloon', 'piano', 'shooting', 'trophy'], look: { style: 'classic' } }).items.length;
  assert.ok(b > a + 50);
  assert.equal(expOf([], { questDays: 3 }), 90);
  for (const k of ['quest_hint', 'quest_done', 'deco_new']) assert.ok(LINES[k].length >= 3, k);
});
