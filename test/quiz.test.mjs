import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../js/quiz.js';
import * as S from '../js/store.js';
import * as T from '../js/theory.js';

test('出題候補：ト音記号の初級は D4〜G5 の幹音9音+1', () => {
  const pool = Q.buildPool({ score: 'treble', level: 'beginner' });
  assert.deepEqual(pool.map(p => T.toId(p.note)), ['D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5']);
  assert.ok(pool.every(p => p.clef === 'treble'));
});

test('大譜表は上段ト音・下段ヘ音の両方から出題する', () => {
  const cfg = { score: 'grand', level: 'intermediate' };
  assert.equal(Q.layoutOf(cfg), 'grand');
  const pool = Q.buildPool(cfg);
  assert.ok(pool.some(p => p.clef === 'treble') && pool.some(p => p.clef === 'bass'));
  // 上級は譜表の選択に関係なく大譜表
  assert.equal(Q.layoutOf({ score: 'treble', level: 'advanced' }), 'grand');
});

test('カスタム音域', () => {
  const pool = Q.buildPool({ score: 'bass', level: 'custom', custom: { bass: ['C3', 'G3'] } });
  assert.deepEqual(pool.map(p => T.toId(p.note)), ['C3', 'D3', 'E3', 'F3', 'G3']);
});

test('直前と同じ音は続けて出さない', () => {
  const pool = Q.buildPool({ score: 'treble', level: 'beginner' });
  let hist = [];
  for (let i = 0; i < 500; i++) {
    const q = Q.pickNext(pool, { history: hist });
    if (hist.length) assert.notEqual(q.key, hist[hist.length - 1].key);
    hist.push(q);
  }
});

test('まちがえた音ほど出やすい', () => {
  const pool = Q.buildPool({ score: 'treble', level: 'beginner' });
  const ans = [];
  for (let i = 0; i < 8; i++) ans.push({ c: 'treble', n: 'F5', ok: false, ms: 3000, i: 'tap' });
  for (const p of pool) if (T.toId(p.note) !== 'F5') for (let i = 0; i < 8; i++) ans.push({ c: 'treble', n: T.toId(p.note), ok: true, ms: 900, i: 'tap' });
  const stats = Q.noteStats(ans);
  let f5 = 0, N = 4000;
  for (let i = 0; i < N; i++) if (T.toId(Q.pickNext(pool, { stats }).note) === 'F5') f5++;
  assert.ok(f5 / N > 0.2, 'F5 の出題率 ' + f5 / N);
  let f5w = 0;
  for (let i = 0; i < N; i++) if (T.toId(Q.pickNext(pool, { stats, weak: true }).note) === 'F5') f5w++;
  assert.ok(f5w > f5, '苦手克服ではさらに出やすい');
});

test('まとめ：聞き取れなかった回は正誤に数えない', () => {
  const s = Q.summarize([{ ok: true, ms: 1000 }, { ok: false, ms: 2000 }, { ok: false, v: 'fail', ms: 0 }, { ok: true, ms: 3000 }, { ok: true, ms: 2000 }]);
  assert.equal(s.answered, 4);
  assert.equal(s.correct, 3);
  assert.equal(s.bestCombo, 2);
  assert.equal(s.avgMs, 2000);
});

test('連続日数と記録の和集合', () => {
  const mk = (d, id) => ({ id, d, t: 1 });
  const a = [mk('2026-12-17', 'a'), mk('2026-12-18', 'b'), mk('2026-12-19', 'c')];
  assert.deepEqual(S.streak(a, '2026-12-19'), { days: 3, doneToday: true });
  assert.deepEqual(S.streak(a.slice(0, 2), '2026-12-19'), { days: 2, doneToday: false });
  assert.deepEqual(S.streak(a.slice(0, 1), '2026-12-19'), { days: 0, doneToday: false });
  assert.equal(S.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(S.addDays('2026-03-01', -1), '2026-02-28');
  const m = S.mergeAnswers([{ id: 'x', t: 2 }, { id: 'y', t: 1 }], [{ id: 'y', t: 1 }, { id: 'z', t: 3 }]);
  assert.deepEqual(m.map(x => x.id), ['y', 'x', 'z']);
});
