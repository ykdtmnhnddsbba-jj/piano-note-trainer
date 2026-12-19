// ♯・♭・♮と調号の検証
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/theory.js';

test('臨時記号つきの音の高さ（異名同音は同じ鍵盤）', () => {
  const m = id => T.midiOf(T.parseNote(id));
  assert.equal(m('C#4'), 61); assert.equal(m('Db4'), 61);
  assert.equal(m('F#4'), 66); assert.equal(m('Gb4'), 66);
  assert.equal(m('Bb3'), 58); assert.equal(m('A#3'), 58);
  assert.equal(m('E#4'), 65); assert.equal(m('F4'), 65);   // ミ♯ = ファの鍵盤
  assert.equal(m('Cb4'), 59); assert.equal(m('B3'), 59);   // ド♭ = 1つ下のシの鍵盤（オクターブに注意）
  assert.equal(m('B#3'), 60); assert.equal(m('C4'), 60);
});

test('臨時記号がついても五線上の位置は変わらない', () => {
  for (const id of ['F4', 'F#4', 'Fb4']) assert.equal(T.staffStep(T.parseNote(id), 'treble'), 1, id);
});

test('調号：♯の順は ファ ド ソ レ ラ ミ シ、♭の順は シ ミ ラ レ ソ ド ファ', () => {
  const names = arr => arr.map(l => T.SOLFEGE[l]).join('');
  assert.equal(names(T.SHARP_ORDER), 'ファドソレラミシ');
  assert.equal(names(T.FLAT_ORDER), 'シミラレソドファ');
});

test('各調の調号（手で作った表と照合）', () => {
  // 調 → その調で♯/♭がつく音名
  const table = {
    C: '', G: 'F#', D: 'F#C#', A: 'F#C#G#', E: 'F#C#G#D#', B: 'F#C#G#D#A#', 'F#': 'F#C#G#D#A#E#', 'C#': 'F#C#G#D#A#E#B#',
    F: 'Bb', Bb: 'BbEb', Eb: 'BbEbAb', Ab: 'BbEbAbDb', Db: 'BbEbAbDbGb', Gb: 'BbEbAbDbGbCb', Cb: 'BbEbAbDbGbCbFb',
  };
  for (const [key, expect] of Object.entries(table)) {
    const got = [...T.SHARP_ORDER, ...T.FLAT_ORDER].filter((l, i, a) => a.indexOf(l) === i)
      .map(l => ({ l, a: T.keyAccidental(l, key) })).filter(x => x.a !== 0);
    const order = T.keySig(key).count >= 0 ? T.SHARP_ORDER : T.FLAT_ORDER;
    const str = order.filter(l => T.keyAccidental(l, key) !== 0).map(l => T.LETTERS[l] + (T.keyAccidental(l, key) > 0 ? '#' : 'b')).join('');
    assert.equal(str, expect, key);
    assert.equal(got.length, Math.abs(T.keySig(key).count), key);
  }
});

test('調の主音と調号の関係（♯は最後の♯の半音上、♭は最後から2番目の♭）', () => {
  for (const k of T.KEY_SIGS) {
    const tonic = T.tonicOf(k.id);
    // 主音そのものに、その調の調号を当てると主音の名前どおりになる
    assert.equal(T.keyAccidental(tonic.letter, k.id), tonic.acc, k.id);
    if (k.count > 0) {
      const last = T.SHARP_ORDER[k.count - 1];
      const lastPc = T.pitchClass(T.note(last, 4, 1));
      assert.equal(T.pitchClass(T.note(tonic.letter, 4, tonic.acc)), (lastPc + 1) % 12, k.id);
    }
    if (k.count <= -2) {
      const second = T.FLAT_ORDER[-k.count - 2];
      assert.equal(tonic.letter, second, k.id);
      assert.equal(tonic.acc, -1, k.id);
    }
  }
});

test('調号と臨時記号から実際に弾く音を決める', () => {
  const s = (l, o, key, shown) => T.toId(T.soundingNote(l, o, key, shown));
  assert.equal(s(3, 4, 'G'), 'F#4');          // ト長調のファ → ファ♯
  assert.equal(s(3, 4, 'G', 'n'), 'F4');      // ナチュラルで元に戻る
  assert.equal(s(6, 3, 'F'), 'Bb3');          // ヘ長調のシ → シ♭
  assert.equal(s(6, 3, 'F', 'n'), 'B3');
  assert.equal(s(0, 4, 'C', '#'), 'C#4');     // 臨時記号
  assert.equal(s(2, 4, 'C', 'b'), 'Eb4');
  assert.equal(s(4, 4, 'D'), 'G4');           // ニ長調のソは調号の対象外
  assert.equal(T.midiOf(T.soundingNote(3, 4, 'G')), 66);
});

test('黒鍵の名前と白鍵の判定', () => {
  assert.equal(T.blackKeyName(1), 'ド♯／レ♭');
  assert.equal(T.blackKeyName(10), 'ラ♯／シ♭');
  assert.equal(T.whiteLetterOfPc(5), 3);
  assert.equal(T.whiteLetterOfPc(6), null);
  assert.equal(T.spelledName(T.parseNote('Bb3')), 'シ♭');
});
