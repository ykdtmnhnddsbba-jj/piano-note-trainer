import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as P from '../js/pitch.js';
import * as T from '../js/theory.js';

const tone = (f, sr, n, harm = [1, 0.6, 0.4, 0.25, 0.15], phase = 0) => {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) harm.forEach((a, k) => { b[i] += 0.3 * a * Math.sin(2 * Math.PI * f * (k + 1) * (i / sr) + phase * k); });
  return b;
};

test('合成した音：A0 から C8 まで半音ずつ正しく推定する（48kHz）', () => {
  for (let m = 21; m <= 108; m++) {
    const r = P.detectPitch(tone(P.freqOfMidi(m), 48000, 4096), 48000);
    assert.ok(r, `MIDI ${m}`);
    assert.equal(r.midi, m, `MIDI ${m} → ${r.midi}`);
  }
});

test('基本音が弱い低い音でも、1オクターブ上とまちがえない', () => {
  for (const m of [28, 33, 36, 40, 45, 48]) {
    const r = P.detectPitch(tone(P.freqOfMidi(m), 48000, 4096, [0.15, 1, 0.7, 0.5, 0.3, 0.2]), 48000);
    assert.equal(r.midi, m, `MIDI ${m} → ${r && r.midi}`);
  }
});

test('本物のピアノの録音（音源の29音×2か所）で、オクターブまで正しく推定する', () => {
  const meta = JSON.parse(fs.readFileSync(new URL('./fixtures/piano-pitch.json', import.meta.url)));
  const bin = fs.readFileSync(new URL('./fixtures/piano-pitch.bin', import.meta.url));
  const pcm = new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2);
  const bad = [], missed = [];
  for (const it of meta.items) {
    const f = new Float32Array(meta.length);
    for (let i = 0; i < meta.length; i++) f[i] = pcm[it.start + i] / 32768;
    const want = T.midiOf(T.parseNote(it.note));
    const r = P.detectPitch(f, meta.sampleRate);
    if (!r) missed.push(`${it.note}@${it.offset}s`);
    else if (r.midi !== want) bad.push(`${it.note}@${it.offset}s → ${r.midi - want}`);
  }
  assert.deepEqual(bad, []);   // まちがった高さは1つもない
  assert.ok(missed.length <= 3, missed.join(', '));  // とても小さい音は「聞こえなかった」になってもよい（弾き直せばよい）
});

test('雑音だけ・小さな音では反応しない', () => {
  const det = new P.NoteDetector({ sampleRate: 48000 });
  let t = 0;
  for (let i = 0; i < 40; i++) {
    const n = new Float32Array(4096).map(() => (Math.random() - 0.5) * 0.004);
    const o = det.push(n, (t += 40));
    assert.equal(o.note, null);
  }
});

test('鳴らした音を1回だけ確定し、鳴りつづけている音は次の問題の答えにしない', () => {
  const det = new P.NoteDetector({ sampleRate: 48000, minMidi: 48, maxMidi: 84 });
  let t = 0;
  const quiet = () => new Float32Array(4096).map(() => (Math.random() - 0.5) * 0.002);
  for (let i = 0; i < 10; i++) det.push(quiet(), (t += 40));
  const notes = [];
  for (let i = 0; i < 12; i++) { const o = det.push(tone(P.freqOfMidi(65), 48000, 4096), (t += 40)); if (o.note) notes.push(o.note.midi); }
  assert.deepEqual(notes, [65]);  // F4 を1回だけ
  det.rearm();
  for (let i = 0; i < 10; i++) { const o = det.push(tone(P.freqOfMidi(65), 48000, 4096).map(x => x * 0.9), (t += 40)); assert.equal(o.note, null); }
  // 新しく鳴らした音は拾う
  const got = [];
  for (let i = 0; i < 12; i++) { const o = det.push(tone(P.freqOfMidi(77), 48000, 4096).map(x => x * 3), (t += 40)); if (o.note) got.push(o.note.midi); }
  assert.deepEqual(got, [77]);
});

test('アプリが鳴らしている間は聞かない', () => {
  const det = new P.NoteDetector({ sampleRate: 48000 });
  let t = 0;
  for (let i = 0; i < 5; i++) det.push(new Float32Array(4096), (t += 40));
  det.mute(t + 2000);
  for (let i = 0; i < 20; i++) assert.equal(det.push(tone(440, 48000, 4096), (t += 40)).note, null);
});
