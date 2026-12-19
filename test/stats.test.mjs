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
