/* おみくじの舞台の音（素材を使わず、その場で作る）。どれも ctx と出口を受けとる */
function noise(ctx, dur, shape) { const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n, i / ctx.sampleRate); const s = ctx.createBufferSource(); s.buffer = buf; return s; }
function hiss(ctx, out, dur, shape, type, freq, gain, q = .7) { const s = noise(ctx, dur, shape), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f).connect(g).connect(out); s.start(); return s; }
/* 高さが動く音 */
function glide(ctx, out, type, f0, f1, dur, gain) { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02); return o; }
/* 筒の中で、棒がカラカラ鳴る */
export const rattle = (ctx, out) => hiss(ctx, out, .5, (q, t) => Math.exp(-((t * 17) % 1) * 9) * Math.sin(Math.PI * q) ** .5, 'bandpass', 2300, .8, 2.2);
/* 太鼓の「ドン」 */
export const taiko = (ctx, out, gain = .5) => { hiss(ctx, out, .12, q => Math.exp(-q * 9), 'lowpass', 900, gain * .5); return glide(ctx, out, 'sine', 150, 58, .5, gain); };
/* 手拍子 */
export const clap = (ctx, out, gain = .4) => hiss(ctx, out, .14, q => Math.exp(-q * 11), 'bandpass', 1500, gain, 1);
/* 遠くのかみなり。やわらかめ */
export const thunder = (ctx, out) => hiss(ctx, out, 2, (q, t) => Math.min(1, q * 30) * Math.exp(-q * 4.2) * (.65 + .35 * Math.sin(t * 34)), 'lowpass', 170, .85);
/* 魔法が飛ぶ「シュッ」 */
export const zip = (ctx, out, k = 1) => glide(ctx, out, 'triangle', 420 * k, 1500 * k, .24, .07);
/* 力がたまる「ゴゴゴ…」から上がっていく音 */
export const rise = (ctx, out, dur = 1.5) => { hiss(ctx, out, dur, q => q * q * Math.min(1, (1 - q) * 14), 'bandpass', 700, .22, .6); return glide(ctx, out, 'sine', 180, 900, dur, .06); };
