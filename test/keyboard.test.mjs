import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../js/keyboard.js';
import * as T from '../js/theory.js';
import { judgeKey } from '../js/midi.js';

test('白鍵・黒鍵の見分け', () => {
  assert.deepEqual([60, 61, 62, 63, 64, 65, 66].map(K.isWhite), [true, false, true, false, true, true, false]);
});

test('範囲：出題の音域の外側に白鍵1つぶんゆとりを取り、端は白鍵', () => {
  // ト音記号の初級 D4〜G5 → シ3〜シ5（♯♭で半音ずれても入り、外側に白鍵1つ）
  const [lo, hi] = K.keyRange([T.midiOf(T.parseNote('D4')), T.midiOf(T.parseNote('G5'))]);
  assert.equal(lo, T.midiOf(T.parseNote('B3')));
  assert.equal(hi, T.midiOf(T.parseNote('B5')));
  assert.ok(K.isWhite(lo) && K.isWhite(hi));
  // ピアノの端からはみ出さない
  assert.deepEqual(K.keyRange([21, 108]), [21, 108]);
});

test('並び：黒鍵は正しい白鍵のあいだにある', () => {
  const { whites, blacks } = K.layoutKeys(60, 72);  // C4〜C5
  assert.equal(whites.length, 8);
  assert.deepEqual(blacks.map(b => [b.m, b.after]), [[61, 1], [63, 2], [66, 4], [68, 5], [70, 6]]);
});

test('高いファは右側の鍵盤：同じ音名でもオクターブがちがえば不正解', () => {
  const f5 = T.parseNote('F5');
  assert.equal(judgeKey(T.midiOf(f5), f5, true).ok, true);
  const j = judgeKey(T.midiOf(T.parseNote('F4')), f5, true);
  assert.equal(j.ok, false);
  assert.equal(j.octaveOff, true);
  // 異名同音：ド♭5 はシ4 の鍵盤
  assert.equal(judgeKey(T.midiOf(T.parseNote('B4')), { letter: 0, octave: 5, acc: -1 }, true).ok, true);
});

test('出題の音がすべて鍵盤に入る（全レベル・♯♭つき）', async () => {
  const Q = await import('../js/quiz.js');
  for (const level of ['beginner', 'intermediate', 'advanced', 'expert']) {
    for (const score of ['treble', 'bass', 'grand']) {
      const pool = Q.buildPool({ score, level, custom: {} });
      const [lo, hi] = K.rangeOfPool(pool);
      for (const p of pool) for (const d of [-1, 0, 1]) {
        const m = T.midiOf(p.note) + d;
        if (m >= K.LOWEST && m <= K.HIGHEST) assert.ok(m >= lo && m <= hi, `${level} ${score} ${T.toId(p.note)}`);
      }
    }
  }
});
