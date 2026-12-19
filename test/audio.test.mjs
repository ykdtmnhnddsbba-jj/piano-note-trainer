// 音源の検証：どの鍵盤の音も、近いサンプルの再生速度で平均律（A4=440Hz）の高さになるか
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAMPLES, sampleFor, playbackRate } from '../js/audio.js';
import { frequencyOfMidi } from '../js/theory.js';

const cents = (a, b) => 1200 * Math.log2(a / b);

test('すべてのサンプルファイルがある', () => {
  for (const s of SAMPLES) assert.ok(fs.existsSync(new URL('../samples/piano/' + s.file + '.mp3', import.meta.url)), s.file);
});

test('ピアノの全88鍵で、使うサンプルは2〜3半音以内', () => {
  for (let m = 21; m <= 108; m++) {
    const s = sampleFor(m);
    assert.ok(Math.abs(s.midi - m) <= (m > 105 ? 3 : 2), `${m} → ${s.file}`);
  }
});

test('出る音の高さ＝平均律（C2 以上は 0.01 セント以内、それより下は録音の調律のまま 25 セント以内）', () => {
  for (let m = 21; m <= 108; m++) {
    const s = sampleFor(m);
    const sampleHz = frequencyOfMidi(s.midi) * Math.pow(2, s.cents / 1200); // 測定したサンプルの実際の高さ
    const out = sampleHz * playbackRate(m, s);
    const err = Math.abs(cents(out, frequencyOfMidi(m)));
    if (s.midi >= 36) assert.ok(err < 0.01, `${m}: ${err}`);
    else assert.ok(err < 25, `${m}: ${err}`);
    // 半音（100セント）より十分小さいので、別の音に聞こえることはない
    assert.ok(err < 50);
  }
});

test('ドレミの高さ：中央のドは 261.63Hz、ラは 440Hz', () => {
  assert.ok(Math.abs(frequencyOfMidi(60) - 261.6256) < 0.001);
  assert.equal(playbackRate(69, sampleFor(69)).toFixed(6), Math.pow(2, -2.0 / 1200).toFixed(6));
});
