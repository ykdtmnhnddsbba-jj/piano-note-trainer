/* きらきら演出（軽いもの）
 * - CSS の transform と opacity だけで動かす（重くならない）
 * - 数は少なめ。終わったら要素を消す
 * - 「視差効果を減らす」設定の端末では何もしない */
const reduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let layer = null;
function getLayer() {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  return layer;
}
const STAR_COLORS = ['#ffd86b', '#ffffff', '#9fd8ff', '#ff9ccf', '#b9a5ff'];
const CONFETTI = ['#e46a6a', '#ef9a5c', '#eccd62', '#69bf8c', '#6c9de6', '#a78ae0', '#e0479a'];

/* 要素のまわりに小さな星をぱっと散らす（正解のとき） */
export function starBurst(el, { n = 7, spread = 70 } = {}) {
  if (!el || reduced() || typeof el.getBoundingClientRect !== 'function') return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const L = getLayer();
  const cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
    const d = spread * (0.6 + Math.random() * 0.5);
    const s = document.createElement('i');
    s.className = 'fx-star';
    s.style.left = cx + 'px';
    s.style.top = cy + 'px';
    s.style.setProperty('--dx', Math.cos(a) * d + 'px');
    s.style.setProperty('--dy', Math.sin(a) * d * 0.7 + 'px');
    s.style.setProperty('--c', STAR_COLORS[i % STAR_COLORS.length]);
    s.style.setProperty('--sz', 7 + Math.random() * 6 + 'px');
    s.addEventListener('animationend', () => s.remove());
    L.appendChild(s);
    setTimeout(() => s.remove(), 1200);
  }
}

/* 紙吹雪（レベルアップ・よくできた結果のとき）。7色はIMP.のメンバーカラー */
export function confetti({ n = 28 } = {}) {
  if (reduced()) return;
  const L = getLayer();
  const W = window.innerWidth || 400;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'fx-confetti';
    p.style.left = Math.random() * W + 'px';
    p.style.setProperty('--c', CONFETTI[i % CONFETTI.length]);
    p.style.setProperty('--x', (Math.random() * 2 - 1) * 60 + 'px');
    p.style.setProperty('--r', (Math.random() * 2 - 1) * 540 + 'deg');
    p.style.animationDelay = Math.random() * 0.35 + 's';
    p.style.animationDuration = 1.5 + Math.random() * 0.9 + 's';
    p.addEventListener('animationend', () => p.remove());
    L.appendChild(p);
    setTimeout(() => p.remove(), 3500);
  }
}
