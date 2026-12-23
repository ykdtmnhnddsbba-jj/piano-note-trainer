/* マイクでピアノの音を聞く（ブラウザのマイク＋Web Audio） */
<<<<<<< HEAD
import { NoteDetector } from './pitch.js?v=202612231009';
=======
import { NoteDetector } from './pitch.js?v=202612231009';
>>>>>>> origin/main

export const micSupported = () => typeof navigator !== 'undefined' && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

export class PianoMic {
  constructor() { this.onNote = null; this.onLevel = null; this.det = null; }
  get active() { return !!this.stream; }
  /* ctx：アプリの AudioContext（音を鳴らすのと同じもの） */
  async start(ctx, { minMidi, maxMidi, sensitivity = 1 } = {}) {
    if (!micSupported()) throw new Error('このブラウザはマイクに対応していません');
    if (this.stream) { this.setRange(minMidi, maxMidi); this.det.sensitivity = sensitivity; this.det.rearm(); return; }
    // iPhone：録音しながら鳴らせるようにする
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) { /* なくてもよい */ }
    let stream;
    try {
      // ピアノの音をそのまま聞きたいので、雑音消し・音量の自動調整・エコー消しは切る
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e2) { /* なし */ }
      const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
      throw new Error(denied ? 'マイクの使用が許可されていません。ブラウザの設定でこのサイトのマイクを許可してください' : 'マイクを使えませんでした');
    }
    if (ctx.state !== 'running') await ctx.resume();
    this.stream = stream;
    this.ctx = ctx;
    this.src = ctx.createMediaStreamSource(stream);
    this.an = ctx.createAnalyser();
    this.an.fftSize = 4096;
    this.zero = ctx.createGain();
    this.zero.gain.value = 0;   // スピーカーからは出さない
    this.src.connect(this.an);
    this.an.connect(this.zero).connect(ctx.destination);
    this.buf = new Float32Array(this.an.fftSize);
    this.det = new NoteDetector({ sampleRate: ctx.sampleRate, minMidi, maxMidi, sensitivity });
    this.timer = setInterval(() => this.tick(), 40);
  }
  setRange(minMidi, maxMidi) { if (this.det) this.det.setRange(minMidi, maxMidi); }
  mute(ms) { if (this.det) this.det.mute(performance.now() + ms); }
  rearm() { if (this.det) this.det.rearm(); }
  tick() {
    if (!this.an) return;
    this.an.getFloatTimeDomainData(this.buf);
    const o = this.det.push(this.buf, performance.now());
    if (this.onLevel) this.onLevel(o);
    if (o.note && this.onNote) this.onNote(o.note);
  }
  stop() {
    clearInterval(this.timer);
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    try { if (this.src) this.src.disconnect(); if (this.an) this.an.disconnect(); if (this.zero) this.zero.disconnect(); } catch (e) { /* なし */ }
    this.stream = this.src = this.an = this.zero = null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* なし */ }
  }
}
