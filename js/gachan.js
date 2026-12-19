/* がちゃん：青い虎のドット絵と、経験値・レベル・庭の成長
 * 絵はすべてこのファイルの点の並びと四角形から作る（画像ファイルは使わない）。
 * 経験値は回答の記録から計算するので、回答と一緒に Google ドライブで同期される。 */

/* ===================== 経験値とレベル ===================== */

export const MAX_LEVEL = 99;
/* レベル n から n+1 に上がるのに必要な経験値 */
export const needFor = n => 100 + 25 * (n - 1);

/* 経験値：正解 10、まちがい 2（がんばった分）、速い正解（1.5秒未満）+3、
 * 30問以上練習した日 +100、タイムアタックで自己ベスト更新（5問以上）+50 */
export function expOf(answers) {
  let exp = 0;
  const perDay = new Map();
  for (const a of answers) {
    if (a.v === 'fail') continue;
    exp += a.ok ? 10 : 2;
    if (a.ok && a.ms > 0 && a.ms < 1500) exp += 3;
    perDay.set(a.d, (perDay.get(a.d) || 0) + 1);
  }
  for (const n of perDay.values()) if (n >= 30) exp += 100;
  const runs = new Map();
  for (const a of answers) {
    if (!a.ta || a.v === 'fail') continue;
    const r = runs.get(a.ta) || { tk: a.tk, t: a.t, ok: 0 };
    if (a.ok) r.ok++;
    r.t = Math.min(r.t, a.t);
    runs.set(a.ta, r);
  }
  const best = new Map();
  for (const r of [...runs.values()].sort((x, y) => x.t - y.t)) {
    const b = best.get(r.tk) || 0;
    if (r.ok > b) { if (r.ok >= 5) exp += 50; best.set(r.tk, r.ok); }
  }
  return exp;
}

export function levelOf(exp) {
  let lv = 1, rest = exp;
  while (lv < MAX_LEVEL && rest >= needFor(lv)) { rest -= needFor(lv); lv++; }
  return { level: lv, into: lv >= MAX_LEVEL ? 0 : rest, need: lv >= MAX_LEVEL ? 0 : needFor(lv), exp };
}

/* ===================== レベルで増えるもの ===================== */

export const UNLOCKS = [
  { lv: 1, kind: 'tiger', id: 'baby', name: '子どものがちゃん' },
  { lv: 1, kind: 'hut', id: 'box', name: '段ボールのおうち' },
  { lv: 1, kind: 'food', id: 'milk', name: 'ミルクのお皿' },
  { lv: 3, kind: 'garden', id: 'flowers', name: '小さな花' },
  { lv: 4, kind: 'food', id: 'fish', name: 'お魚のお皿' },
  { lv: 5, kind: 'acc', id: 'bell', name: '鈴の首輪' },
  { lv: 6, kind: 'garden', id: 'fence', name: '白い柵' },
  { lv: 8, kind: 'hut', id: 'tent', name: 'しましまのテント' },
  { lv: 10, kind: 'tiger', id: 'young', name: '少し大きくなったがちゃん' },
  { lv: 10, kind: 'garden', id: 'tree', name: '季節で色が変わる木' },
  { lv: 12, kind: 'food', id: 'bowl', name: '骨つき肉のボウル' },
  { lv: 14, kind: 'garden', id: 'mushroom', name: 'きのこと草むら' },
  { lv: 15, kind: 'acc', id: 'scarf', name: '赤いマフラー' },
  { lv: 16, kind: 'hut', id: 'hut', name: '木の小屋' },
  { lv: 18, kind: 'garden', id: 'pond', name: 'お魚のいる池' },
  { lv: 20, kind: 'acc', id: 'phones', name: 'ヘッドホン' },
  { lv: 22, kind: 'food', id: 'stand', name: '木の餌台' },
  { lv: 25, kind: 'tiger', id: 'adult', name: 'おとなのがちゃん' },
  { lv: 26, kind: 'garden', id: 'swing', name: '木のブランコ' },
  { lv: 28, kind: 'hut', id: 'house', name: '赤い屋根の家' },
  { lv: 33, kind: 'garden', id: 'lamps', name: '夜に灯るランプ' },
  { lv: 35, kind: 'acc', id: 'cape', name: 'むらさきのマント' },
  { lv: 40, kind: 'food', id: 'feast', name: 'ごちそうのテーブル' },
  { lv: 42, kind: 'garden', id: 'butterfly', name: 'ちょうちょ' },
  { lv: 45, kind: 'hut', id: 'cabin', name: '煙突つきのログハウス' },
  { lv: 50, kind: 'acc', id: 'crown', name: '金の王冠' },
  { lv: 55, kind: 'garden', id: 'fountain', name: '噴水' },
  { lv: 60, kind: 'food', id: 'gold', name: '金の器' },
  { lv: 65, kind: 'hut', id: 'manor', name: '鍵盤の柵のお屋敷' },
  { lv: 70, kind: 'acc', id: 'aura', name: 'きらきら' },
  { lv: 80, kind: 'garden', id: 'rainbow', name: '虹' },
  { lv: 99, kind: 'tiger', id: 'legend', name: '伝説の金の縞' },
];

export function stateAt(level) {
  const st = { tiger: 'baby', hut: 'box', food: 'milk', acc: [], garden: [] };
  for (const u of UNLOCKS) {
    if (u.lv > level) continue;
    if (u.kind === 'acc' || u.kind === 'garden') st[u.kind].push(u.id);
    else if (u.kind === 'tiger' && u.id === 'legend') st.legend = true;
    else st[u.kind] = u.id;
  }
  return st;
}
export const nextUnlock = level => UNLOCKS.find(u => u.lv > level) || null;
export const unlocksBetween = (from, to) => UNLOCKS.filter(u => u.lv > from && u.lv <= to);

/* ===================== ドット絵 ===================== */

export const PAL = {
  k: '#1a2238', b: '#3f86e8', B: '#2c64bf', l: '#8cc0ff', d: '#173a86', w: '#f5f7ff', W: '#c9d4ee', p: '#ff8aa5',
  e: '#11152a', s: '#ffffff', y: '#ffcf4a', Y: '#d89a1c', r: '#e2474f', R: '#a82a35',
};
const M = half => half.map(r => r + [...r].reverse().join(''));
export const SPRITES = {
  baby: M([
'.kkk....',
'kbppk...',
'kbpbbkkk',
'.kbbbbdb',
'kdbbbbdb',
'kbbwwbbb',
'kdbsebbb',
'kdbeebbb',
'kbbbbbwp',
'.kbwwkwk',
'..kwwwkw',
'..kkbwww',
'..kbdbww',
'.kbdbbww',
'.kbbbkww',
'.kwwwkww',
'..kkkkkk',
]),
  young: M([
'..kkk.....',
'.kbppk....',
'kbbppbk...',
'kbbbbbbkkk',
'.kbbbbbbdb',
'kdbbbbbbdb',
'kbbbwwbbbb',
'kddbbbbbbb',
'kdbbsebbbb',
'kbbbeebbbb',
'kddbbbbbww',
'.kbbbbwwwp',
'.kdwwwwkwk',
'..kwwwwwkw',
'...kkbwwww',
'...kbdbwww',
'..kbbdbwww',
'..kbdbbwww',
'..kbbbbkww',
'.kbbbbbkww',
'.kwwwwwkww',
'..kkkkkkkk',
]),
  adult: M([
'..kkk.......',
'.kbbbk......',
'kbppbbk.kkkk',
'kbppbbbkbbbd',
'.kbbbbbbbbdb',
'kbbbbbbbbbdb',
'kbbbwwbbbbbb',
'kdbbbbbbbbbb',
'kddbsebbbbbb',
'kdbbeebbbbbb',
'kbbbbbbbbbww',
'kddbbbbbwwwp',
'kdbbbwwwwkwk',
'.kbwwwwwwwkw',
'.kwwwwwwwwww',
'..kkwwwwwwww',
'...kkbbbwwww',
'..kbdbbbwwww',
'..kbbdbbwwww',
'.kbdbbbbwwww',
'.kbbbbbkwwww',
'.kbbdbbkwwww',
'.kwwwwwkwwww',
'..kkkkkkkkkk',
]),
};
export const TAIL = [
'....kk',
'...kbk',
'...kdk',
'..kbk.',
'.kbdk.',
'kbbk..',
'kdk...',
];

/* ---- 描画の部品（1単位 = 1ドット） ---- */
const C = {
  ...PAL,
  grass: '#6cc36a', grass2: '#58a957', grass3: '#8ad67f', dirt: '#b98a56', snow: '#eef4ff', snow2: '#c9d6ee',
  hill: '#8fcf95', hill2: '#7bbd88', white: '#f6f4ee', white2: '#d6d2c6',
  wood: '#b8793f', wood2: '#9a6232', wood3: '#6b3f1d', box: '#c8955a', box2: '#a8743f', box3: '#5a3b1e', tape: '#e8d2a0',
  roof: '#d24c4c', roof2: '#a83636', cream: '#f2e6c9', cream2: '#d9c9a6', glass: '#9fd8ff', lit: '#ffe58a',
  teal: '#5fc3b8', teal2: '#3f9e94', canvas: '#f4ead2', log: '#9a5b2e', log2: '#7a4320', green: '#2f6b4a', green2: '#245338',
  stone: '#b9c3d6', stone2: '#8e9ab3', water: '#5aaee8', water2: '#9fd8ff', navy: '#2c3d7a', navy2: '#1e2b5a', manor: '#e9eefc', manor2: '#c6cfe8',
  fish: '#9fb7d6', fish2: '#6f88ad', meat: '#b5652f', meat2: '#8a4520', cake: '#ffb3cf', cloth: '#fbfbff', cloth2: '#d8def0',
  pole: '#3b3f55', cape: '#7d4bd1', cape2: '#5a30a6', phone: '#2a2f45', mush: '#e2474f', orange: '#ff9f3a', leaf: '#3f9e4f',
};

const SKIES = {
  morning: ['#ffd6a6', '#ffe6c2', '#d4ecff'],
  day: ['#86ccff', '#a5dbff', '#c6eaff'],
  evening: ['#ff9b7c', '#ffb98d', '#ffd7a6'],
  night: ['#121836', '#19214a', '#222c60'],
};
export function timeOfDay(hour) {
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 16) return 'day';
  if (hour >= 16 && hour < 19) return 'evening';
  return 'night';
}
export function seasonOf(month) {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

const GLOW = new Set(['lit', '#fff7c2', '#fff2b0', '#121836']);

class Canvas {
  constructor() { this.out = []; this.layer = this.out; this.glow = []; }
  r(x, y, w, h, c, cls) {
    if (w > 0 && h > 0) {
      const it = { x, y, w, h, c: C[c] || c, cls };
      this.layer.push(it);
      if (GLOW.has(c)) this.glow.push(it);  // 夜も暗くしない（窓・ランプ・月・星）
    }
    return this;
  }
  px(x, y, c) { return this.r(x, y, 1, 1, c); }
  /* 点の並び（文字の配列）を、横に同じ色が続くところはまとめて描く */
  grid(g, x, y, map = ch => ch) {
    g.forEach((row, j) => {
      let i = 0;
      while (i < row.length) {
        const ch = map(row[i], i, j);
        let n = 1;
        while (i + n < row.length && map(row[i + n], i + n, j) === ch) n++;
        if (ch && ch !== '.') this.r(x + i, y + j, n, 1, C[ch] || ch);
        i += n;
      }
    });
    return this;
  }
  /* 段々の三角（屋根・テント） */
  tri(cx, top, half, h, c, edge) {
    for (let j = 0; j < h; j++) {
      const hw = Math.round(((j + 1) * half) / h);
      this.r(cx - hw, top + j, hw * 2, 1, c);
      if (edge) { this.px(cx - hw, top + j, edge); this.px(cx + hw - 1, top + j, edge); }
    }
    return this;
  }
  /* 段々の楕円 */
  oval(cx, cy, rx, ry, c) {
    for (let j = -ry; j <= ry; j++) {
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / ((ry + 0.5) * (ry + 0.5)))));
      this.r(cx - hw, cy + j, hw * 2, 1, c);
    }
    return this;
  }
  group(cls, fn) {
    const g = { group: cls, items: [] };
    this.layer.push(g);
    const prev = this.layer;
    this.layer = g.items;
    fn();
    this.layer = prev;
    return this;
  }
}

export const SCENE_W = 128, SCENE_H = 64;
const GROUND = 50;

function drawSky(cv, tod, st) {
  const sky = SKIES[tod];
  cv.r(0, 0, SCENE_W, 18, sky[0]).r(0, 18, SCENE_W, 14, sky[1]).r(0, 32, SCENE_W, GROUND - 32, sky[2]);
  // 境目をドットでぼかす
  for (let x = 0; x < SCENE_W; x += 2) { cv.px(x + ((x / 2) % 2), 17, sky[1]); cv.px(x + ((x / 2) % 2), 31, sky[2]); }
  if (tod === 'night') {
    cv.group('gc-twinkle', () => {
      for (const [x, y] of [[8, 4], [22, 11], [37, 3], [55, 8], [70, 2], [86, 12], [99, 5], [118, 9], [126, 2], [46, 15], [12, 20]]) cv.px(x, y, '#fff7c2');
    });
    cv.oval(104, 8, 4, 4, '#fff2b0').oval(106, 7, 3, 3, sky[0]);
  } else if (tod === 'day' || tod === 'morning') {
    cv.r(14, 8, 10, 2, '#ffffff').r(12, 10, 16, 2, '#ffffff').r(86, 12, 8, 2, '#ffffff').r(83, 14, 14, 2, '#ffffff');
  } else {
    cv.oval(100, 26, 5, 4, '#ffd36b');
  }
  if (st.garden.includes('rainbow')) {
    const bands = ['#ff6b6b', '#ffb05a', '#ffe36b', '#7fd67a', '#6bb8ff', '#9a7cff'];
    bands.forEach((c, i) => {
      const R = 46 - i;
      for (let x = -R; x <= R; x++) {
        const y = Math.round(GROUND + 6 - Math.sqrt(R * R - x * x) * 0.75);
        cv.r(64 + x, y, 1, 1, c);
      }
    });
  }
  // 遠くの丘
  for (let x = 0; x < SCENE_W; x++) {
    const h1 = Math.round(5 + 3 * Math.sin(x / 11) + 2 * Math.sin(x / 5.3));
    cv.r(x, GROUND - h1, 1, h1, x % 23 < 11 ? 'hill' : 'hill2');
  }
}

function drawGround(cv, season) {
  cv.r(0, GROUND, SCENE_W, SCENE_H - GROUND, 'grass');
  for (let x = 0; x < SCENE_W; x += 3) cv.px(x, GROUND + 3 + ((x * 7) % 9), 'grass2').px(x + 1, GROUND + 1 + ((x * 5) % 11), 'grass3');
  if (season === 'winter') {
    cv.r(0, GROUND, SCENE_W, 2, 'snow');
    for (let x = 0; x < SCENE_W; x += 5) cv.px(x + 2, GROUND + 2, 'snow2').r(x * 3 % 128, GROUND + 6 + (x % 7), 3, 1, 'snow');
  }
}

function drawFence(cv) {
  cv.r(0, GROUND - 5, SCENE_W, 1, 'white').r(0, GROUND - 2, SCENE_W, 1, 'white2');
  for (let x = 2; x < SCENE_W; x += 7) cv.r(x, GROUND - 7, 2, 8, 'white').px(x, GROUND - 8, 'white').px(x + 1, GROUND, 'white2');
}

function drawTree(cv, season, swing) {
  cv.r(113, 32, 5, 22, 'wood2').r(114, 32, 2, 22, 'wood').r(110, 50, 11, 2, 'wood2');
  const leaf = { spring: ['#ffb3cf', '#ff8fb8'], summer: ['#3f9e4f', '#5fbf6a'], autumn: ['#e88a2e', '#f2b34a'], winter: ['#e8f0ff', '#bccbe6'] }[season];
  cv.oval(115, 24, 12, 9, leaf[0]);
  for (const [x, y] of [[108, 20], [118, 18], [112, 27], [121, 25], [105, 25], [116, 30]]) cv.r(x, y, 3, 2, leaf[1]);
  if (season === 'autumn') cv.px(104, 46, '#e88a2e').px(122, 52, '#f2b34a');
  if (swing) {
    cv.r(103, 33, 9, 1, 'wood2');
    cv.group('gc-swing', () => { cv.r(104, 34, 1, 13, 'pole').r(110, 34, 1, 13, 'pole').r(102, 47, 11, 2, 'wood').r(102, 49, 11, 1, 'wood3'); });
  }
}

function drawHut(cv, kind, season, night, lit) {
  const winter = season === 'winter';
  if (kind === 'box') {
    cv.r(10, 42, 24, 14, 'box').r(10, 54, 24, 2, 'box2').r(11, 42, 22, 2, 'box3').r(21, 44, 2, 10, 'tape');
    cv.r(6, 39, 5, 3, 'box2').r(8, 37, 3, 2, 'box2').r(33, 39, 5, 3, 'box').r(33, 37, 3, 2, 'box');
    cv.r(12, 41, 8, 2, '#ff9fb8');  // 毛布
  } else if (kind === 'tent') {
    for (let j = 0; j < 22; j++) {
      const hw = Math.round(((j + 1) * 17) / 22);
      for (let x = -hw; x < hw; x++) cv.px(22 + x, 34 + j, Math.floor((x + 40) / 4) % 2 ? 'teal' : 'canvas');
    }
    cv.tri(22, 44, 5, 12, 'teal2').r(21, 31, 2, 4, 'pole').r(23, 31, 4, 2, 'roof');
    if (winter) cv.r(19, 34, 6, 2, 'snow');
  } else if (kind === 'hut') {
    cv.r(8, 42, 28, 14, 'wood');
    for (let y = 44; y < 56; y += 3) cv.r(8, y, 28, 1, 'wood2');
    cv.tri(22, 29, 19, 14, 'roof', 'roof2').r(17, 47, 8, 9, 'wood3').px(23, 51, 'y');
    cv.r(28, 46, 5, 4, lit ? 'lit' : 'glass').r(28, 48, 5, 1, 'wood3');
    if (winter) cv.tri(22, 29, 8, 4, 'snow');
  } else if (kind === 'house') {
    cv.r(36 - 7, 28, 4, 10, 'roof2');
    cv.r(6, 40, 32, 16, 'cream').r(6, 54, 32, 2, 'cream2');
    cv.tri(22, 25, 21, 16, 'roof', 'roof2').r(18, 45, 8, 11, 'b').px(24, 50, 'y');
    for (const x of [9, 29]) cv.r(x, 44, 6, 5, lit ? 'lit' : 'glass').r(x + 2, 44, 1, 5, 'cream2').r(x - 1, 49, 8, 2, 'leaf').px(x + 1, 49, 'r').px(x + 4, 49, 'y');
    if (winter) cv.tri(22, 25, 9, 5, 'snow');
  } else if (kind === 'cabin') {
    cv.r(34, 22, 5, 12, 'stone2').r(34, 22, 5, 1, 'stone');
    cv.group('gc-smoke', () => { cv.r(35, 18, 3, 2, '#e6e9f2').r(37, 14, 3, 2, '#e6e9f2').r(36, 10, 2, 2, '#e6e9f2'); });
    cv.r(4, 38, 38, 18, 'log');
    for (let y = 39; y < 56; y += 3) cv.r(4, y, 38, 1, 'log2');
    for (const x of [3, 41]) for (let y = 39; y < 56; y += 3) cv.r(x, y, 2, 2, 'wood');
    cv.tri(23, 22, 23, 17, 'green', 'green2').r(19, 44, 9, 12, 'wood3').px(26, 50, 'y');
    for (const x of [8, 32]) cv.r(x, 43, 6, 6, lit ? 'lit' : 'glass').r(x, 45, 6, 1, 'log2').r(x + 2, 43, 1, 6, 'log2');
    cv.r(22, 14, 1, 9, 'pole').r(23, 14, 6, 4, 'y').px(25, 15, 'k').px(26, 15, 'k').px(25, 16, 'k');
    if (winter) cv.tri(23, 22, 10, 6, 'snow');
  } else if (kind === 'manor') {
    cv.r(3, 30, 42, 26, 'manor').r(3, 42, 42, 1, 'manor2').r(3, 54, 42, 2, 'manor2');
    cv.tri(24, 16, 24, 15, 'navy', 'navy2').r(0, 30, 48, 1, 'y');
    cv.r(21, 20, 6, 6, lit ? 'lit' : 'glass').r(23, 20, 1, 6, 'navy');
    for (const x of [6, 14, 30, 38]) { cv.r(x, 33, 5, 6, lit ? 'lit' : 'glass').r(x, 39, 5, 1, 'y'); cv.r(x, 45, 5, 6, lit ? 'lit' : 'glass'); }
    cv.r(20, 44, 8, 12, 'y').r(21, 45, 6, 11, 'Y').px(26, 50, 'k');
    if (winter) cv.tri(24, 16, 11, 6, 'snow');
    // 鍵盤の柵
    for (let x = 0; x < 48; x += 3) cv.r(x, 53, 3, 5, 'white').r(x, 58, 3, 1, 'white2').px(x + 2, 53, 'white2');
    for (let x = 2; x < 48; x += 3) if ([0, 1, 3, 4, 5].includes(Math.floor(x / 3) % 7)) cv.r(x, 53, 2, 3, 'k');
  }
}

function drawFood(cv, kind) {
  const plate = (x, y, w) => cv.r(x, y, w, 2, 'w').r(x + 1, y + 2, w - 2, 1, 'W');
  const fish = (x, y) => cv.r(x, y, 5, 2, 'fish').px(x + 5, y - 1, 'fish2').px(x + 5, y + 2, 'fish2').r(x + 5, y, 1, 2, 'fish2').px(x + 1, y, 'k');
  const meat = (x, y) => cv.r(x, y, 5, 3, 'meat').r(x + 1, y + 1, 3, 1, 'meat2').r(x + 5, y + 1, 2, 1, 'w').px(x + 7, y, 'w').px(x + 7, y + 2, 'w');
  if (kind === 'milk') { plate(88, 58, 10); cv.r(90, 57, 6, 1, '#fffbe8'); }
  else if (kind === 'fish') { plate(86, 58, 12); fish(89, 56); }
  else if (kind === 'bowl') {
    cv.r(85, 55, 14, 5, 'r').r(86, 60, 12, 1, 'R').r(85, 55, 14, 1, 'R'); meat(87, 52); fish(93, 53);
    cv.r(101, 57, 7, 3, 'b').r(102, 56, 5, 1, 'water2');
  } else if (kind === 'stand' || kind === 'gold') {
    const g = kind === 'gold';
    cv.r(82, 52, 26, 3, g ? 'Y' : 'wood').r(82, 55, 26, 1, g ? 'y' : 'wood2').r(84, 56, 2, 5, 'wood2').r(104, 56, 2, 5, 'wood2');
    cv.r(84, 48, 10, 4, g ? 'y' : 'r').r(85, 52, 8, 0, 'R'); meat(85, 45); fish(89, 46);
    cv.r(97, 49, 8, 3, g ? 'y' : 'b').r(98, 48, 6, 1, 'water2');
    if (g) cv.group('gc-twinkle', () => { cv.px(86, 47, '#ffffff').px(103, 47, '#ffffff').px(96, 52, '#ffffff'); cv.px(90, 49, '#6bd1ff').px(100, 50, '#ff6bb0'); });
  } else if (kind === 'feast') {
    cv.r(78, 50, 32, 3, 'cloth').r(78, 53, 32, 2, 'cloth2').r(80, 55, 2, 6, 'wood2').r(106, 55, 2, 6, 'wood2');
    for (let x = 78; x < 110; x += 4) cv.px(x, 54, 'r');
    meat(80, 47); fish(89, 48); cv.r(97, 45, 6, 5, 'cake').r(97, 45, 6, 1, 'w').px(99, 44, 'r').px(100, 43, 'y');
    cv.r(104, 47, 4, 3, 'orange').px(105, 46, 'leaf');
  }
}

function drawGarden(cv, st, season, tod) {
  const g = st.garden;
  if (g.includes('fountain')) {
    cv.r(88, 44, 16, 5, 'stone').r(88, 48, 16, 1, 'stone2').r(94, 36, 4, 8, 'stone').r(91, 35, 10, 2, 'stone2');
    cv.r(89, 44, 14, 1, 'water');
    cv.group('gc-drop', () => { cv.px(93, 32, 'water2').px(98, 32, 'water2').px(91, 38, 'water2').px(100, 38, 'water2').px(96, 30, 'water2'); });
  }
  if (g.includes('pond')) {
    cv.oval(36, 59, 11, 3, 'water').r(30, 58, 8, 1, 'water2');
    cv.group('gc-swim', () => { cv.r(34, 60, 3, 1, 'orange').px(37, 60, '#ffcf8a'); });
  }
  if (g.includes('lamps')) {
    for (const x of [48, 79]) cv.r(x, 36, 1, 16, 'pole').r(x - 1, 51, 3, 1, 'pole').r(x - 1, 33, 3, 3, tod === 'night' ? 'lit' : '#f3eecb').r(x - 1, 32, 3, 1, 'pole');
  }
  if (g.includes('flowers')) {
    const fl = [[3, 58, 'r'], [44, 61, 'y'], [52, 62, 'p'], [76, 61, 'y'], [100, 62, 'r'], [123, 60, 'p']];
    if (g.includes('mushroom')) fl.push([14, 61, 'y'], [62, 63, '#b98cff'], [118, 63, 'r'], [72, 63, 'p']);
    for (const [x, y, c] of fl) {
      if (season === 'winter') { cv.px(x + 1, y + 1, 'leaf').px(x + 1, y, 'snow'); continue; }
      cv.px(x + 1, y + 1, 'leaf').px(x + 1, y + 2, 'leaf').px(x, y, c).px(x + 2, y, c).px(x + 1, y - 1, c).px(x + 1, y, 'y');
    }
  }
  if (g.includes('mushroom')) {
    cv.r(106, 57, 5, 2, 'mush').px(107, 57, 'w').r(107, 59, 3, 2, 'w');
    cv.r(122, 55, 3, 1, 'mush').r(123, 56, 1, 2, 'w');
    for (const x of [58, 66, 88]) cv.px(x, 59, 'grass2').px(x + 1, 58, 'grass2').px(x + 2, 59, 'grass2');
  }
}

/* 誕生日（6月29日）：青い風船 / 記念日（8月18日）：7色の旗 */
function drawBalloons(cv) {
  cv.group('gc-swim', () => {
    for (const [x, y, c] of [[44, 18, '#3f86e8'], [50, 14, '#8cc0ff'], [80, 16, '#3f86e8'], [86, 20, '#c9e2ff']]) {
      cv.oval(x, y, 2, 3, c).px(x - 1, y - 2, '#ffffff').r(x, y + 4, 1, 10, '#1a2238');
    }
  });
}
function drawPennants(cv) {
  const cols = ['#ff6b6b', '#ffb05a', '#ffe36b', '#7fd67a', '#3f86e8', '#9a7cff', '#ff8fb8'];
  cv.r(30, 10, 68, 1, '#1a2238');
  cols.forEach((c, i) => { const x = 33 + i * 9; cv.r(x, 11, 5, 2, c).r(x + 1, 13, 3, 1, c).px(x + 2, 14, c); });
}

/* 虎本体（＋しっぽ・小物） */
const STAGE = {
  baby: { neck: 11, eye: 6 },
  young: { neck: 14, eye: 8 },
  adult: { neck: 16, eye: 8 },
};
function drawTiger(cv, st) {
  const sp = SPRITES[st.tiger];
  const w = sp[0].length, h = sp.length;
  const x0 = 64 - w / 2, y0 = 61 - h;
  const a = STAGE[st.tiger];
  const acc = st.acc;
  const stripe = st.legend ? 'y' : 'd';
  const map = ch => (ch === 'd' ? stripe : ch);
  if (acc.includes('cape')) cv.r(x0 - 2, y0 + a.neck, w + 4, h - a.neck - 1, 'cape').r(x0 - 2, y0 + h - 2, w + 4, 1, 'cape2');
  const tailX = x0 + w - 3, tailY = y0 + h - 9;
  const tail = TAIL.map(r => r.replace(/d/g, stripe));
  cv.group('gc-tail-a', () => cv.grid(tail, tailX, tailY));
  cv.group('gc-tail-b', () => cv.grid(tail, tailX + 1, tailY - 1));
  // 目を閉じた絵
  const closed = sp.map((row, j) => [...row].map(ch => {
    if (ch !== 'e' && ch !== 's') return ch;
    const below = sp[j + 1] && /[es]/.test(sp[j + 1]) ;
    return below ? 'b' : 'k';
  }).join(''));
  cv.group('gc-eyes-open', () => cv.grid(sp, x0, y0, map));
  cv.group('gc-eyes-closed', () => cv.grid(closed, x0, y0, map));
  const cx = 64;
  if (acc.includes('scarf')) {
    cv.r(x0 + 3, y0 + a.neck, w - 6, 2, 'r');
    for (let x = x0 + 4; x < x0 + w - 3; x += 3) cv.px(x, y0 + a.neck + 1, 'R');
    cv.r(cx + 3, y0 + a.neck + 2, 3, 4, 'r').r(cx + 3, y0 + a.neck + 4, 3, 1, 'R');
  } else if (acc.includes('bell')) {
    cv.r(x0 + 4, y0 + a.neck, w - 8, 1, 'r');
  }
  if (acc.includes('bell')) cv.r(cx - 1, y0 + a.neck + 1, 2, 1, 'y').r(cx - 1, y0 + a.neck + 2, 2, 1, 'Y');
  if (acc.includes('phones')) {
    cv.r(x0 + 3, y0 - 2, w - 6, 1, 'phone').px(x0 + 2, y0 - 1, 'phone').px(x0 + w - 3, y0 - 1, 'phone');
    for (const x of [x0 - 1, x0 + w - 2]) cv.r(x, y0 + a.eye - 2, 3, 5, 'phone').px(x + 1, y0 + a.eye, 'y');
  }
  if (acc.includes('crown')) {
    const ct = y0 - (acc.includes('phones') ? 7 : 5);
    cv.r(cx - 4, ct + 2, 8, 3, 'y').r(cx - 4, ct + 4, 8, 1, 'Y').px(cx - 4, ct + 1, 'y').px(cx - 1, ct, 'y').px(cx, ct, 'y').px(cx + 3, ct + 1, 'y').px(cx - 1, ct + 2, 'r').px(cx, ct + 2, 'r');
  }
  if (acc.includes('aura')) {
    cv.group('gc-sparkle', () => {
      for (const [dx, dy] of [[-6, 4], [w + 4, 6], [-4, h - 6], [w + 3, h - 4], [w / 2 + 9, -3]]) {
        const x = x0 + dx, y = y0 + dy;
        cv.px(x, y, '#fff7c2').px(x - 1, y, 'y').px(x + 1, y, 'y').px(x, y - 1, 'y').px(x, y + 1, 'y');
      }
    });
  }
}

/* 場面ぜんたい：絵の部品の一覧を返す（テストでも使う） */
export function sceneItems(level, opts = {}) {
  const { hour = 12, month = 6 } = opts;
  const st = stateAt(level);
  const tod = timeOfDay(hour), season = seasonOf(month);
  const cv = new Canvas();
  drawSky(cv, tod, st);
  drawFence(cv);
  drawGround(cv, season);
  if (st.garden.includes('tree')) drawTree(cv, season, st.garden.includes('swing'));
  drawHut(cv, st.hut, season, tod === 'night', tod === 'night' || tod === 'evening');
  drawGarden(cv, st, season, tod);
  drawFood(cv, st.food);
  if (tod === 'night') {
    const glow = cv.glow;
    cv.r(0, 0, SCENE_W, SCENE_H, '#0b1030', 'gc-dim');
    for (const it of glow) cv.out.push({ ...it });
  }
  if (st.garden.includes('butterfly') && tod !== 'night') {
    cv.group('gc-fly', () => { cv.px(40, 40, '#ffd36b').px(42, 40, '#ffd36b').px(41, 41, 'k'); cv.px(90, 36, '#9fd8ff').px(92, 36, '#9fd8ff').px(91, 37, 'k'); });
  }
  const ev = opts.date ? eventOf(opts.date) : null;
  if (ev === 'ev_gachan_birthday') drawBalloons(cv);
  if (ev === 'ev_debut') drawPennants(cv);
  cv.group('gc-tiger', () => drawTiger(cv, st));
  if (season === 'winter') cv.group('gc-snow', () => { for (let i = 0; i < 14; i++) cv.px((i * 37 + 5) % 128, (i * 23 + 3) % 48, '#ffffff'); });
  return { items: cv.out, state: st, tod, season };
}

function toSvgParts(items) {
  return items.map(it => it.group
    ? `<g class="${it.group}">${toSvgParts(it.items)}</g>`
    : `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="${it.c}"${it.cls ? ` class="${it.cls}"` : ''}/>`).join('');
}
export function sceneSvg(level, opts = {}) {
  const { items } = sceneItems(level, opts);
  return `<svg class="gc-scene" viewBox="0 0 ${SCENE_W} ${SCENE_H}" shape-rendering="crispEdges" role="img" aria-label="がちゃんの庭（レベル${level}）">${toSvgParts(items)}</svg>`;
}

/* 虎だけの小さな絵（結果画面・練習中のひとこと用） */
export function tigerSvg(level, cls = 'gc-mini') {
  const st = stateAt(level);
  const cv = new Canvas();
  cv.group('gc-tiger', () => drawTiger(cv, st));
  const sp = SPRITES[st.tiger];
  const w = sp[0].length, h = sp.length;
  const top = 61 - h - 8;
  return `<svg class="${cls}" viewBox="${64 - w / 2 - 4} ${top} ${w + 10} ${h + 9}" shape-rendering="crispEdges" aria-hidden="true">${toSvgParts(cv.out)}</svg>`;
}

/* ===================== しゃべる ===================== */

/* 庭にまだないものの話をしない（あるものの話をする）ための決まり。上から順に、最初に当てはまったものだけを見る */
const HOUSE_LIKE = ['hut', 'house', 'cabin', 'manor'];
const RULES = [
  [/池があったら/, s => !s.garden.includes('pond')],
  [/池/, s => s.garden.includes('pond')],
  [/木があったらいいな/, s => !s.garden.includes('tree')],
  [/庭の木|木にしるし/, s => s.garden.includes('tree')],
  [/明かりがつく庭、あこがれる/, s => !s.garden.includes('lamps')],
  [/庭のランプ/, s => s.garden.includes('lamps')],
  [/噴水/, s => !s.garden.includes('fountain')],
  [/柵/, s => s.garden.includes('fence')],
  [/庭のちょうちょ/, s => s.garden.includes('butterfly')],
  [/小屋の(窓|屋根|明かり|ランプ|床)/, s => HOUSE_LIKE.includes(s.hut)],
  [/マフラーとヘッドホン/, s => s.acc.includes('phones')],
  [/マフラーの色も迷った|青いマフラー…/, s => s.acc.includes('scarf')],
];
export function allowed(line, st) {
  for (const [re, f] of RULES) if (re.test(line)) return f(st);
  return true;
}

export function fill(text, vars = {}) {
  return text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m));
}

/* その日の行事 */
export function eventOf(date, firstDay) {
  const m = date.getMonth() + 1, d = date.getDate();
  if (m === 6 && d === 29) return 'ev_gachan_birthday';
  if (m === 8 && d === 18) return 'ev_debut';
  if (m === 1 && d <= 7) return 'ev_newyear';
  if (m === 2 && d === 3) return 'ev_setsubun';
  if (m === 2 && d === 14) return 'ev_valentine';
  if (m === 3 && d === 3) return 'ev_hina';
  if (m === 5 && d >= 3 && d <= 5) return 'ev_golden';
  if (m === 7 && d === 7) return 'ev_tanabata';
  if (m === 8 && d >= 13 && d <= 16) return 'ev_obon';
  if (m === 9 && d >= 15 && d <= 30) return 'ev_tsukimi';
  if (m === 10 && d >= 25) return 'ev_halloween';
  if (m === 12 && d >= 23 && d <= 25) return 'ev_christmas';
  if (m === 12 && d === 31) return 'ev_omisoka';
  if (firstDay) {
    const [y0, m0, d0] = firstDay.split('-').map(Number);
    if (m0 === m && d0 === d && y0 < date.getFullYear()) return 'ev_birthday_app';
  }
  return null;
}
export function timeCategory(hour) {
  if (hour < 5) return 'latenight';
  if (hour < 10) return 'morning';
  if (hour < 16) return 'day';
  if (hour < 19) return 'evening';
  return 'night';
}
const DOW_CAT = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/* 重みつきで場面を選ぶ */
function weighted(list, rng) {
  const total = list.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [k, w] of list) { if ((r -= w) < 0) return k; }
  return list[list.length - 1][0];
}

/* ある場面の台詞を1つ選ぶ（最近言ったものは避ける） */
export function pickLine(lines, cat, st, { rng = Math.random, recent = [], vars = {} } = {}) {
  const all = (lines[cat] || []).filter(t => allowed(t, st));
  if (!all.length) return null;
  const fresh = all.filter(t => !recent.includes(t));
  const pool = fresh.length ? fresh : all;
  const text = pool[Math.floor(rng() * pool.length)];
  return { cat, raw: text, text: fill(text, vars) };
}

/* ホームでのひとこと
 * ctx: { level, seenLevel, now: Date, total, daysSince, streak: {days, doneToday}, today, goal, firstDay } */
export function homeLine(lines, ctx, opts = {}) {
  const rng = opts.rng || Math.random;
  const st = stateAt(ctx.level);
  const vars = { days: ctx.streak ? ctx.streak.days : 0, next: ctx.streak ? ctx.streak.days + 1 : 1, goal: ctx.goal, left: Math.max(0, ctx.goal - ctx.today), lv: ctx.level };
  const nu = nextUnlock(ctx.level);
  if (ctx.seenLevel && ctx.level > ctx.seenLevel) {
    const got = unlocksBetween(ctx.seenLevel, ctx.level);
    const v = { ...vars, unlock: got.length ? got[got.length - 1].name : (nu ? nu.name : '') };
    return { ...pickLine(lines, got.length ? 'levelup' : 'levelup_plain', st, { ...opts, vars: v }), levelUp: true };
  }
  if (!ctx.total) return pickLine(lines, 'first', st, { ...opts, vars });
  if (ctx.daysSince >= 3 && !ctx.today) return pickLine(lines, 'comeback', st, { ...opts, vars: { ...vars, days: ctx.daysSince } });
  const list = [];
  const ev = eventOf(ctx.now, ctx.firstDay);
  if (ev) list.push([ev, ev === 'ev_gachan_birthday' || ev === 'ev_debut' ? 70 : 30]);
  list.push([timeCategory(ctx.now.getHours()), 22]);
  list.push([seasonOf(ctx.now.getMonth() + 1), 9]);
  list.push([DOW_CAT[ctx.now.getDay()], 7]);
  if (ctx.today >= ctx.goal) list.push(['goal_done', 14]);
  else if (ctx.today > 0 && ctx.goal - ctx.today <= 10) list.push(['goal_near', 16]);
  if (ctx.streak && ctx.streak.days >= 2) list.push([ctx.streak.doneToday ? 'streak' : 'streak_wait', 12]);
  else if (ctx.streak && ctx.streak.doneToday) list.push(['streak_today', 6]);
  list.push(['idle', 16], ['motif', 9], ['tips', 10], ['cheer', 6], ['garden', 5]);
  const cat = weighted(list, rng);
  return pickLine(lines, cat, st, { ...opts, vars }) || pickLine(lines, 'idle', st, { ...opts, vars });
}

/* タップしたときのひとこと */
export function tapLine(lines, level, opts = {}) {
  const rng = opts.rng || Math.random;
  const ev = opts.now ? eventOf(opts.now) : null;
  const list = [['tap', 40], ['idle', 22], ['motif', 14], ['tips', 18], ['garden', 8], ['cheer', 7]];
  if (ev === 'ev_gachan_birthday' || ev === 'ev_debut') list.push([ev, 40]);
  const cat = weighted(list, rng);
  return pickLine(lines, cat, stateAt(level), opts);
}

/* 練習のあとのひとこと */
export function resultLine(lines, r, opts = {}) {
  const rng = opts.rng || Math.random;
  const st = stateAt(r.level);
  const vars = { rate: Math.round((r.rate || 0) * 100), sec: r.avgMs ? (r.avgMs / 1000).toFixed(1) : '-', n: r.correct, best: r.best, gap: r.best != null ? Math.max(1, r.best - r.correct) : '', lv: r.level };
  if (r.levelUp) {
    const got = unlocksBetween(r.fromLevel, r.level);
    const nu = nextUnlock(r.level);
    return pickLine(lines, got.length ? 'levelup' : 'levelup_plain', st, { ...opts, vars: { ...vars, unlock: got.length ? got[got.length - 1].name : (nu ? nu.name : '') } });
  }
  if (r.ta) {
    if (r.newRecord) return pickLine(lines, 'ta_new', st, { ...opts, vars });
    const near = r.best != null && r.best - r.correct <= 2 && r.best > r.correct;
    const list = ['1分で{n}問！おつかれさま。'];
    const pool = (lines.ta_done || []).filter(t => near || !/\{gap\}/.test(t));
    return pickLine({ ta_done: pool.length ? pool : list }, 'ta_done', st, { ...opts, vars });
  }
  if (!r.answered) return pickLine(lines, 'cheer', st, opts);
  if (r.rate >= 0.9 && r.avgMs && r.avgMs < 1500 && rng() < 0.35) return pickLine(lines, 'res_fast', st, { ...opts, vars });
  const cat = r.rate >= 1 ? 'res_perfect' : r.rate >= 0.85 ? 'res_great' : r.rate >= 0.6 ? 'res_good' : 'res_tough';
  return pickLine(lines, cat, st, { ...opts, vars });
}

/* 練習中：連続正解のきりのいいところで */
export const COMBO_STEPS = [5, 10, 15, 20, 30, 40, 50, 75, 100];
