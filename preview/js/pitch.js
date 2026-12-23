/* マイクで聞いたピアノの音の高さを推定する
 * - YIN 法で基本周波数を求める
 * - オクターブずれ対策：見つけた周波数の半分と1.5倍にもエネルギーがあれば、本当の基本音は半分（1オクターブ下）とみなす
 * - 音量のしきい値：まわりの雑音の大きさを覚えておき、それより十分大きく「鳴りはじめた」音だけを拾う */

export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

/* 高い標本化周波数（48kHz など）は半分に間引いて計算を軽くする */
export function decimate(buf, sr) {
  if (sr <= 30000) return { buf, sr };
  const out = new Float32Array(Math.floor(buf.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = (buf[2 * i] + buf[2 * i + 1]) / 2;
  return { buf: out, sr: sr / 2 };
}

/* ある周波数の成分の強さ（Goertzel 法） */
export function powerAt(buf, sr, f) {
  const w = (2 * Math.PI * f) / sr, c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (buf.length - 1));  // 窓
    const s0 = buf[i] * h + c * s1 - s2;
    s2 = s1; s1 = s0;
  }
  return s1 * s1 + s2 * s2 - c * s1 * s2;
}

/* YIN：{ freq, clarity }（見つからなければ null） */
export function yin(buf, sr, { minF = 26, maxF = 4500, threshold = 0.12 } = {}) {
  const tauMin = Math.max(2, Math.floor(sr / maxF));
  const tauMax = Math.min(Math.floor(buf.length / 2), Math.ceil(sr / minF));
  const W = buf.length - tauMax;
  if (tauMax <= tauMin || W < 32) return null;
  const d = new Float32Array(tauMax + 2);
  for (let tau = 1; tau <= tauMax + 1; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
    d[tau] = s;
  }
  const cm = new Float32Array(tauMax + 2);
  cm[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= tauMax + 1; tau++) { run += d[tau]; cm[tau] = run > 0 ? (d[tau] * tau) / run : 1; }
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cm[t] < threshold) { while (t + 1 <= tauMax && cm[t + 1] < cm[t]) t++; tau = t; break; }
  }
  if (tau < 0) {
    // しきい値を下回らないときは、いちばん深い谷がそこそこ深ければ採用
    let best = tauMin;
    for (let t = tauMin; t <= tauMax; t++) if (cm[t] < cm[best]) best = t;
    if (cm[best] > 0.3) return null;
    tau = best;
  }
  // 1オクターブ下とまちがえる（周期を2倍に取る）のを防ぐ：半分の周期にも深い谷があればそちらを選ぶ
  for (let k = 0; k < 2; k++) {
    const h = Math.round(tau / 2);
    if (h < tauMin) break;
    let best = h;
    for (let t = Math.max(tauMin, h - 1); t <= h + 1; t++) if (cm[t] < cm[best]) best = t;
    if (cm[best] < Math.max(0.3, cm[tau] * 2.5) && cm[best] <= cm[best - 1] && cm[best] <= cm[best + 1]) tau = best; else break;
  }
  // 放物線で補間して細かく
  const a = cm[tau - 1], b = cm[tau], c = cm[tau + 1];
  const den = a - 2 * b + c;
  const shift = den !== 0 ? (0.5 * (a - c)) / den : 0;
  const t = tau + (Math.abs(shift) < 1 ? shift : 0);
  return { freq: sr / t, clarity: 1 - b };
}

export const midiOfFreq = f => 69 + 12 * Math.log2(f / 440);
export const freqOfMidi = m => 440 * 2 ** ((m - 69) / 12);

/* 1フレームから音の高さを推定（範囲は出題の音域で絞る） */
export function detectPitch(input, inputSr, { minMidi = 21, maxMidi = 108 } = {}) {
  // 高い音（C7 より上）があるときは間引かない
  const { buf, sr } = maxMidi <= 96 ? decimate(input, inputSr) : { buf: input, sr: inputSr };
  const minF = freqOfMidi(minMidi - 1.5), maxF = Math.min(freqOfMidi(maxMidi + 1.5), sr / 2.2);
  const y = yin(buf, sr, { minF, maxF });
  if (!y) return null;
  let f = y.freq;
  // オクターブずれ対策（2回まで）
  // （低い音は周波数の分解能が足りず誤判定のもとになるので、ある程度高い音だけで確かめる）
  for (let k = 0; k < 2; k++) {
    const half = f / 2;
    if (half < minF || f < (8 * sr) / buf.length) break;
    const p1 = powerAt(buf, sr, f), ph = powerAt(buf, sr, half), p3 = powerAt(buf, sr, f * 1.5);
    if (ph + p3 > 0.12 * p1 && ph > 0.02 * p1 && p3 > 0.02 * p1) f = half; else break;
  }
  const m = midiOfFreq(f);
  return { freq: f, midi: Math.round(m), cents: Math.round((m - Math.round(m)) * 100), clarity: y.clarity };
}

/* 鳴らした音を1回ずつ見つける
 * push(フレーム, 時刻ms) → { level, gate, live: 今聞こえている音（MIDI番号）, note: 確定した音 } */
export class NoteDetector {
  constructor({ sampleRate, minMidi = 21, maxMidi = 108, sensitivity = 1 } = {}) {
    Object.assign(this, { sampleRate, minMidi, maxMidi, sensitivity });
    this.noise = 0.002;
    this.history = [];   // 最近の音量
    this.state = 'idle';
    this.mutedUntil = 0;
    this.cands = [];
  }
  setRange(minMidi, maxMidi) { this.minMidi = minMidi; this.maxMidi = maxMidi; }
  mute(until) { this.mutedUntil = Math.max(this.mutedUntil, until); this.state = 'idle'; this.cands = []; }
  /* 次の問題へ：いま鳴っている音は答えにせず、新しく鳴った音だけを待つ */
  rearm() { this.state = 'idle'; this.cands = []; }
  gate() { return Math.max(0.006 / this.sensitivity, this.noise * 3.5); }
  push(frame, now) {
    const level = rms(frame);
    const recentMin = this.history.length ? Math.min(...this.history) : level;
    this.history.push(level);
    if (this.history.length > 5) this.history.shift();
    const gate = this.gate();
    if (level < gate) this.noise = this.noise * 0.97 + level * 0.03;  // 静かなときに雑音の大きさを覚える
    const out = { level, gate, live: null, note: null };
    if (now < this.mutedUntil) return out;
    const loud = level > gate;
    const p = loud ? detectPitch(frame, this.sampleRate, { minMidi: this.minMidi, maxMidi: this.maxMidi }) : null;
    if (p && p.clarity > 0.75) out.live = p.midi;
    if (this.state === 'idle' || this.state === 'held') {
      // 鳴りはじめ：しきい値をこえて、直前より急に大きくなった
      if (loud && level > recentMin * 1.8) { this.state = 'attack'; this.t0 = now; this.cands = []; }
      else return out;
    }
    if (this.state === 'attack') {
      if (now - this.t0 > 450 || !loud) { this.state = 'idle'; return out; }
      if (now - this.t0 < 25 || !p || p.clarity < 0.8) return out;   // 打鍵の雑音はとばす
      this.cands.push(p.midi);
      const last = this.cands.slice(-3);
      if (last.length === 3 && last.every(m => m === last[0])) {
        out.note = { midi: last[0], cents: p.cents };
        this.state = 'held';
        this.history = [level, level, level, level, level];  // 鳴っているあいだは次の音と区別する
      }
    }
    return out;
  }
}
