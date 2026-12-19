// 音楽理論の検証：手で作った正解表と、計算結果を突き合わせる
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/theory.js';

const n = T.parseNote;

test('MIDI番号（中央のド = C4 = 60、A4 = 69）', () => {
  const table = { A0: 21, C1: 24, C2: 36, G2: 43, B2: 47, C3: 48, F3: 53, A3: 57, B3: 59, C4: 60, D4: 62,
    E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, F5: 77, C6: 84, C7: 96, C8: 108, 'C#4': 61, Bb3: 58 };
  for (const [k, v] of Object.entries(table)) assert.equal(T.midiOf(n(k)), v, k);
});

test('周波数（A4 = 440Hz の平均律）', () => {
  const near = (a, b) => Math.abs(a - b) < 0.001;
  assert.ok(near(T.frequencyOf(n('A4')), 440));
  assert.ok(near(T.frequencyOf(n('A3')), 220));
  assert.ok(near(T.frequencyOf(n('A0')), 27.5));
  assert.ok(near(T.frequencyOf(n('C4')), 261.6256), T.frequencyOf(n('C4')));
  assert.ok(near(T.frequencyOf(n('C8')), 4186.0090), T.frequencyOf(n('C8')));
  // オクターブ上は必ず2倍
  for (let m = 21; m <= 96; m++) assert.ok(near(T.frequencyOfMidi(m + 12) / T.frequencyOfMidi(m), 2));
});

test('ト音記号：線と間の位置', () => {
  const table = {
    // 五線内
    E4: [0, '第1線'], F4: [1, '第1間'], G4: [2, '第2線'], A4: [3, '第2間'], B4: [4, '第3線'],
    C5: [5, '第3間'], D5: [6, '第4線'], E5: [7, '第4間'], F5: [8, '第5線'],
    // 加線
    D4: [-1, '第1線の下'], C4: [-2, '下第1線'], B3: [-3, '下第1間'], A3: [-4, '下第2線'],
    G5: [9, '第5線の上'], A5: [10, '上第1線'], B5: [11, '上第1間'], C6: [12, '上第2線'],
  };
  for (const [k, [step, label]] of Object.entries(table)) {
    assert.equal(T.staffStep(n(k), 'treble'), step, k);
    assert.equal(T.positionLabel(step), label, k);
  }
});

test('ヘ音記号：線と間の位置', () => {
  const table = {
    G2: [0, '第1線'], A2: [1, '第1間'], B2: [2, '第2線'], C3: [3, '第2間'], D3: [4, '第3線'],
    E3: [5, '第3間'], F3: [6, '第4線'], G3: [7, '第4間'], A3: [8, '第5線'],
    F2: [-1, '第1線の下'], E2: [-2, '下第1線'], D2: [-3, '下第1間'], C2: [-4, '下第2線'],
    B3: [9, '第5線の上'], C4: [10, '上第1線'], D4: [11, '上第1間'], E4: [12, '上第2線'],
  };
  for (const [k, [step, label]] of Object.entries(table)) {
    assert.equal(T.staffStep(n(k), 'bass'), step, k);
    assert.equal(T.positionLabel(step), label, k);
  }
});

test('中央のドは、ト音記号では下第1線、ヘ音記号では上第1線', () => {
  assert.equal(T.ledgerLines(T.staffStep(n('C4'), 'treble')), -1);
  assert.equal(T.ledgerLines(T.staffStep(n('C4'), 'bass')), 1);
  assert.ok(T.isMiddleC(n('C4')));
});

test('加線の本数', () => {
  const treble = { D4: 0, C4: -1, B3: -1, A3: -2, G3: -2, F3: -3, G5: 0, A5: 1, B5: 1, C6: 2, E6: 3, C7: 5, E4: 0, F5: 0 };
  for (const [k, v] of Object.entries(treble)) assert.equal(T.ledgerLines(T.staffStep(n(k), 'treble')), v, 'treble ' + k);
  const bass = { F2: 0, E2: -1, C2: -2, A1: -3, C1: -5, B3: 0, C4: 1, E4: 2, G2: 0, A3: 0 };
  for (const [k, v] of Object.entries(bass)) assert.equal(T.ledgerLines(T.staffStep(n(k), 'bass')), v, 'bass ' + k);
});

test('音名（ドレミ / CDE / ハニホ）', () => {
  assert.deepEqual(T.SOLFEGE, ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ']);
  assert.equal(T.nameOf(n('G4').letter), 'ソ');
  assert.equal(T.nameOf(n('G4').letter, 'letter'), 'G');
  assert.equal(T.nameOf(n('G4').letter, 'jp'), 'ト');
  assert.equal(T.nameOf(n('B3').letter, 'jp'), 'ロ');
  assert.equal(T.nameOf(n('A2').letter, 'jp'), 'イ');
  assert.equal(T.fullName(n('C4')), 'ド4');
});

test('VexFlow に渡すキー', () => {
  assert.equal(T.vexKey(n('C4')), 'c/4');
  assert.equal(T.vexKey(n('F#3')), 'f#/3');
  assert.equal(T.vexKey(n('Bb2')), 'bb/2');
});

test('ID の往復と範囲', () => {
  for (let i = 0; i < 60; i++) {
    const x = T.fromDiatonicIndex(i);
    assert.equal(T.toId(T.parseNote(T.toId(x))), T.toId(x));
  }
  assert.deepEqual(T.naturalRange('E4', 'F5').map(T.toId), ['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5']);
  assert.equal(T.naturalRange('A0', 'C8').length, 52); // ピアノの白鍵は52本
});

test('難易度の範囲：初級は加線なし、中級は加線2本まで、すべてピアノの音域内', () => {
  for (const [key, lv] of Object.entries(T.LEVELS)) {
    for (const clef of ['treble', 'bass']) {
      const notes = T.naturalRange(lv[clef][0], lv[clef][1]);
      for (const x of notes) assert.ok(T.inPianoRange(x), key + clef + T.toId(x));
      const maxLedger = Math.max(...notes.map(x => Math.abs(T.ledgerLines(T.staffStep(x, clef)))));
      if (key === 'beginner') assert.equal(maxLedger, 0, key + clef);
      if (key === 'intermediate' || key === 'advanced') assert.equal(maxLedger, 2, key + clef);
    }
  }
});
