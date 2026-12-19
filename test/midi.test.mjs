import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMidiMessage, letterOfMidi, octaveOfMidi, judgeKey } from '../js/midi.js';
import { parseNote } from '../js/theory.js';

test('MIDI メッセージ：ノートオン／オフ（ベロシティ0はオフ）・他のチャンネルも', () => {
  assert.deepEqual(parseMidiMessage([0x90, 60, 100]), { type: 'on', note: 60, vel: 100 });
  assert.deepEqual(parseMidiMessage([0x93, 67, 40]), { type: 'on', note: 67, vel: 40 });
  assert.equal(parseMidiMessage([0x90, 60, 0]).type, 'off');
  assert.equal(parseMidiMessage([0x80, 60, 64]).type, 'off');
  assert.equal(parseMidiMessage([0xb0, 64, 127]), null); // ペダル
  assert.equal(parseMidiMessage([0xfe]), null);          // アクティブセンシング
});

test('鍵盤の音名とオクターブ（中央のド = 60 = C4）', () => {
  assert.equal(letterOfMidi(60), 0);
  assert.equal(octaveOfMidi(60), 4);
  assert.equal(letterOfMidi(71), 6);
  assert.equal(octaveOfMidi(71), 4);
  assert.equal(letterOfMidi(72), 0);
  assert.equal(octaveOfMidi(72), 5);
  assert.equal(letterOfMidi(21), 5);   // A0
  assert.equal(octaveOfMidi(21), 0);
  assert.equal(letterOfMidi(61), null); // 黒鍵
});

test('判定：オクターブまで正確に／音名だけ', () => {
  const g4 = parseNote('G4');
  const j = judgeKey(67, g4, true);
  assert.equal(j.letter, 4); assert.equal(j.ok, true); assert.equal(j.exact, true); assert.equal(j.octaveOff, false); assert.equal(j.pc, 7);
  assert.equal(judgeKey(79, g4, true).ok, false);
  assert.equal(judgeKey(79, g4, true).octaveOff, true);
  assert.equal(judgeKey(79, g4, false).ok, true);
  assert.equal(judgeKey(66, g4, false).ok, false);  // ファ♯
  assert.equal(judgeKey(65, g4, false).ok, false);  // ファ
});

test('♯・♭の音も、同じ鍵盤なら正解（異名同音）', () => {
  assert.equal(judgeKey(66, parseNote('F#4'), true).ok, true);
  assert.equal(judgeKey(66, parseNote('Gb4'), true).ok, true);
  assert.equal(judgeKey(65, parseNote('E#4'), true).ok, true);  // ミ♯はファの鍵盤
  assert.equal(judgeKey(59, parseNote('Cb4'), true).ok, true);  // ド♭はひとつ下のシの鍵盤
  assert.equal(judgeKey(78, parseNote('F#4'), false).ok, true);
  assert.equal(judgeKey(67, parseNote('F#4'), false).ok, false);
});
