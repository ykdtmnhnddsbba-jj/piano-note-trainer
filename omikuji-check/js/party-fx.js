/* お祝いの舞台の、花火・紙ふぶき・きらめき（canvas 2枚：うしろの空と、いちばん手前）と、その場で作る音
 * 動きを減らす設定では、花火は動かない絵を1回だけ描く */
const TAU = Math.PI * 2;
export const SEVEN = ['#ff6b62', '#ff9cc8', '#7ddc97', '#6db4ff', '#ffd95e', '#bd9bff', '#ffab66'];
/* 形の花火の点（-1〜1） */
const ring = (cx, cy, rx, ry, n, rot = 0) => Array.from({ length: n }, (_, i) => { const a = TAU * i / n, x = rx * Math.cos(a), y = ry * Math.sin(a); return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; });
const seg = (x0, y0, x1, y1, n) => Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), y0 + (y1 - y0) * i / (n - 1)]);
export const SHAPES = {
  paw: [...ring(0, .38, .5, .4, 22), ...ring(0, .38, .25, .18, 9), ...ring(-.68, -.12, .19, .26, 10, -.3), ...ring(-.26, -.56, .2, .28, 10, -.1), ...ring(.26, -.56, .2, .28, 10, .1), ...ring(.68, -.12, .19, .26, 10, .3)],
  note: [...ring(-.3, .62, .32, .24, 16, -.35), ...ring(-.3, .62, .14, .1, 5, -.35), ...seg(0, .55, 0, -.85, 16), ...seg(0, -.85, .5, -.45, 9), ...seg(.5, -.45, .36, -.02, 6)],
  heart: Array.from({ length: 44 }, (_, i) => { const t = TAU * i / 44; return [16 * Math.sin(t) ** 3 / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]; }),
  star: Array.from({ length: 10 }, (_, i) => { const p = k => { const r = k % 2 ? .45 : 1, a = TAU * k / 10 - Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; }, [x0, y0] = p(i), [x1, y1] = p(i + 1); return seg(x0, y0, x1, y1, 6).slice(0, 5); }).flat(),
};

export function createFx(back, front, { reduced = () => false, onBurst = () => {} } = {}) {
  let W = 1, H = 1, dpr = 1, raf = 0, last = 0, sparks = [], rockets = [], paper = [];
  const b = back.getContext ? back.getContext('2d') : null, f = front.getContext ? front.getContext('2d') : null;
  function size() {
    const r = back.getBoundingClientRect(); W = r.width || 1; H = r.height || 1; dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [back, front]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  }
  const go = () => { if (!raf && b && f) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  function burst(x, y, color, { shape = '', r = 1, n = 54, two = '' } = {}) {
    if (!b) return;
    const R = Math.min(W, H * .8) * .27 * r, S = R * 1.75;   // S：はじめの速さ（空気でだんだん止まる）
    const add = (vx, vy, c, life, sz, d = 2.5) => sparks.push({ x, y, px: x, py: y, vx, vy, c, t: 0, life, sz, d, tw: Math.random() * 6 });
    if (SHAPES[shape]) for (const [a, c] of SHAPES[shape]) add(a * R * 5, c * R * 5, color, 2.2 + Math.random() * .3, 3.2, 5);   // 形の花火は、すぐ形になって、しばらく止まる
    else {
      for (let i = 0; i < n; i++) { const a = TAU * i / n + Math.random() * .08, k = .86 + Math.random() * .2; add(Math.cos(a) * S * k, Math.sin(a) * S * k, color, 1.5 + Math.random() * .6, 2.2); }
      for (let i = 0; i < n * .5; i++) { const a = Math.random() * TAU, k = .2 + Math.random() * .45; add(Math.cos(a) * S * k, Math.sin(a) * S * k, two || '#fff6d8', 1.1 + Math.random() * .6, 1.8); }
    }
    if (sparks.length > 900) sparks.splice(0, sparks.length - 900);
    onBurst(color); go();
  }
  /* 下から上がって開く。x, y は 0〜1 */
  function launch(x, y, color, opt = {}) {
    if (!b) return;
    if (reduced()) return still(x, y, color, opt);
    rockets.push({ x: x * W + (Math.random() - .5) * 20, x1: x * W, y0: H * .8, y1: y * H, t: 0, d: .62 + Math.random() * .16, color, opt }); go();
  }
  function still(x, y, color, { shape = '', r = 1 } = {}) {
    const R = Math.min(W, H * .8) * .2 * r, pts = SHAPES[shape] || [...ring(0, 0, 1, 1, 26), ...ring(0, 0, .6, .6, 16)];
    b.setTransform(dpr, 0, 0, dpr, 0, 0); b.fillStyle = color; b.shadowColor = color; b.shadowBlur = 8;
    for (const [a, c] of pts) { b.beginPath(); b.arc(x * W + a * R, y * H + c * R, 2.4, 0, TAU); b.fill(); }
    b.shadowBlur = 0;
  }
  /* 小さなきらめき（登場・名前・ろうそく）。x, y は px */
  function sparkle(x, y, color, n = 16, speed = 130) {
    if (!f || reduced()) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (.35 + Math.random()); paper.push({ k: 's', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, c: i % 3 ? color : '#fffbe6', t: 0, life: .6 + Math.random() * .6, sz: 3 + Math.random() * 4, r: Math.random() * 3 }); }
    go();
  }
  function confetti(n = 90, { up = false } = {}) {
    if (!f || reduced()) return;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      paper.push(up ? { k: 'c', x: side < 0 ? 0 : W, y: H * .72, vx: -side * (80 + Math.random() * W * 1.15), vy: -(H * .75 + Math.random() * H * .7), c: SEVEN[i % 7], t: 0, life: 5.5, sz: 6 + Math.random() * 6, r: Math.random() * 6, vr: 3 + Math.random() * 7, w: Math.random() * 6 }
        : { k: 'c', x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 40, vy: 60 + Math.random() * 60, c: SEVEN[i % 7], t: 0, life: 9, sz: 6 + Math.random() * 6, r: Math.random() * 6, vr: 2 + Math.random() * 5, w: Math.random() * 6 });
    }
    if (paper.length > 420) paper.splice(0, paper.length - 420);
    go();
  }
  /* ろうそくのけむり */
  function smoke(x, y) { if (!f || reduced()) return; for (let i = 0; i < 5; i++) paper.push({ k: 'm', x, y, vx: (Math.random() - .5) * 12, vy: -26 - Math.random() * 24, t: -i * .07, life: 1.3, sz: 4 + Math.random() * 3, c: '#dfe6ff', r: 0 }); go(); }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    // うしろの空：前のコマを少しずつ消して、尾を引かせる
    b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'destination-out'; b.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 7.5).toFixed(3)})`; b.fillRect(0, 0, back.width, back.height);
    b.setTransform(dpr, 0, 0, dpr, 0, 0); b.globalCompositeOperation = 'source-over'; b.lineCap = 'round';
    for (const r of rockets) {
      r.t += dt; const q = Math.min(1, r.t / r.d), e = 1 - (1 - q) ** 2, y = r.y0 + (r.y1 - r.y0) * e, x = r.x + (r.x1 - r.x) * e;
      b.fillStyle = '#fff3c8'; b.beginPath(); b.arc(x, y, 2.3, 0, TAU); b.fill();
      if (q >= 1) burst(r.x1, r.y1, r.color, r.opt);
    }
    rockets = rockets.filter(r => r.t < r.d);
    for (const s of sparks) {
      s.t += dt; const k = Math.exp(-s.d * dt); s.vx *= k; s.vy = s.vy * k + (s.d > 4 ? 14 : 34) * dt; s.px = s.x; s.py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
      const a = Math.max(0, 1 - (s.t / s.life) ** 2.2); if (a <= 0) continue;
      b.globalAlpha = a * (s.t > s.life * .55 ? .55 + .45 * Math.sin(now / 45 + s.tw) : 1); b.strokeStyle = s.t < .1 ? '#ffffff' : s.c; b.lineWidth = s.sz;
      b.beginPath(); b.moveTo(s.px, s.py); b.lineTo(s.x + .1, s.y); b.stroke();
    }
    b.globalAlpha = 1; sparks = sparks.filter(s => s.t < s.life);
    // 手前：毎コマ描き直す
    f.setTransform(dpr, 0, 0, dpr, 0, 0); f.clearRect(0, 0, W, H);
    for (const p of paper) {
      p.t += dt; if (p.t < 0) continue;
      const q = p.t / p.life;
      if (p.k === 'c') {
        const drag = Math.exp(-1.7 * dt); p.vx *= drag; p.vy = p.vy > 130 ? 130 : p.vy * (p.vy < 0 ? drag : 1) + 330 * dt; p.x += (p.vx + Math.sin(p.t * 2.6 + p.w) * 34) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        if (p.y > H + 20 && p.vy > 0) { p.t = p.life; continue; }
        f.save(); f.translate(p.x, p.y); f.rotate(p.r); f.scale(1, Math.cos(p.r * 1.7)); f.globalAlpha = Math.min(1, (1 - q) * 5); f.fillStyle = p.c; f.fillRect(-p.sz / 2, -p.sz * .32, p.sz, p.sz * .64); f.restore();
      } else if (p.k === 'm') { p.x += (p.vx + Math.sin(p.t * 5) * 9) * dt; p.y += p.vy * dt; f.globalAlpha = .32 * (1 - q); f.fillStyle = p.c; f.beginPath(); f.arc(p.x, p.y, p.sz * (1 + q * 2.2), 0, TAU); f.fill(); }
      else {
        const k = Math.exp(-2.4 * dt); p.vx *= k; p.vy = p.vy * k + 90 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const z = p.sz * (1 - q);
        f.globalAlpha = 1 - q * q; f.fillStyle = p.c; f.beginPath(); for (let i = 0; i < 8; i++) { const a = p.r + TAU * i / 8, d = i % 2 ? z * .32 : z; f.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); } f.fill();
      }
    }
    f.globalAlpha = 1; paper = paper.filter(p => p.t < p.life);
    if (rockets.length || sparks.length || paper.length) raf = requestAnimationFrame(frame);
    else { raf = 0; b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, back.width, back.height); }
  }
  function clear() { if (raf) cancelAnimationFrame(raf); raf = 0; sparks = []; rockets = []; paper = []; for (const [c, x] of [[back, b], [front, f]]) if (x) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, c.width, c.height); } }
  return { size, launch, sparkle, confetti, smoke, clear };
}

/* ---------- 音（素材を使わず、その場で作る） ---------- */
function noise(ctx, dur, shape) { const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n, i / ctx.sampleRate); const s = ctx.createBufferSource(); s.buffer = buf; return s; }
function play(ctx, out, src, type, freq, gain, q = .7) { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; src.connect(f).connect(g).connect(out); src.start(); return src; }
/* ドラムロール：こまかい打音がだんだん大きく */
export const drumroll = (ctx, out, dur = 1.8) => play(ctx, out, noise(ctx, dur, (q, t) => (.15 + .85 * q * q) * Math.exp(-((t * 21) % 1) * 3.2) * Math.min(1, (1 - q) * 25)), 'bandpass', 260, .9);
/* 花火の「どん」。遠くの空なので、やわらかく */
export const boom = (ctx, out, gain = .5) => play(ctx, out, noise(ctx, 1.1, q => Math.min(1, q * 60) * Math.exp(-q * 7)), 'lowpass', 190, gain);
/* 「ふーっ」 */
export const breath = (ctx, out) => play(ctx, out, noise(ctx, .9, q => Math.sin(Math.PI * Math.min(1, q * 1.15)) ** 1.4), 'bandpass', 900, .16, .5);
