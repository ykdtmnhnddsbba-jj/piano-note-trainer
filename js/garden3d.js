/* がちゃんの庭（立体版）：Blender で作った画像を、庭の座標（横128×縦64）に重ねて並べる。
 * 画像と置き場所は tools/gachan3d/ で作る（garden3d-data.js は自動で書き出したもの）。
 * 空・雲・月・星・虹・煙は、画像ではなく線と色のグラデーションで描く（時間で変わるため）。 */
<<<<<<< HEAD
import { G3D } from './garden3d-data.js?v=202612231009';
=======
import { G3D } from './garden3d-data.js?v=202612231009';
>>>>>>> origin/main

const DIR = 'img/g3d/';
const f = n => +(+n).toFixed(3);
export const has3d = name => !!G3D.items[name];
export function img(name, extra = '') {
  const r = G3D.items[name];
  if (!r) return '';
  return `<image href="${DIR}${name}.webp?v=${G3D.v}" x="${f(r[0])}" y="${f(r[1])}" width="${f(r[2])}" height="${f(r[3])}"${extra}/>`;
}
export const rectOf = name => G3D.items[name] || null;
export const lightsOf = name => G3D.items[name + '-lights'] || [];
const VEC = s => `<g shape-rendering="geometricPrecision">${s}</g>`;

const SKY = {
  morning: ['#ffc4a0', '#ffe0c0', '#dcefff'],
  day: ['#6ebcff', '#9fd5ff', '#d4eeff'],
  evening: ['#ff8a70', '#ffb488', '#ffdcaa'],
  night: ['#0d1230', '#172048', '#26305f'],
};

function cloud(x, y, s = 1, shade = '#dce9fa') {
  const e = (cx, cy, rx, ry, c) => `<ellipse cx="${f(x + cx * s)}" cy="${f(y + cy * s)}" rx="${f(rx * s)}" ry="${f(ry * s)}" fill="${c}"/>`;
  return `<g opacity="0.95">${e(6, 3.4, 6.2, 1.6, shade)}${e(3.2, 2.4, 3.2, 2.0, '#ffffff')}${e(6.6, 1.6, 3.4, 2.6, '#ffffff')}${e(9.6, 2.6, 2.8, 1.8, '#ffffff')}${e(5.6, 1.0, 1.6, 0.8, '#ffffff')}</g>`;
}

/* 空（時間で色が変わる）と、雲・太陽・月・星・虹 */
export function sky3d(tod, rainbow) {
  const c = SKY[tod];
  let s = `<defs><linearGradient id="g3sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="0.45" stop-color="${c[1]}"/><stop offset="0.8" stop-color="${c[2]}"/></linearGradient>`
    + `<radialGradient id="g3glow"><stop offset="0" stop-color="#fff6c8" stop-opacity="0.85"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="g3warm"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.55"/><stop offset="0.5" stop-color="#ffc860" stop-opacity="0.22"/><stop offset="1" stop-color="#ffc860" stop-opacity="0"/></radialGradient></defs>`
    + `<rect x="0" y="0" width="128" height="64" fill="url(#g3sky)"/>`;
  if (tod === 'night') {
    s += '<g class="gc-twinkle">' + [[8, 4], [22, 11], [37, 3], [55, 8], [70, 2], [86, 12], [99, 5], [118, 9], [126, 2], [46, 15], [12, 20], [62, 18], [30, 24]]
      .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.35 : 0.5}" fill="#fff7c2"/>`).join('') + '</g>';
    s += `<circle cx="104" cy="8" r="9" fill="url(#g3glow)" opacity="0.6"/><circle cx="104" cy="8" r="4" fill="#fff2b0"/><circle cx="105.8" cy="7" r="3.3" fill="${c[0]}"/>`;
  } else if (tod === 'evening') {
    s += `<circle cx="100" cy="26" r="11" fill="url(#g3glow)"/><circle cx="100" cy="26" r="4.6" fill="#ffd36b"/><circle cx="99" cy="25" r="3" fill="#ffe9a8" opacity="0.8"/>` + cloud(10, 8, 1.1, '#ffc9b0');
  } else {
    s += cloud(10, 6, 1.1) + cloud(80, 11, 0.95) + cloud(50, 2, 0.8);
  }
  if (rainbow && tod !== 'night') {
    s += '<g opacity="0.6" fill="none">' + ['#ff6b6b', '#ffb05a', '#ffe36b', '#7fd67a', '#6bb8ff', '#9a7cff'].map((col, i) => {
      const R = 46 - i * 1.1;
      return `<path d="M${f(64 - R)} 56 A${f(R)} ${f(R * 0.75)} 0 0 1 ${f(64 + R)} 56" stroke="${col}" stroke-width="1.15"/>`;
    }).join('') + '</g>';
  }
  return VEC(s);
}

/* 庭のものを並べる。描く順は前の版（ドット絵）と同じ */
export function garden3d(cv, st, season, dark, deco, ev) {
  const winter = season === 'winter';
  const lit = dark >= 0.18;
  const lights = [];
  const after = [];                     // 暗くしたあとに重ねる光
  const put = (name, cls, style) => { if (!has3d(name)) return; cls ? cv.group(cls, () => cv.raw(img(name)), style) : cv.raw(img(name)); };
  const withLight = name => {
    put(name);
    if (lit && has3d(name + '-light')) { after.push(img(name + '-light')); lights.push(...lightsOf(name).map(([x, y]) => [x, y, 7])); }
  };
  put(winter ? 'land-snow' : 'land-green');
  put('fence');
  const g = st.garden;
  if (g.includes('tree')) { put('tree-' + season); if (g.includes('swing')) put('swing', 'gc-swing'); }
  const hut = 'hut-' + st.hut;
  put(winter && has3d(hut + '-snow') ? hut + '-snow' : hut);
  if (lit && has3d(hut + '-light')) { after.push(img(hut + '-light')); lights.push(...lightsOf(hut).map(([x, y]) => [x, y, 7])); }
  if (st.hut === 'cabin') cv.group('gc-smoke', () => cv.raw(VEC(`<circle cx="36.5" cy="16" r="1.6" fill="#eef1f7" opacity="0.9"/><circle cx="38.5" cy="12" r="1.9" fill="#eef1f7" opacity="0.75"/><circle cx="37" cy="8" r="1.4" fill="#eef1f7" opacity="0.6"/>`)));
  if (g.includes('fountain')) { put('garden-fountain'); put('garden-drops', 'gc-drop'); }
  if (g.includes('pond')) { put('garden-pond'); put('garden-fish', 'gc-swim'); }
  if (g.includes('lamps')) withLight('garden-lamps');
  if (g.includes('flowers')) put(`flowers-${season}${g.includes('mushroom') ? '-more' : ''}`);
  if (g.includes('mushroom')) put('garden-mushroom');
  put('food-' + st.food);
  const has = id => deco.includes(id);
  if (has('balloon')) put('deco-balloon', 'gc-float');
  if (has('shooting')) cv.group('gc-shoot', () => cv.raw(VEC('<path d="M92 8 L97.5 3" stroke="#fff3b8" stroke-width="0.7" stroke-linecap="round" opacity="0.8"/><circle cx="97.6" cy="3" r="1" fill="#ffffff"/>')));
  if (has('garland')) withLight('deco-garland');
  if (has('birdhouse')) put('deco-birdhouse');
  if (has('pinwheel')) { put('deco-pinwheel-a', 'gc-spin-a'); put('deco-pinwheel-b', 'gc-spin-b'); }
  for (const k of ['sign', 'piano', 'trophy']) if (has(k)) put('deco-' + k);
  if (ev === 'ev_gachan_birthday') put('ev-balloons', 'gc-swim');
  if (ev === 'ev_debut') put('ev-pennants');
  if (g.includes('butterfly') && dark < 0.3) put('garden-butterfly', 'gc-fly');
  return { lights, after };
}

/* 暗い時間：光のまわりをふんわり明るく（暗くしたあとに重ねる） */
export function glow3d(lights, moon) {
  let s = '';
  for (const [x, y, r] of lights) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#g3warm)"/>`;
  if (moon) s += `<circle cx="104" cy="8" r="4" fill="#fff2b0"/><circle cx="105.8" cy="7" r="3.3" fill="#0d1230"/>`;
  return VEC(s);
}

/* がちゃん（立体版）：体と、身につけるもの（体に合わせて Blender で写した画像） */
export function accLayers(acc, side) {
  const out = [];
  const phones = acc.includes('phones'), scarf = acc.includes('scarf') || acc.includes('bluescarf');
  for (const id of ['cape', 'scarf', 'bluescarf', 'bell', 'bowtie', 'badge', 'glasses', 'phones', 'beret', 'crown']) {
    if (!acc.includes(id)) continue;
    if (id === 'badge') { if (!side) out.push(scarf ? 'badge-s' : 'badge'); continue; }
    if ((id === 'beret' || id === 'crown') && phones) { out.push(id + '-p'); continue; }
    out.push(id);
  }
  return out;
}
export function tigerName(stage, kind, legend) {
  const n = `${stage}-${kind}${legend ? '-gold' : ''}`;
  return has3d(n) ? n : `${stage}-${kind}`;
}
