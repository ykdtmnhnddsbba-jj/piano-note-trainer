/* ピアノ音源（Web Audio API）
 *
 * 音源：Salamander Grand Piano V3（Alexander Holm、CC BY 3.0）の MP3。短3度ごと（A・C・D#・F#）に録音されていて、
 * 間の音は「近いサンプルの再生速度を 2^(半音差/12) 倍」にして作る。速度は数式で決まるので音程はずれない。
 *
 * 本物のピアノは高音ほど少し高く・低音ほど少し低く調律される（ストレッチ調律）。
 * tools/measure_pitch.py で各サンプルの実際の高さを測り、C2 以上のサンプルは平均律（A4 = 440Hz）に合うよう補正する。
 * 測定の誤差が大きい最低音域（C2 未満）は録音のまま使う。C8 のサンプルは約半音高かったため使わない。
 */

export const SAMPLES = [
  // [ファイル名, MIDI, 測定したずれ（セント）]
  ['A0', 21, -23.7], ['C1', 24, -20.9], ['Ds1', 27, -15.8], ['Fs1', 30, -10.5],
  ['A1', 33, -7.0], ['C2', 36, -7.5], ['Ds2', 39, -8.9], ['Fs2', 42, -5.8],
  ['A2', 45, -5.6], ['C3', 48, -3.5], ['Ds3', 51, -1.8], ['Fs3', 54, -3.0],
  ['A3', 57, 0.7], ['C4', 60, 0.1], ['Ds4', 63, 1.0], ['Fs4', 66, -2.6],
  ['A4', 69, 2.0], ['C5', 72, 3.1], ['Ds5', 75, 3.2], ['Fs5', 78, 4.9],
  ['A5', 81, 7.5], ['C6', 84, 8.7], ['Ds6', 87, 10.2], ['Fs6', 90, 11.5],
  ['A6', 93, 11.3], ['C7', 96, 23.0], ['Ds7', 99, 18.8], ['Fs7', 102, 26.7],
  ['A7', 105, 38.3],
].map(([file, midi, cents]) => ({ file, midi, cents, correct: midi >= 36 ? cents : 0 }));

/* その音に使うサンプル（いちばん近いもの。同じ距離なら下のサンプルを上げる） */
export function sampleFor(midi) {
  let best = SAMPLES[0];
  for (const s of SAMPLES) {
    const d = Math.abs(s.midi - midi), bd = Math.abs(best.midi - midi);
    if (d < bd || (d === bd && s.midi < best.midi)) best = s;
  }
  return best;
}

/* 再生速度。サンプルの実際の高さ × 速度 = 平均律の目標の高さ（補正対象のとき） */
export function playbackRate(midi, s = sampleFor(midi)) {
  return Math.pow(2, (midi - s.midi) / 12) * Math.pow(2, -s.correct / 1200);
}

export class Piano {
  constructor(base = 'samples/piano/') {
    this.base = base;
    this.ctx = null;
    this.master = null;
    this.buffers = new Map();   // file → AudioBuffer
    this.loading = new Map();   // file → Promise
    this.volume = 0.8;
    this.voices = new Set();
    this.recording = false;
  }

  get supported() {
    return !!(window.AudioContext || window.webkitAudioContext);
  }

  /* ブラウザは、ユーザーのタップの中でないと音を出せない。最初のタップで呼ぶ */
  unlock() {
    if (!this.supported) return false;
    try {
      // iPhone のマナースイッチがオンでも鳴らす（Safari 16.4+）
      // マイクで聞いている間は録音しながら鳴らす設定のままにする
      if (navigator.audioSession) navigator.audioSession.type = this.recording ? 'play-and-record' : 'playback';
    } catch (e) {}
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      // 強い音でも割れないように軽いコンプレッサーを通す
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10; comp.ratio.value = 3;
      this.master.connect(comp).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  async loadSample(s) {
    if (this.buffers.has(s.file)) return this.buffers.get(s.file);
    if (this.loading.has(s.file)) return this.loading.get(s.file);
    const p = (async () => {
      const res = await fetch(this.base + s.file + '.mp3');
      if (!res.ok) throw new Error('ピアノの音を読み込めませんでした（' + res.status + '）');
      const arr = await res.arrayBuffer();
      const buf = await new Promise((ok, ng) => {
        const r = this.ctx.decodeAudioData(arr, ok, ng);
        if (r && r.then) r.then(ok, ng);
      });
      this.buffers.set(s.file, buf);
      return buf;
    })();
    this.loading.set(s.file, p);
    try { return await p; } finally { this.loading.delete(s.file); }
  }

  /* 練習で使う音のサンプルを先に読み込む */
  async preload(midis) {
    if (!this.ctx) return;
    const need = new Map();
    for (const m of midis) { const s = sampleFor(m); need.set(s.file, s); }
    await Promise.all([...need.values()].map(s => this.loadSample(s).catch(() => null)));
  }

  /* 鳴らす。戻り値は実際に音が出始める AudioContext 上の時刻（読み込み待ちがあれば遅れる） */
  async play(midi, { dur = 1.6, vel = 0.9, stopOthers = true } = {}) {
    if (!this.unlock()) return null;
    const s = sampleFor(midi);
    const buf = await this.loadSample(s);
    if (stopOthers) this.stopAll(0.08);
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = playbackRate(midi, s);
    const g = ctx.createGain();
    const t0 = ctx.currentTime + 0.01;
    g.gain.setValueAtTime(vel, t0);
    g.gain.setValueAtTime(vel, t0 + dur);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur + 0.9);  // 鍵盤から指を離したような減衰
    src.connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 1);
    const v = { src, g };
    this.voices.add(v);
    src.onended = () => this.voices.delete(v);
    return t0;
  }

  stopAll(fade = 0.1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const v of this.voices) {
      try {
        v.g.gain.cancelScheduledValues(t);
        v.g.gain.setValueAtTime(v.g.gain.value, t);
        v.g.gain.exponentialRampToValueAtTime(0.0008, t + fade);
        v.src.stop(t + fade + 0.02);
      } catch (e) {}
    }
    this.voices.clear();
  }
}
