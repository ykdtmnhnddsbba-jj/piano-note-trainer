/* がちゃん：なめらかな線で描いた版（シール風）と、Blender で作った立体版
 * どちらも庭の絵と同じ単位（1 = ドット1つ分）で、ドット絵のがちゃんと同じ場所・同じ大きさに立つ。
 * 立体版は img/gachan3d/ の画像を重ね、身につけるものは線で描いた版と同じ形を上にのせる。 */

const K = '#1a2238';                      // ふちの線
const BLUE = '#4a8fef', BLUE2 = '#3570cf', LIGHT = '#9fcbff';
const WHITE = '#f7f9ff', WHITE2 = '#d5def2', PINK = '#ff8fab', PINK2 = '#ff6f93';
const SW = 0.55;                          // 線の太さ
const f = n => +n.toFixed(2);

/* 大きさ：ドット絵（新しいがちゃん）と同じ幅・高さ・首と目の位置 */
export const FRONT = {
  baby: { w: 16, h: 15, neck: 11, eye: 6 },
  young: { w: 20, h: 19, neck: 14, eye: 8 },
  adult: { w: 24, h: 22, neck: 16, eye: 9 },
};
export const SIDE_BOX = {
  baby: { w: 20, h: 15, head: [14, 6, 5, 4.8], neckX: 10, back: [4, 6] },
  young: { w: 25, h: 18, head: [17.5, 7, 6, 5.6], neckX: 12, back: [4, 7] },
  adult: { w: 30, h: 22, head: [21, 8, 7.2, 6.6], neckX: 15, back: [5, 8] },
};

/* 正面の形（庭の座標）。立体版の Blender の台本も同じ数字を使う */
export function frontGeo(stage) {
  const { w, h, neck, eye } = FRONT[stage];
  const top = 61 - h, cx = 64;
  const headTop = top + h * 0.1, headBot = top + neck + 1.2;
  const head = { cx, cy: (headTop + headBot) / 2, rx: w * 0.47, ry: (headBot - headTop) / 2 };
  const bodyTop = headBot - 3.2;
  const body = { cx, cy: (bodyTop + 60.8) / 2, rx: w * 0.33, ry: (60.8 - bodyTop) / 2 };
  const eyeY = top + eye + 1.1, eyeDx = w * 0.19;
  return {
    stage, w, h, top, cx, head, body,
    neckY: top + neck,
    ear: { dx: w * 0.31, cy: top + h * 0.13, r: w * 0.13 },
    eye: { y: eyeY, dx: eyeDx, rx: w * 0.09, ry: w * 0.112 },
    muzzle: { cy: head.cy + head.ry * 0.5, rx: w * 0.21, ry: head.ry * 0.33 },
  };
}

/* ---- 正面 ---- */
function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${extra}/>`;
}
const line = ` stroke="${K}" stroke-width="${SW}"`;

function tailPath(g, wag) {
  const x0 = g.cx + g.body.rx * 0.75, y0 = 60;
  const ex = g.cx + g.w * 0.52 + wag * 0.6, ey = g.top + g.h * 0.48 - wag;
  return `M${f(x0)} ${f(y0)} C${f(x0 + g.w * 0.3)} ${f(y0 - 1)} ${f(ex + 1.5)} ${f(ey + 5)} ${f(ex)} ${f(ey)}`;
}
function tail(g, wag, stripe) {
  const d = tailPath(g, wag), tw = g.w * 0.075;
  return `<path d="${d}" fill="none" stroke="${K}" stroke-width="${f(tw + SW * 2)}" stroke-linecap="round"/>`
    + `<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="${f(tw)}" stroke-linecap="round"/>`
    + `<path d="${d}" fill="none" stroke="${stripe}" stroke-width="${f(tw)}" stroke-dasharray="${f(g.w * 0.04)} ${f(g.w * 0.08)}" stroke-dashoffset="-1"/>`;
}

/* 目：開いている（大きな瞳と光）・閉じている（にっこり） */
function eyesOpen(g) {
  const { y, dx, rx, ry } = g.eye;
  return [-1, 1].map(s => {
    const x = g.cx + s * dx;
    return ellipse(x, y, rx, ry, '#141a33')
      + ellipse(x - rx * 0.32, y - ry * 0.38, rx * 0.44, rx * 0.44, '#ffffff')
      + ellipse(x + rx * 0.38, y + ry * 0.42, rx * 0.2, rx * 0.2, '#ffffff', ' fill-opacity="0.85"');
  }).join('');
}
function eyesClosed(g) {
  const { y, dx, rx } = g.eye;
  return [-1, 1].map(s => {
    const x = g.cx + s * dx;
    return `<path d="M${f(x - rx * 1.05)} ${f(y + 0.3)} Q${f(x)} ${f(y - rx * 1.3)} ${f(x + rx * 1.05)} ${f(y + 0.3)}" fill="none" stroke="#141a33" stroke-width="${f(SW * 1.5)}" stroke-linecap="round"/>`;
  }).join('');
}

/* からだ（目より下の部分）。目と小物は別に重ねる */
function frontBody(g, stripe) {
  const { head, body, ear, muzzle } = g;
  let s = '';
  // 足・腕
  for (const k of [-1, 1]) s += ellipse(g.cx + k * g.w * 0.17, 60.2, g.w * 0.12, g.w * 0.07, WHITE, line);
  s += ellipse(body.cx, body.cy, body.rx, body.ry, BLUE, line);
  s += ellipse(body.cx, body.cy + body.ry * 0.18, body.rx * 0.58, body.ry * 0.62, WHITE);
  for (const k of [-1, 1]) {
    const x = g.cx + k * body.rx;
    s += `<path d="M${f(x)} ${f(body.cy - 0.6)} q${f(-k * 1.6)} 0.2 ${f(-k * 2.4)} 0.9" fill="none" stroke="${stripe}" stroke-width="${f(SW * 1.3)}" stroke-linecap="round"/>`;
    s += ellipse(g.cx + k * body.rx * 0.82, body.cy + body.ry * 0.1, g.w * 0.08, g.w * 0.11, BLUE, line);
  }
  // 耳
  for (const k of [-1, 1]) {
    const x = g.cx + k * ear.dx;
    s += ellipse(x, ear.cy, ear.r, ear.r * 1.05, BLUE, line) + ellipse(x, ear.cy + ear.r * 0.12, ear.r * 0.55, ear.r * 0.6, PINK);
  }
  // 頭
  s += ellipse(head.cx, head.cy, head.rx, head.ry, BLUE, line);
  s += ellipse(head.cx - head.rx * 0.35, head.cy - head.ry * 0.55, head.rx * 0.28, head.ry * 0.16, LIGHT, ' fill-opacity="0.55"');
  // ひたいのしま
  const ft = head.cy - head.ry;
  for (const [dx, len] of [[-0.18, 0.32], [0, 0.42], [0.18, 0.32]]) {
    const x = g.cx + dx * head.rx;
    s += `<path d="M${f(x - 0.55)} ${f(ft + 0.2)} L${f(x)} ${f(ft + len * head.ry)} L${f(x + 0.55)} ${f(ft + 0.2)} Z" fill="${stripe}"/>`;
  }
  // 頬のしま
  for (const k of [-1, 1]) for (const dy of [0.12, 0.4]) {
    const x = g.cx + k * head.rx * (dy > 0.3 ? 0.96 : 1), y = head.cy + dy * head.ry;
    s += `<path d="M${f(x - k * 0.15)} ${f(y - 0.45)} L${f(x - k * head.rx * 0.17)} ${f(y)} L${f(x - k * 0.15)} ${f(y + 0.45)} Z" fill="${stripe}"/>`;
  }
  // 口のまわり・ほっぺ・鼻・口
  s += ellipse(g.cx, muzzle.cy, muzzle.rx, muzzle.ry, WHITE);
  for (const k of [-1, 1]) s += ellipse(g.cx + k * head.rx * 0.6, g.eye.y + g.eye.ry * 1.45, g.w * 0.075, g.w * 0.045, PINK, ' fill-opacity="0.75"');
  const ny = muzzle.cy - muzzle.ry * 0.55, nw = g.w * 0.05;
  s += `<path d="M${f(g.cx - nw)} ${f(ny)} Q${f(g.cx)} ${f(ny - 0.3)} ${f(g.cx + nw)} ${f(ny)} Q${f(g.cx)} ${f(ny + nw * 1.3)} ${f(g.cx - nw)} ${f(ny)} Z" fill="${PINK2}"/>`;
  const my = ny + nw * 0.9, mw = g.w * 0.07;
  s += `<path d="M${f(g.cx - mw)} ${f(my + 0.5)} Q${f(g.cx - mw / 2)} ${f(my + 1.2)} ${f(g.cx)} ${f(my + 0.2)} Q${f(g.cx + mw / 2)} ${f(my + 1.2)} ${f(g.cx + mw)} ${f(my + 0.5)}" fill="none" stroke="${K}" stroke-width="${f(SW * 0.8)}" stroke-linecap="round"/>`;
  return s;
}

/* ---- 身につけるもの（正面）。立体版にも同じものを重ねる ---- */
const AC1 = '#1f3a8a', AC2 = '#0f1f55', AC3 = '#9cc4ff', GOLD = '#ffcf4a', GOLD2 = '#d89a1c', RED = '#e2474f', RED2 = '#a82a35';
const IMP7 = ['#e46a6a', '#ef9a5c', '#eccd62', '#69bf8c', '#6c9de6', '#a78ae0', '#e0479a'];

export function capeFront(g) {
  const y = g.neckY - 0.5, wd = g.body.rx + 2.2;
  return `<path d="M${f(g.cx - g.body.rx * 0.8)} ${f(y)} Q${f(g.cx - wd - 0.5)} ${f(58)} ${f(g.cx - wd)} ${f(60.5)} L${f(g.cx + wd)} ${f(60.5)} Q${f(g.cx + wd + 0.5)} 58 ${f(g.cx + g.body.rx * 0.8)} ${f(y)} Z" fill="#7d4bd1"${line}/>`
    + `<path d="M${f(g.cx - wd + 0.3)} 59.6 L${f(g.cx + wd - 0.3)} 59.6" stroke="#5a30a6" stroke-width="0.9"/>`;
}
function sparkle(x, y, r) {
  return `<path d="M${f(x)} ${f(y - r)} Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)} Q${f(x)} ${f(y)} ${f(x)} ${f(y + r)} Q${f(x)} ${f(y)} ${f(x - r)} ${f(y)} Q${f(x)} ${f(y)} ${f(x)} ${f(y - r)} Z" fill="${GOLD}" stroke="#fff7c2" stroke-width="0.25"/>`;
}
export function accFront(g, acc) {
  let s = '';
  const cx = g.cx, ny = g.neckY, bw = g.body.rx * 0.92;
  for (const [id, c1, c2] of [['scarf', RED, RED2], ['bluescarf', AC1, AC2]]) if (acc.includes(id)) {
    s += `<rect x="${f(cx - bw)}" y="${f(ny - 0.4)}" width="${f(bw * 2)}" height="2.2" rx="1.1" fill="${c1}"${line}/>`;
    s += `<path d="M${f(cx + 2.6)} ${f(ny + 1.2)} l0.6 4.2 l2.4 -0.4 l-0.9 -3.9 Z" fill="${c1}"${line}/>`;
    s += `<path d="M${f(cx - bw + 1.5)} ${f(ny + 0.7)} H${f(cx + bw - 1.5)}" stroke="${c2}" stroke-width="0.45" stroke-dasharray="0.8 1.4"/>`;
  }
  if (acc.includes('bell')) {
    s += `<rect x="${f(cx - bw * 0.85)}" y="${f(ny - 0.2)}" width="${f(bw * 1.7)}" height="1.1" rx="0.55" fill="${RED}"${line}/>`;
    s += ellipse(cx, ny + 1.9, 1.35, 1.3, GOLD, line) + `<path d="M${f(cx - 0.9)} ${f(ny + 2.1)} H${f(cx + 0.9)}" stroke="${GOLD2}" stroke-width="0.4"/>` + ellipse(cx - 0.45, ny + 1.4, 0.35, 0.3, '#fff7c2');
  }
  if (acc.includes('bowtie')) {
    s += `<path d="M${f(cx)} ${f(ny + 1)} L${f(cx - 3.4)} ${f(ny - 0.6)} L${f(cx - 3.4)} ${f(ny + 2.6)} Z M${f(cx)} ${f(ny + 1)} L${f(cx + 3.4)} ${f(ny - 0.6)} L${f(cx + 3.4)} ${f(ny + 2.6)} Z" fill="${AC1}"${line} stroke-linejoin="round"/>`;
    s += ellipse(cx, ny + 1, 0.95, 0.95, AC2, line) + ellipse(cx - 2.5, ny + 0.6, 0.45, 0.35, AC3);
  }
  if (acc.includes('badge')) {
    const bx = cx - g.body.rx * 0.45, by = ny + (acc.includes('scarf') || acc.includes('bluescarf') ? 4.2 : 3.2), r = 1.5;
    IMP7.forEach((c, i) => {
      const a0 = (i / 7) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / 7) * Math.PI * 2 - Math.PI / 2;
      s += `<path d="M${f(bx)} ${f(by)} L${f(bx + r * Math.cos(a0))} ${f(by + r * Math.sin(a0))} A${r} ${r} 0 0 1 ${f(bx + r * Math.cos(a1))} ${f(by + r * Math.sin(a1))} Z" fill="${c}"/>`;
    });
    s += `<circle cx="${f(bx)}" cy="${f(by)}" r="${r}" fill="none"${line}/>` + ellipse(bx, by, 0.5, 0.5, WHITE);
  }
  const ht = g.head.cy - g.head.ry;
  if (acc.includes('phones')) {
    const hx = g.head.rx + 0.4;
    s += `<path d="M${f(cx - hx + 0.3)} ${f(g.eye.y)} C${f(cx - hx)} ${f(ht - 4)} ${f(cx + hx)} ${f(ht - 4)} ${f(cx + hx - 0.3)} ${f(g.eye.y)}" fill="none" stroke="#2a2f45" stroke-width="1.2" stroke-linecap="round"/>`;
    for (const k of [-1, 1]) s += `<rect x="${f(cx + k * hx - 1.6)}" y="${f(g.eye.y - 1.8)}" width="3.2" height="4.4" rx="1.4" fill="#2a2f45"${line}/>` + ellipse(cx + k * hx, g.eye.y + 0.4, 0.7, 1.1, GOLD);
  }
  if (acc.includes('beret')) {
    const by = acc.includes('phones') ? ht - 2.6 : ht + 0.3;
    s += `<path d="M${f(cx - 5.6)} ${f(by + 0.6)} Q${f(cx - 5)} ${f(by - 3.4)} ${f(cx + 0.5)} ${f(by - 3.2)} Q${f(cx + 6)} ${f(by - 3)} ${f(cx + 5.4)} ${f(by + 0.8)} Q${f(cx)} ${f(by + 1.8)} ${f(cx - 5.6)} ${f(by + 0.6)} Z" fill="${AC1}"${line}/>`;
    s += `<path d="M${f(cx + 0.4)} ${f(by - 3.1)} l0.3 -1.1" stroke="${AC2}" stroke-width="0.7" stroke-linecap="round"/>` + ellipse(cx - 2.6, by - 1.4, 1.2, 0.5, AC3, ' fill-opacity="0.6"');
  }
  if (acc.includes('crown')) {
    const ct = ht - (acc.includes('phones') ? 5.6 : 3.8);
    s += `<path d="M${f(cx - 4)} ${f(ct + 4)} L${f(cx - 4.4)} ${f(ct + 0.6)} L${f(cx - 2)} ${f(ct + 2.2)} L${f(cx)} ${f(ct - 0.4)} L${f(cx + 2)} ${f(ct + 2.2)} L${f(cx + 4.4)} ${f(ct + 0.6)} L${f(cx + 4)} ${f(ct + 4)} Z" fill="${GOLD}"${line} stroke-linejoin="round"/>`;
    s += ellipse(cx, ct + 2.9, 0.75, 0.75, RED) + `<path d="M${f(cx - 3.8)} ${f(ct + 3.5)} H${f(cx + 3.8)}" stroke="${GOLD2}" stroke-width="0.5"/>`;
  }
  return s;
}
export function auraFront(g) {
  const pts = [[-g.w / 2 - 3, g.top + 4, 1.4], [g.w / 2 + 3, g.top + 6, 1.2], [-g.w / 2 - 2, g.top + g.h - 6, 1], [g.w / 2 + 2.5, g.top + g.h - 4, 1.3], [g.w * 0.3, g.top - 2, 1]];
  return pts.map(([dx, y, r]) => sparkle(g.cx + dx, y, r)).join('');
}

/* 正面のがちゃん（なめらか）：部品の文字列 { tailA, tailB, body, open, closed, acc, back, aura } */
export function smoothFront(stage, st) {
  const g = frontGeo(stage), stripe = st.legend ? GOLD : '#1d4596';
  return {
    geo: g,
    back: st.acc.includes('cape') ? capeFront(g) : '',
    tailA: tail(g, 0, stripe), tailB: tail(g, 1.6, stripe),
    body: frontBody(g, stripe),
    open: eyesOpen(g), closed: eyesClosed(g),
    acc: accFront(g, st.acc),
    aura: st.acc.includes('aura') ? auraFront(g) : '',
  };
}

/* ---- 横向き（右向き）。歩く2コマ ---- */
export function sideGeo(stage) {
  const b = SIDE_BOX[stage];
  const x0 = 64 - b.w / 2, y0 = 61 - b.h;
  const [hx, hy, hrx, hry] = b.head;
  return {
    stage, w: b.w, h: b.h, x0, y0,
    head: { cx: x0 + hx, cy: y0 + hy, rx: hrx, ry: hry },
    body: { cx: x0 + b.w * 0.4, cy: y0 + b.h * 0.6, rx: b.w * 0.3, ry: b.h * 0.22 },
    neckX: x0 + b.neckX, back: [x0 + b.back[0], y0 + b.back[1]],
  };
}
function sideBody(g, frame, stripe) {
  const { head, body } = g;
  let s = '';
  const legY = body.cy + body.ry * 0.5, footY = 60.4, lw = g.w * 0.085;
  const legs = [[-0.72, 0], [-0.32, 1], [0.32, 0], [0.7, 1]];
  // 奥の足（少し暗い）→ 胴 → 手前の足
  const leg = (rel, phase, shade) => {
    const sw = (phase === frame ? 1 : -1) * g.w * 0.035;
    const x = body.cx + rel * body.rx;
    return `<path d="M${f(x)} ${f(legY)} L${f(x + sw)} ${f(footY - 0.6)}" stroke="${K}" stroke-width="${f(lw + SW * 2)}" stroke-linecap="round"/>`
      + `<path d="M${f(x)} ${f(legY)} L${f(x + sw)} ${f(footY - 0.6)}" stroke="${shade}" stroke-width="${f(lw)}" stroke-linecap="round"/>`
      + ellipse(x + sw + 0.3, footY - 0.4, lw * 0.75, lw * 0.45, WHITE);
  };
  s += leg(legs[1][0], legs[1][1], BLUE2) + leg(legs[3][0], legs[3][1], BLUE2);
  // しっぽ（後ろ）
  const tx = body.cx - body.rx * 0.9, ty = body.cy - body.ry * 0.3;
  const td = `M${f(tx)} ${f(ty)} C${f(tx - g.w * 0.12)} ${f(ty)} ${f(g.x0 + 0.5)} ${f(g.y0 + g.h * 0.35)} ${f(g.x0 + 1.3)} ${f(g.y0 + g.h * 0.15 - frame * 0.6)}`, tw = g.w * 0.06;
  s += `<path d="${td}" fill="none" stroke="${K}" stroke-width="${f(tw + SW * 2)}" stroke-linecap="round"/><path d="${td}" fill="none" stroke="${BLUE}" stroke-width="${f(tw)}" stroke-linecap="round"/><path d="${td}" fill="none" stroke="${stripe}" stroke-width="${f(tw)}" stroke-dasharray="${f(g.w * 0.035)} ${f(g.w * 0.06)}"/>`;
  s += ellipse(body.cx, body.cy, body.rx, body.ry, BLUE, line);
  s += ellipse(body.cx + body.rx * 0.1, body.cy + body.ry * 0.45, body.rx * 0.7, body.ry * 0.45, WHITE);
  for (const r of [-0.5, -0.15, 0.2]) {
    const x = body.cx + r * body.rx;
    s += `<path d="M${f(x - 0.5)} ${f(body.cy - body.ry + 0.2)} L${f(x)} ${f(body.cy - body.ry * 0.2)} L${f(x + 0.5)} ${f(body.cy - body.ry + 0.2)} Z" fill="${stripe}"/>`;
  }
  s += leg(legs[0][0], legs[0][1], BLUE) + leg(legs[2][0], legs[2][1], BLUE);
  // 耳 → 頭
  s += ellipse(head.cx - head.rx * 0.35, head.cy - head.ry * 0.85, head.rx * 0.3, head.ry * 0.32, BLUE, line) + ellipse(head.cx - head.rx * 0.35, head.cy - head.ry * 0.8, head.rx * 0.15, head.ry * 0.18, PINK);
  s += ellipse(head.cx, head.cy, head.rx, head.ry, BLUE, line);
  s += ellipse(head.cx - head.rx * 0.2, head.cy - head.ry * 0.55, head.rx * 0.35, head.ry * 0.16, LIGHT, ' fill-opacity="0.55"');
  for (const dx of [-0.55, -0.3]) {
    const x = head.cx + dx * head.rx, t = head.cy - head.ry;
    s += `<path d="M${f(x - 0.5)} ${f(t + 0.4)} L${f(x)} ${f(t + head.ry * 0.45)} L${f(x + 0.5)} ${f(t + 0.4)} Z" fill="${stripe}"/>`;
  }
  s += ellipse(head.cx + head.rx * 0.62, head.cy + head.ry * 0.4, head.rx * 0.48, head.ry * 0.34, WHITE);
  s += ellipse(head.cx + head.rx * 0.98, head.cy + head.ry * 0.16, head.rx * 0.14, head.ry * 0.12, PINK2);
  s += ellipse(head.cx + head.rx * 0.35, head.cy + head.ry * 0.38, head.rx * 0.16, head.ry * 0.1, PINK2, ' fill-opacity="0.5"');
  return s;
}
function sideEye(g) {
  const { head } = g, x = head.cx + head.rx * 0.38, y = head.cy - head.ry * 0.08, rx = head.rx * 0.2, ry = head.ry * 0.29;
  return ellipse(x, y, rx, ry, '#141a33') + ellipse(x - rx * 0.3, y - ry * 0.38, rx * 0.45, rx * 0.45, '#ffffff');
}
export function accSide(g, acc) {
  let s = '';
  const { head } = g, nx = head.cx - head.rx * 0.78, y0 = head.cy + head.ry * 0.12, y1 = head.cy + head.ry * 0.98;
  const scarf = acc.includes('scarf') ? [RED, RED2] : acc.includes('bluescarf') ? [AC1, AC2] : null;
  if (scarf) s += `<path d="M${f(nx - 1)} ${f(y0)} Q${f(nx + 0.6)} ${f(y0 - 0.3)} ${f(nx + 1.4)} ${f(y0 + 0.4)} L${f(nx + 2)} ${f(y1)} Q${f(nx + 0.5)} ${f(y1 + 0.4)} ${f(nx - 0.6)} ${f(y1 - 0.2)} Z" fill="${scarf[0]}"${line}/><path d="M${f(nx - 0.6)} ${f(y0 + 1.2)} l-3.4 1.4 l0.5 1.6 l3.1 -1.1 Z" fill="${scarf[0]}"${line}/>`;
  if (acc.includes('bell')) s += `<path d="M${f(nx)} ${f(y0 + 0.4)} L${f(nx + 1)} ${f(y1 - 0.4)}" stroke="${RED}" stroke-width="1"/>` + ellipse(nx + 1.5, y1, 1, 1, GOLD, line);
  if (acc.includes('bowtie')) s += `<path d="M${f(nx + 1.6)} ${f(y1 - 0.6)} l1.6 -1.4 l0 2.8 Z M${f(nx + 1.6)} ${f(y1 - 0.6)} l-1.4 -1.2 l0 2.4 Z" fill="${AC1}"${line} stroke-linejoin="round"/>`;
  const top = head.cy - head.ry;
  if (acc.includes('phones')) s += `<path d="M${f(head.cx - head.rx * 0.75)} ${f(top + 1.5)} Q${f(head.cx - head.rx * 0.3)} ${f(top - 2.4)} ${f(head.cx + head.rx * 0.1)} ${f(top + 1.2)}" fill="none" stroke="#2a2f45" stroke-width="1.1" stroke-linecap="round"/><rect x="${f(head.cx - head.rx * 0.35 - 1.7)}" y="${f(head.cy - head.ry * 0.1 - 2.2)}" width="3.4" height="4.4" rx="1.4" fill="#2a2f45"${line}/>` + ellipse(head.cx - head.rx * 0.35, head.cy - head.ry * 0.1, 0.7, 1.1, GOLD);
  if (acc.includes('beret')) {
    const by = top + (acc.includes('phones') ? -2 : 0.6), bx = head.cx;
    s += `<path d="M${f(bx - 4.6)} ${f(by + 0.5)} Q${f(bx - 4)} ${f(by - 3)} ${f(bx + 0.6)} ${f(by - 2.8)} Q${f(bx + 5)} ${f(by - 2.6)} ${f(bx + 4.4)} ${f(by + 0.6)} Q${f(bx)} ${f(by + 1.5)} ${f(bx - 4.6)} ${f(by + 0.5)} Z" fill="${AC1}"${line}/>`;
  }
  if (acc.includes('crown')) {
    const ct = top - (acc.includes('phones') ? 5.4 : 3.6), cx = head.cx;
    s += `<path d="M${f(cx - 3.6)} ${f(ct + 4)} L${f(cx - 4)} ${f(ct + 0.6)} L${f(cx - 1.8)} ${f(ct + 2.2)} L${f(cx)} ${f(ct - 0.4)} L${f(cx + 1.8)} ${f(ct + 2.2)} L${f(cx + 4)} ${f(ct + 0.6)} L${f(cx + 3.6)} ${f(ct + 4)} Z" fill="${GOLD}"${line} stroke-linejoin="round"/>` + ellipse(cx, ct + 2.9, 0.7, 0.7, RED);
  }
  return s;
}
function capeSide(g) {
  const [bx, by] = g.back, nx = g.neckX;
  return `<path d="M${f(nx + 1)} ${f(by - 0.6)} Q${f(bx)} ${f(by - 1.4)} ${f(bx - 2)} ${f(by + 3.6)} L${f(bx + 2.5)} ${f(by + 3.2)} Q${f(nx - 2)} ${f(by + 1.8)} ${f(nx + 1)} ${f(by + 1.6)} Z" fill="#7d4bd1"${line}/>`;
}
export function auraSide(g) {
  return [[-3, g.y0 + 2, 1.2], [g.w + 2, g.y0 + 4, 1.1], [-1, g.y0 + g.h - 4, 1], [g.w + 1, g.y0 + g.h - 3, 1.2]].map(([dx, y, r]) => sparkle(g.x0 + dx, y, r)).join('');
}
/* 横向きのがちゃん（なめらか）：{ a, b, acc, back, aura } */
export function smoothSide(stage, st) {
  const g = sideGeo(stage), stripe = st.legend ? GOLD : '#1d4596';
  return {
    geo: g,
    back: st.acc.includes('cape') ? capeSide(g) : '',
    a: sideBody(g, 0, stripe) + sideEye(g), b: sideBody(g, 1, stripe) + sideEye(g),
    acc: accSide(g, st.acc),
    aura: st.acc.includes('aura') ? auraSide(g) : '',
  };
}

/* ---- 立体版の画像 ----
 * 画像は Blender で「庭の座標」と同じ縮尺（1単位 = 8画素）で書き出してある（作り方は tools/gachan3d/）。
 * 置く場所は書き出したときの枠：正面は幅 w+8・高さ h+7、横向きは幅 w+6・高さ h+6（足もと中央 64, 61 が基準）。 */
export const IMG3D_DIR = 'img/gachan3d/';
export function img3dBox(stage, kind) {
  if (kind === 'front' || kind === 'blink') { const { w, h } = FRONT[stage]; return { x: 64 - (w / 2 + 4), y: 61 - (h + 5), w: w + 8, h: h + 7 }; }
  const { w, h } = SIDE_BOX[stage];
  return { x: 64 - (w / 2 + 3), y: 61 - (h + 4), w: w + 6, h: h + 6 };
}
export function img3dFile(stage, kind, legend) {
  return `${IMG3D_DIR}${stage}-${kind}${legend && stage === 'adult' ? '-gold' : ''}.webp`;
}
export function img3d(stage, kind, legend) {
  const b = img3dBox(stage, kind);
  return `<image href="${img3dFile(stage, kind, legend)}" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/>`;
}
