import test from 'node:test';
import assert from 'node:assert/strict';
import * as ST from '../js/stats.js';

const mk = (n, ok, ms, extra = {}) => ({ id: Math.random().toString(36), t: 1, d: '2026-12-19', m: 'see', c: 'treble', n, ok, ms, i: 'tap', ...extra });

test('全体の集計：聞き取れなかった回は除く・声の回答は時間に含めない', () => {
  const a = [mk('C4', true, 1000), mk('C4', false, 3000), mk('D4', true, 2000, { i: 'voice', v: 'ok' }), mk('E4', false, 0, { i: 'voice', v: 'fail' })];
  const o = ST.overall(a);
  assert.equal(o.total, 3);
  assert.equal(o.correct, 2);
  assert.equal(o.avgMs, 1000);
  assert.equal(ST.voiceRate(a), 0.5);
});

test('日別：古い順に14日、練習のない日は0', () => {
  const d = ST.daily([mk('C4', true, 1000), mk('C4', true, 1000, { d: '2026-12-10' })], 14, '2026-12-19');
  assert.equal(d.length, 14);
  assert.equal(d[13].day, '2026-12-19');
  assert.equal(d[13].count, 1);
  assert.equal(d[4].day, '2026-12-10');
  assert.equal(d[4].count, 1);
  assert.equal(d[0].count, 0);
});

test('鍵盤マップ：5回以上・9割以上・速ければ灯る', () => {
  const a = [];
  for (let i = 0; i < 6; i++) a.push(mk('G4', true, 900));
  for (let i = 0; i < 6; i++) a.push(mk('A4', i > 0, 900));
  const keys = ST.keyMastery(a);
  assert.equal(keys.length, 52);
  assert.equal(keys.find(k => k.id === 'G4').mastered, true);
  assert.equal(keys.find(k => k.id === 'A4').mastered, false); // 5/6 = 83%
  assert.equal(keys.find(k => k.id === 'C4').count, 0);
});

test('苦手克服の候補：まちがいの多い音が先', () => {
  const a = [mk('F5', false, 3000), mk('F5', false, 3000), mk('E4', true, 800), mk('E4', true, 800), mk('B4', false, 1000), mk('B4', true, 1000)];
  assert.deepEqual(ST.weakKeys(a), ['treble:F5', 'treble:B4']);
  assert.deepEqual(ST.weakKeys(a, { clefs: ['ear'] }), []);
});

const many = (n, ok, ms, extra = {}) => Array.from({ length: n }, (_, i) => mk('E4', typeof ok === 'function' ? ok(i) : ok, ms, extra));

test('タイムアタック：設定ごとの自己ベスト', () => {
  const tk = ST.configKey({ mode: 'see', score: 'treble', level: 'beginner' });
  assert.equal(tk, 'see|treble|beginner|none|0|0');
  const a = [...many(12, true, 800, { ta: 'r1', tk }), ...many(3, false, 800, { ta: 'r1', tk }), ...many(15, true, 800, { ta: 'r2', tk }), ...many(20, true, 800, { ta: 'r3', tk: 'other' })];
  const b = ST.taBests(a);
  assert.equal(b.get(tk).correct, 15);
  assert.equal(b.get(tk).runs, 2);
  assert.equal(b.get('other').correct, 20);
});

test('おすすめ：よくできていれば次の段階、苦戦していれば一つ前', () => {
  const s = { mode: 'see', score: 'treble', level: 'beginner', accidentals: 'none', keySig: 0 };
  const good = many(40, true, 1200, { lv: 'beginner', l: 'single' });
  const r = ST.recommend(good, s);
  assert.equal(r.kind, 'up');
  assert.deepEqual(r.apply, { level: 'intermediate' });
  // 遅いときは上げない
  assert.equal(ST.recommend(many(40, true, 4000, { lv: 'beginner', l: 'single' }), s), null);
  // 問題数が少ないときは何も言わない
  assert.equal(ST.recommend(good.slice(0, 20), s), null);
  // 中級で苦戦 → 初級へ
  const bad = many(40, i => i % 2 === 0, 2500, { lv: 'intermediate', l: 'single' });
  const r2 = ST.recommend(bad, { ...s, level: 'intermediate' });
  assert.equal(r2.kind, 'down');
  assert.deepEqual(r2.apply, { level: 'beginner' });
  // 初級で苦戦 → 苦手克服
  assert.equal(ST.recommend(many(40, i => i % 2 === 0, 2500, { lv: 'beginner', l: 'single' }), s).kind, 'weak');
  // 中級→上級は大譜表に切り替える提案
  assert.deepEqual(ST.recommend(many(40, true, 1000, { lv: 'intermediate', l: 'single' }), { ...s, level: 'intermediate' }).apply, { level: 'advanced', score: 'grand' });
  // 発展までできたら♯・♭、その次は調号
  const ex = many(40, true, 1000, { lv: 'expert', l: 'single' });
  assert.deepEqual(ST.recommend(ex, { ...s, level: 'expert' }).apply, { accidentals: 'sf' });
  assert.deepEqual(ST.recommend(ex, { ...s, level: 'expert', accidentals: 'sf' }).apply, { keySig: 2 });
  // 設定を変えたあとの回答だけを見る（行ったり来たりしない）
  assert.equal(ST.recommend(good, { ...s, recoSince: 2 }), null);
  // タイムアタックの記録は数えない
  assert.equal(ST.recommend(many(40, true, 1000, { lv: 'beginner', l: 'single', ta: 'x' }), s), null);
});

test('苦手な音がまだないときのかわりの音：範囲の中から、読んだ回数の少ない順', () => {
  const keys = ['treble:C4', 'treble:D4', 'treble:E4', 'treble:F4'];
  const a = [mk('C4', true, 900), mk('C4', true, 900), mk('E4', true, 900), mk('F4', false, 0, { v: 'fail' }), mk('C4', true, 900, { c: 'bass' })];
  assert.deepEqual(ST.rareKeys(a, keys), ['treble:D4', 'treble:F4', 'treble:E4', 'treble:C4']);
  assert.deepEqual(ST.rareKeys([], keys, 2), ['treble:C4', 'treble:D4']);
});
