import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/recital.js';
import { grant, balance, mergeLedger, settle } from '../js/notes.js';
import { mergeSettings } from '../js/sync.js';
import { buildPool } from '../js/quiz.js';
import { questProgress } from '../js/quest.js';

let id = 0;
const add = (d, n, ok = true, over = {}) => ({ id: `t-${id++}`, t: Date.parse(d + 'T12:00:00') + id, d, c: 'treble', n, ok, ms: 1500, i: 'tap', m: 'see', ...over });
const many = (d, ns, times, ok = () => true, over = {}) => Array.from({ length: times }, (_, i) => add(d, ns[i % ns.length], ok(i), over));
const TREBLE = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], BASS = ['G2', 'A2', 'B2', 'C3', 'D3', 'E3'];
const fallback = buildPool({ score: 'treble', level: 'beginner', custom: {} });

test('開く日：週は金曜から次の火曜、月は次の月の1日から10日', () => {
  assert.equal(R.openEvent('w', '2026-12-23'), null); assert.equal(R.openEvent('w', '2026-12-24'), null);
  for (const d of ['2026-12-25', '2026-12-27', '2026-12-28', '2026-12-29']) assert.equal(R.openEvent('w', d).key, 'w:2026-12-21', d);
  assert.equal(R.openEvent('w', '2026-12-30'), null);
  assert.equal(R.openEvent('m', '2026-12-31'), null);
  assert.equal(R.openEvent('m', '2027-01-01').key, 'm:2026-12'); assert.equal(R.openEvent('m', '2027-01-10').key, 'm:2026-12'); assert.equal(R.openEvent('m', '2027-01-11'), null);
  const e = R.eventOf('m:2027-02'); assert.deepEqual([e.start, e.end, e.from, e.month], ['2027-02-01', '2027-02-28', '2027-03-01', 2]);
  assert.equal(R.nextEvent('w', '2026-12-23').from, '2026-12-25'); assert.equal(R.nextEvent('m', '2026-12-23').from, '2027-01-01');
  assert.equal(R.eventOf('w:2026-12-28').month, 12);
});
test('一年じゅう、同じ種類の会が2つ同時に開くことはなく、毎週・毎月1回は開く', () => {
  const seen = { w: new Set(), m: new Set() };
  for (let t = Date.UTC(2027, 0, 1), i = 0; i < 365; i++) { const d = new Date(t + i * 864e5).toISOString().slice(0, 10); for (const k of ['w', 'm']) { const e = R.openEvent(k, d); if (e) seen[k].add(e.key); } }
  assert.equal(seen.m.size, 12); assert.ok(seen.w.size >= 52);
});
test('曲：その期間に読んだ音だけでできて、同じ音が続かず、同じ会なら同じ曲', () => {
  const a = [...many('2026-12-21', TREBLE, 30, i => i % 5 > 0), ...many('2026-12-10', ['F5', 'G5'], 20)];
  const p = R.programOf(a, 'w:2026-12-21', { fallback });
  assert.equal(p.questions.length, 10); assert.equal(p.notes, 10); assert.equal(p.score, 'treble'); assert.equal(p.titles.length, 1);
  const seq = R.seqOf(p).split(' '); assert.ok(seq.every(n => TREBLE.includes(n))); assert.ok(seq.every((n, i) => !i || n !== seq[i - 1])); assert.ok(new Set(seq).size >= 5);
  assert.equal(R.seqOf(R.programOf(a, 'w:2026-12-21', { fallback })), seq.join(' '));
});
test('月の会は3部で20音、最後の部はメロディ。両手の人は大譜表', () => {
  const a = [...many('2026-12-05', TREBLE, 40, i => i % 4 > 0), ...many('2026-12-15', BASS, 30, i => i % 3 > 0, { c: 'bass' })];
  const p = R.programOf(a, 'm:2026-12', { fallback });
  assert.equal(p.notes, 20); assert.equal(p.sections.length, 3); assert.equal(new Set(p.titles).size, 3); assert.equal(p.score, 'grand');
  assert.deepEqual(p.sections[2].questions.map(q => [q.type, q.parts.length, new Set(q.parts.map(x => x.clef)).size]), [['melody', 4, 1], ['melody', 4, 1]]);
  assert.ok(p.pool.every(x => x.key === x.clef + ':' + (x.note && x.key.split(':')[1])));
});
test('練習がなかった週・はじめての人・音が1つか2つ・音だけの練習・♯の音でも、曲ができる', () => {
  for (const a of [[], [add('2026-12-22', 'E4')], many('2026-12-22', ['E4', 'G4'], 8), many('2026-11-02', TREBLE, 20), many('2026-12-22', ['C4', 'E4', 'G3', 'B2'], 12, () => true, { c: 'ear', m: 'hear' }), many('2026-12-22', ['F#4', 'Bb4', 'C5', 'D5', 'E5'], 15), many('2026-12-22', ['A0', 'C8'], 12)]) for (const k of ['w:2026-12-21', 'm:2026-12']) {
    const p = R.programOf(a, k, { fallback });
    assert.equal(p.notes, k[0] === 'w' ? 10 : 20); assert.ok(p.questions.every(q => q.parts.every(x => x && x.note && x.clef !== 'ear')));
    for (const q of p.questions) for (const x of q.parts) if (x.note.acc && q.parts.length === 1) assert.ok(x.shown);
  }
  assert.equal(R.programOf([], 'w:2026-12-21', { fallback }).from, 'none');
});
test('のびた所は必ず1つ以上。まちがいばかりでも、責める言葉やへった数字は出ない', () => {
  const bad = [...many('2026-12-15', TREBLE, 40), ...many('2026-12-22', TREBLE, 40, () => false, { ms: 9000 })];
  const cases = [[], bad, many('2026-12-22', TREBLE, 5), many('2026-11-01', TREBLE, 30)];
  for (const base of cases) for (const k of ['w:2026-12-21', 'm:2026-12']) {
    const perf = many('2026-12-26', TREBLE, 10, () => false, { rc: k }), g = R.growthOf([...base, ...perf], k, new Set(perf.map(a => a.id)));
    assert.ok(g.length >= 1 && g.length <= 3);
    for (const s of g) { assert.doesNotMatch(s, /下が|へった|だめ|残念|できなかった/); const m = /(\d+)% → (\d+)%/.exec(s); if (m) assert.ok(+m[2] > +m[1]); const q = /([\d.]+)秒 → ([\d.]+)秒/.exec(s); if (q) assert.ok(+q[2] < +q[1]); }
  }
});
test('はじめての人と、ひと休みした人の言葉', () => {
  assert.match(R.growthOf([], 'w:2026-12-21')[0], /はじめてのステージ/);
  assert.match(R.growthOf(many('2026-11-02', TREBLE, 9), 'w:2026-12-21')[0], /ひと休みのあと/);
});
test('のびた音・速さ・はじめて読めた音を見つける', () => {
  const a = [...many('2026-12-16', TREBLE, 40, i => i % 8 !== 0, { ms: 3000 }), ...many('2026-12-22', TREBLE, 40, () => true, { ms: 2000 }), add('2026-12-23', 'E5')];
  const g = R.growthOf(a, 'w:2026-12-21', new Set(), { max: 9 });
  assert.match(g[0], /ト音のド4の正解率 0% → 100%/); assert.match(g[1], /3\.0秒 → 2\.0秒/); assert.ok(g.some(s => /はじめて読めた音が 2つ/.test(s)));
});
test('まとめの数字：その月だけを数え、本番の分は入れない。ふえた分だけ up に', () => {
  const a = [...many('2026-11-20', ['C4', 'D4'], 10), ...many('2026-12-02', TREBLE, 40), ...many('2026-12-03', TREBLE, 8, () => false)], perf = many('2027-01-02', TREBLE, 20);
  const s = R.summaryOf([...a, ...perf], 'm:2026-12', new Set(perf.map(x => x.id)));
  assert.deepEqual([s.days, s.total, s.rate, s.ms, s.read, s.up], [2, 48, 83, 1500, 8, 6]);
  assert.equal(R.summaryOf([], 'm:2026-12').rate, null);
});
test('ごほうびは1つの会に1回。2台で同じ会を弾いても、賞状は先の1枚、音符も1回分', () => {
  const rec = t => ({ d: '2026-12-26', t, title: ['x'], seq: 'C4', n: 10, ok: 8 });
  const A = { recitals: R.addRecord(null, 'w:2026-12-21', rec(200)), led: {}, vis: [], own: {}, updated_at: '2' }, B = { recitals: { 'w:2026-12-21': rec(100), 'm:2026-11': rec(50) }, led: {}, vis: [], own: {}, updated_at: '1' };
  for (const s of [A, B]) for (let i = 0; i < 3; i++) for (const [k, n] of R.ledgerRows(s.recitals)) s.led = grant(s.led, k, n);
  assert.equal(balance(A.led), 50); assert.equal(balance(B.led), 200);
  for (const [x, y] of [[A, B], [B, A]]) { const m = mergeSettings(x, y); assert.deepEqual(Object.keys(m.recitals).sort(), ['m:2026-11', 'w:2026-12-21']); assert.equal(m.recitals['w:2026-12-21'].t, 100); assert.equal(balance(m.led), 200); }
  // 発表会を知らない前の版の端末が新しくても、消えない
  assert.equal(Object.keys(mergeSettings(A, { theme: 'pop', updated_at: '9' }).recitals).length, 1);
  assert.equal(R.addRecord(A.recitals, 'w:2026-12-21', rec(999)), A.recitals);
  assert.equal(balance(mergeLedger(A.led, B.led)), 200);
});
test('弾いた問題は、ふだんの練習1回分としてだけ通帳に入る', () => {
  const perf = many('2026-12-26', TREBLE, 10, () => true, { rc: 'w:2026-12-21', lv: 'stage' }), led = settle({}, { answers: perf, day: '2026-12-26' });
  assert.deepEqual(led, { 'd:2026-12-26': [40, 10] });
  assert.ok(questProgress('2026-12-26', perf).done >= 0);
});
test('アルバムは新しい順。知らない名前は出さない。曲を鳴らす間は順にのびる', () => {
  assert.deepEqual(R.albumOf({ 'w:2026-12-21': {}, 'm:2026-12': {}, 'm:2027-01': {}, 'zz': {}, 'w:<b>': {} }), { m: ['m:2027-01', 'm:2026-12'], w: ['w:2026-12-21'] });
  const s = R.scoreOf('C4 E4 G4 C5 G4', 100); assert.deepEqual(s.map(x => x[1]), [0, 100, 200, 300, 500]); assert.equal(s[4][2], 400); assert.deepEqual(R.scoreOf(''), []);
});
