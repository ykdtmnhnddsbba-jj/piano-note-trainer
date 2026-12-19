import test from 'node:test';
import assert from 'node:assert/strict';
import { matchNoteName, matchPitch, normalize } from '../js/speech.js';

const L = { ド: 0, レ: 1, ミ: 2, ファ: 3, ソ: 4, ラ: 5, シ: 6 };

test('正規化：カタカナ・全角・長音・記号', () => {
  assert.equal(normalize('ドー'), 'ど');
  assert.equal(normalize('ファ。'), 'ふぁ');
  assert.equal(normalize('ＤＯ'), 'do');
  assert.equal(normalize(' そ う '), 'そう');
});

test('ドレミの基本と、よくある聞き取り結果', () => {
  const cases = {
    ド: ['ド', 'ど', 'ドー', 'どう', '度', '土', 'do', 'ドド'],
    レ: ['レ', 'れ', 'レー', 'れい', '例', '礼', 're'],
    ミ: ['ミ', 'み', 'ミー', '見', '三', 'mi'],
    ファ: ['ファ', 'ふぁ', 'ファー', 'fa'],
    ソ: ['ソ', 'そ', 'ソー', 'そう', 'sol', 'so'],
    ラ: ['ラ', 'ら', 'ラー', 'la'],
    シ: ['シ', 'し', 'シー', '死', '四', 'ti'],
  };
  for (const [name, words] of Object.entries(cases)) {
    for (const w of words) assert.equal(matchNoteName(w), L[name], `${w} → ${name}`);
  }
});

test('関係ない言葉や、ちがう音名の混ざりは「聞き取れなかった」', () => {
  for (const w of ['', 'えーと', 'わからない', 'ドレ', 'こんにちは', 'ドとミ']) assert.equal(matchNoteName(w), null, w);
});

test('英語音名・日本音名は、その表示のときだけ', () => {
  assert.equal(matchNoteName('C'), null);
  assert.equal(matchNoteName('C', 'letter'), 0);
  assert.equal(matchNoteName('ジー', 'letter'), 4);
  assert.equal(matchNoteName('ハ'), null);
  assert.equal(matchNoteName('ハ', 'jp'), 0);
  assert.equal(matchNoteName('ト', 'jp'), 4);
  assert.equal(matchNoteName('ロ', 'jp'), 6);
  // 表示が CDE でも、ドレミで言えば通じる
  assert.equal(matchNoteName('ソ', 'letter'), 4);
});

test('♯・♭つきの聞き取り', () => {
  assert.deepEqual(matchPitch('ファシャープ'), { letter: 3, acc: 1 });
  assert.deepEqual(matchPitch('シフラット'), { letter: 6, acc: -1 });
  assert.deepEqual(matchPitch('ドーシャープ'), { letter: 0, acc: 1 });
  assert.deepEqual(matchPitch('ミナチュラル'), { letter: 2, acc: 0 });
  assert.deepEqual(matchPitch('ソ'), { letter: 4, acc: 0 });
  assert.equal(matchPitch('シャープ'), null);
});
