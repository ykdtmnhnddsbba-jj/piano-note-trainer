/* がちゃん：青い虎の絵と、経験値・レベル・着せ替えと庭のごほうび
 * がちゃん本人は育たない（姿は1つ）。レベルが上がると、身につけるもの・おうち・ごはん・庭のものがふえる
 * 絵はこのファイルの点の並びと四角形から作る。なめらか版は gachan-vec.js、立体版（庭ごと Blender で写した画像）は garden3d.js。
 * 経験値は回答の記録から計算するので、回答と一緒に Google ドライブで同期される。 */

<<<<<<< HEAD
import { smoothFront, smoothSide, frontGeo, sideGeo, auraFront, auraSide } from './gachan-vec.js?v=202612231009';
import { img as img3, has3d, accLayers, tigerName, sky3d, garden3d, glow3d, rectOf } from './garden3d.js?v=202612231009';
import { ART } from './gachan-art-data.js?v=202612231009';
=======
import { smoothFront, smoothSide, frontGeo, sideGeo, auraFront, auraSide } from './gachan-vec.js?v=202612231009';
import { img as img3, has3d, accLayers, tigerName, sky3d, garden3d, glow3d, rectOf } from './garden3d.js?v=202612231009';
import { ART } from './gachan-art-data.js?v=202612231009';
>>>>>>> origin/main

/* ===================== 経験値とレベル ===================== */

export const MAX_LEVEL = 99;
/* レベル n から n+1 に上がるのに必要な経験値 */
export const needFor = n => 100 + 25 * (n - 1);

/* 経験値：正解 10、まちがい 2（がんばった分）、速い正解（1.5秒未満）+3、
 * 30問以上練習した日 +100、タイムアタックで自己ベスト更新（5問以上）+50 */
export function expOf(answers, { questDays = 0 } = {}) {
  let exp = 30 * questDays;   // おつかいができた日 +30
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
  { lv: 1, kind: 'hut', id: 'box', name: '段ボールのおうち' },
  { lv: 1, kind: 'food', id: 'milk', name: 'ミルクのお皿' },
  { lv: 2, kind: 'acc', id: 'bowtie', name: '青い蝶ネクタイ' },
  { lv: 3, kind: 'garden', id: 'flowers', name: '小さな花' },
  { lv: 4, kind: 'food', id: 'fish', name: 'お魚のお皿' },
  { lv: 5, kind: 'acc', id: 'bell', name: '鈴の首輪' },
  { lv: 6, kind: 'garden', id: 'fence', name: '白い柵' },
  { lv: 7, kind: 'acc', id: 'beret', name: '青いベレー帽' },
  { lv: 8, kind: 'hut', id: 'kennel', name: '小さな木のおうち' },
  { lv: 10, kind: 'garden', id: 'tree', name: '季節で色が変わる木' },
  { lv: 12, kind: 'food', id: 'bowl', name: '骨つき肉のボウル' },
  { lv: 13, kind: 'acc', id: 'bluescarf', name: '青いマフラー' },
  { lv: 14, kind: 'garden', id: 'mushroom', name: 'きのこと草むら' },
  { lv: 15, kind: 'acc', id: 'scarf', name: '赤いマフラー' },
  { lv: 16, kind: 'hut', id: 'hut', name: '窓のある木の小屋' },
  { lv: 18, kind: 'garden', id: 'pond', name: 'お魚のいる池' },
  { lv: 20, kind: 'acc', id: 'phones', name: 'ヘッドホン' },
  { lv: 22, kind: 'food', id: 'stand', name: '木の餌台' },
  { lv: 24, kind: 'acc', id: 'badge', name: '7色のバッジ' },
  { lv: 25, kind: 'acc', id: 'glasses', name: 'まるいめがね' },
  { lv: 26, kind: 'garden', id: 'swing', name: '木のブランコ' },
  { lv: 28, kind: 'hut', id: 'house', name: '赤い屋根の家' },
  { lv: 33, kind: 'garden', id: 'lamps', name: '夜に灯るランプ' },
  { lv: 35, kind: 'acc', id: 'cape', name: 'むらさきのマント' },
  { lv: 40, kind: 'food', id: 'feast', name: 'ごちそうのテーブル' },
  { lv: 42, kind: 'garden', id: 'butterfly', name: 'ちょうちょ' },
  { lv: 38, kind: 'hut', id: 'cabin', name: '煙突つきのログハウス' },
  { lv: 50, kind: 'acc', id: 'crown', name: '金の王冠' },
  { lv: 52, kind: 'hut', id: 'villa', name: 'バルコニーのある二階建て' },
  { lv: 55, kind: 'garden', id: 'fountain', name: '噴水' },
  { lv: 60, kind: 'food', id: 'gold', name: '金の器' },
  { lv: 65, kind: 'hut', id: 'manor', name: '鍵盤の柵のお屋敷' },
  { lv: 70, kind: 'acc', id: 'aura', name: 'きらきら' },
  { lv: 80, kind: 'garden', id: 'rainbow', name: '虹' },
  { lv: 99, kind: 'acc', id: 'goldfur', name: '金の縞もよう' },
].sort((a, b) => a.lv - b.lv);

/* がちゃんの姿は1つだけ。新しい絵が届いたら、ここの名前と img/g3d/ の画像を差しかえる
 * 画像の名前：{FORM}-front / -blink / -happy / -sad / -walk1 / -walk2（体）、{FORM}-front-{小物} / {FORM}-side-{小物}（重ねる小物）。
 * 小物を着た絵を丸ごと用意するときは {FORM}-front+{小物} のように名前をつければ、重ねる代わりにその絵を使う */
export const FORM = 'young';
export function stateAt(level) {
  const st = { tiger: FORM, hut: 'box', food: 'milk', acc: [], garden: [], huts: [], foods: [] };
  for (const u of UNLOCKS) {
    if (u.lv > level) continue;
    if (u.kind === 'hut') st.huts.push(u.id);
    if (u.kind === 'food') st.foods.push(u.id);
    if (u.kind === 'acc' || u.kind === 'garden') st[u.kind].push(u.id);
    else st[u.kind] = u.id;
  }
  return st;
}
/* ===================== 着せ替え・庭のカスタマイズ =====================
 * look（設定に保存。ドライブ同期にのる）：
 *   { equip: { head, ears, neck, chest, back, effect }（'' ははずす）, hut, food, hide: [庭のもの・飾りの id] }
 * look が無いときは、それぞれの場所でいちばん新しく手に入れたものを身につける */
export const SLOTS = [
  { id: 'head', name: 'あたま', items: ['beret', 'crown'] },
  { id: 'ears', name: 'みみ', items: ['phones'] },
  { id: 'neck', name: 'くび', items: ['bowtie', 'bell', 'bluescarf', 'scarf'] },
  { id: 'face', name: 'かお', items: ['glasses'] },
  { id: 'chest', name: 'むね', items: ['badge'] },
  { id: 'back', name: 'せなか', items: ['cape'] },
  { id: 'effect', name: 'まわり', items: ['aura'] },
  { id: 'fur', name: 'もよう', items: ['goldfur'] },
];
export const slotOf = id => (SLOTS.find(s => s.items.includes(id)) || {}).id || null;
export const nameOf = id => (UNLOCKS.find(u => u.id === id) || {}).name || id;
export function defaultEquip(owned) {
  const eq = {};
  for (const sl of SLOTS) {
    const have = UNLOCKS.filter(u => u.kind === 'acc' && sl.items.includes(u.id) && owned.includes(u.id)).sort((a, b) => b.lv - a.lv);
    eq[sl.id] = have.length ? have[0].id : '';
  }
  return eq;
}
export function ownedOf(level) {
  return UNLOCKS.filter(u => u.lv <= level);
}
/* レベルの状態（stateAt）に、着せ替えと庭の選び方を重ねる。手に入れていないものは使わない */
export function applyLook(st, look) {
  const out = { ...st, acc: [...st.acc], garden: [...st.garden], style: styleOf(look && look.style) };
  const eq = { ...defaultEquip(st.acc), ...((look && look.equip) || {}) };
  out.acc = Object.values(eq).filter(id => id && st.acc.includes(id));
  out.legend = out.acc.includes('goldfur');   // 金の縞もようは、体の色をかえる着せ替え
  if (look && look.hut && st.huts && st.huts.includes(look.hut)) out.hut = look.hut;
  if (look && look.food && st.foods && st.foods.includes(look.food)) out.food = look.food;
  const hide = new Set((look && look.hide) || []);
  out.garden = out.garden.filter(id => !hide.has(id));
  if (!out.garden.includes('tree')) out.garden = out.garden.filter(id => id !== 'swing');   // ブランコは木につるす
  out.hide = hide;
  return out;
}

export const nextUnlock = level => UNLOCKS.find(u => u.lv > level) || null;
export const unlocksBetween = (from, to) => UNLOCKS.filter(u => u.lv > from && u.lv <= to);

/* ===================== ドット絵 ===================== */

export const PAL = {
  k: '#1a2238', o: '#22417e', b: '#4a8fef', h: '#72aaf6', B: '#3570cf', l: '#9fcbff', d: '#1d4596', w: '#f7f9ff', W: '#d5def2',
  p: '#ff8fab', P: '#ffb8c8', n: '#ff6f93', T: '#9fdcff', e: '#141a33', s: '#ffffff', y: '#ffcf4a', Y: '#d89a1c', r: '#e2474f', R: '#a82a35',
};
/* 左半分を描いて左右対称に広げる。右目の光は左目と同じ向き（左上）にそろえる */
// 左右反転して全身にする。目のハイライト（s）は両目とも左上にそろえる
const M = half => half.map(r => r + [...r].reverse().join('').replace(/(e+)s/, 's$1'));
export const SPRITES = {
  baby: M([
'.kk.....',
'kbpk.kkk',
'kppbkbdb',
'kbbbbbbd',
'kdbbbbbb',
'kbbsebbb',
'kdbeebbb',
'kbbeebbb',
'kbPPbbww',
'.kbbbwwn',
'..kkwkwk',
'..kbkwww',
'.kbdbkww',
'.kwwbkww',
'..kkkkkk',
]),
  young: M([
'..kk......',
'.kbbk.....',
'kbppbk.kkk',
'kbppbbkbdb',
'kbbbbbbbbd',
'kdbbbbbbbb',
'kbdbbbbbbb',
'kbbseebbbb',
'kdbeeebbbb',
'kbbeeebbbb',
'kbPPbbbbww',
'kdbbbbwwwn',
'.kBbbwwkwk',
'..kkwwwwkw',
'..kbbkwwww',
'.kbdbbwwww',
'.kbbdbkwww',
'.kwwbbkwww',
'..kkkkkkkk',
]),
  adult: M([
'...kk.......',
'..kbbk......',
'.kbppbk.kkkk',
'.kbppbbkbbdb',
'.kbbbbbbbbdb',
'kbdbbbbbbbbb',
'kbbdbbbbbbbb',
'kdbbbbbbbbbb',
'kbbbseebbbbb',
'kdbbeeebbbbb',
'kbbbeeebbbbb',
'kbbbeeebbbww',
'kdPPbbbwwwwn',
'kBbbbwwwwkwk',
'.kBbwwwwwwkw',
'..kkwwwwwwww',
'..kbbkkwwwww',
'.kbdbbbwwwww',
'.kbbdbbwwwww',
'.kbbbbbkwwww',
'.kwwwbbkwwww',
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

/* 横向き（右向き）。歩くときは A と B を交互に。左へ歩くときは左右反転して描く */
export const SIDE = {
  baby: [
    [
      '...........kk...kk..',
      '..........kbbkkkbbk.',
      '...........kpdbbbp..',
      '.k........kbbdbbbbk.',
      'kdk......kbbbbbsebbk',
      'kbk......kbdbbbeebbk',
      '.kbkkkkkkbbbbbbeebbb',
      '..kbbbdbbdbbbbbbwwwn',
      '..kbbbdbbdbbbbPbwwwk',
      '..kbbbbbbbbbbbbbwwk.',
      '..kbbbwwwwwwbbbbbk..',
      '..kbbbwwwwwwBkkkk...',
      '..kbbwwkkbbwwk......',
      '..kwwkk.kwwkk.......',
      '...kk....kk.........',
    ],
    [
      '...........kk...kk..',
      '..........kbbkkkbbk.',
      '...........kpdbbbp..',
      '.k........kbbdbbbbk.',
      'kdk......kbbbbbsebbk',
      'kbk......kbdbbbeebbk',
      '.kbkkkkkkbbbbbbeebbb',
      '..kbbbdbbdbbbbbbwwwn',
      '..kbbbdbbdbbbbPbwwwk',
      '.kbbbbbbbbbbbbbbwwk.',
      '.kbbbbwwwwwwbbbbbk..',
      '.kbbBbwwwwwwBBkkk...',
      '.kwwBBkkkkwwBBk.....',
      '..kkwwk...kkwwk.....',
      '....kk......kk......',
    ],
  ],
  young: [
    [
      '..............kk....kk...',
      '.............kbbkkkkbbk..',
      '.............kbpdbdbpk...',
      '.k...........kbbdbbbpbk..',
      'kdk.........kbbbbbbbbbbk.',
      'kbbk.......kbbbbbbbsebbbk',
      '.kbkk......kbdbbbbbeebbbk',
      '..kbbkkkkkkkbdbbbbbeebbbk',
      '...kbbbdbbdbbbbbbbbbwwwnk',
      '...kbdbdbbdbbbbbbbPPwwwwk',
      '..kbbbbbbbbbbbbbbbbbwwkk.',
      '..kbbbbbbbbbbbbbbbbbbwk..',
      '...kbbbwwwwwwwbbbbbbbk...',
      '...kbbwwwwwwwwwkkkkkk....',
      '...kbbBBkkkbbBBk.........',
      '...kbbwwk.kbbwwk.........',
      '...kwwkk..kwwkk..........',
      '....kk.....kk............',
    ],
    [
      '..............kk....kk...',
      '.............kbbkkkkbbk..',
      '.............kbpdbdbpk...',
      '.k...........kbbdbbbpbk..',
      'kdk.........kbbbbbbbbbbk.',
      'kbbk.......kbbbbbbbsebbbk',
      '.kbkk......kbdbbbbbeebbbk',
      '..kbbkkkkkkkbdbbbbbeebbbk',
      '...kbbbdbbdbbbbbbbbbwwwnk',
      '...kbdbdbbdbbbbbbbPPwwwwk',
      '..kbbbbbbbbbbbbbbbbbwwkk.',
      '..kbbbbbbbbbbbbbbbbbbwk..',
      '..kbbbbwwwwwwwbbbbbbbk...',
      '..kbbbwwwwwwwwwBkkkkk....',
      '..kbbBBkkkkkbbBBk........',
      '..kwwBBk...kwwBBk........',
      '...kkwwk....kkwwk........',
      '.....kk.......kk.........',
    ],
  ],
  adult: [
    [
      '.................kk.....kk....',
      '................kbbkkkkkbbk...',
      '................kbpbbdbbbpk...',
      '.kk.............kbpdbdbbbpk...',
      'kdbk...........kbbbdbbbbbbbk..',
      'kbbk..........kbbbbbbbbbbbbbk.',
      '.kbbk.........kbdbbbbbbsebbbk.',
      '..kbbk.......kbbdbbbbbbeebbbbk',
      '...kbdkkkkkkkkbbdbbbbbbeebbbbk',
      '....kbbbbdbbdbbdbbbbbbbbwwwwnk',
      '....kbdbbdbbdbbdbbbbbbPPwwwwk.',
      '...kbbdbbdbbdbbbbbbbbbbwwwwkk.',
      '..kbbbbbbbbbbbbbbbbbbbbbwwkk..',
      '..kbbbbbbbbbbbbbbbbbbbbbwwk...',
      '...kbbbbbbbbbbbbbbbbbbbbkk....',
      '....kbbwwwwwwwwwwwbkkkkk......',
      '....kbbwwwwwwwwwwBBk..........',
      '....kbbkBBkkkkbbkBBk..........',
      '....kbbkBBk..kbbkBBk..........',
      '....kbbkwwk..kbbkwwk..........',
      '....kwwkkk...kwwkkk...........',
      '.....kk.......kk..............',
    ],
    [
      '.................kk.....kk....',
      '................kbbkkkkkbbk...',
      '................kbpbbdbbbpk...',
      '.kk.............kbpdbdbbbpk...',
      'kdbk...........kbbbdbbbbbbbk..',
      'kbbk..........kbbbbbbbbbbbbbk.',
      '.kbbk.........kbdbbbbbbsebbbk.',
      '..kbbk.......kbbdbbbbbbeebbbbk',
      '...kbdkkkkkkkkbbdbbbbbbeebbbbk',
      '....kbbbbdbbdbbdbbbbbbbbwwwwnk',
      '....kbdbbdbbdbbdbbbbbbPPwwwwk.',
      '...kbbdbbdbbdbbbbbbbbbbwwwwkk.',
      '..kbbbbbbbbbbbbbbbbbbbbbwwkk..',
      '..kbbbbbbbbbbbbbbbbbbbbbwwk...',
      '...kbbbbbbbbbbbbbbbbbbbbkk....',
      '...kbbbwwwwwwwwwwwbBkkkk......',
      '...kbbkwwwwwwwwwwkBBk.........',
      '...kbbkBBkkkkkkbbkBBk.........',
      '...kbbkBBk....kbbkBBk.........',
      '...kwwkBBk....kwwkBBk.........',
      '....kkkwwk.....kkkwwk.........',
      '.......kk.........kk..........',
    ],
  ],
};
/* 横向きの絵の頭・首・背中の位置（小物を描くため） */
export const SIDE_META = { baby: { head: [14, 6, 5, 4.8], neckX: 10, back: [4, 6] }, young: { head: [17.5, 7, 6, 5.6], neckX: 12, back: [4, 7] }, adult: { head: [21, 8, 7.2, 6.6], neckX: 15, back: [5, 8] } };

/* ---- 描画の部品（1単位 = 1ドット） ---- */
const C = {
  ...PAL,
  grass: '#6cc36a', grass2: '#56a957', grass3: '#8fd982', grass4: '#4a9a4c', snow: '#eef4ff', snow2: '#c9d6ee',
  hill: '#93d39a', hill2: '#7fc28c', hill3: '#a9e0ac', white: '#f6f4ee', white2: '#cfd3d6',
  wood: '#c98a4b', wood2: '#a86d36', wood3: '#6b3f1d', wood4: '#e0a868', woodl: '#4a2e1a',
  plank: '#b8793f', plank2: '#9a6232', plank3: '#d0935a',
  roof: '#d9584a', roof2: '#b84236', roofl: '#5a2420', teal: '#4fa59a', teal2: '#3b8077', teall: '#1f4a45',
  cream: '#f4eadb', cream2: '#dccbb0', creaml: '#8a7558', glass: '#a9dcff', glass2: '#e3f4ff', lit: '#ffe08a', lit2: '#ffc955',
  brick: '#b5523b', brick2: '#8e3b2a', log: '#9a5b2e', log2: '#b36d39', logl: '#4f2c13', green: '#3f8a5c', green2: '#2f6b4a', greenl: '#183a28',
  stone: '#c3cbdb', stone2: '#99a4bb', stonel: '#5d6680', water: '#4fa3e6', water2: '#9fd8ff', waterl: '#2d6aa8',
  navy: '#3a4f96', navy2: '#2c3d7a', navyl: '#141d40', manor: '#eef1fb', manor2: '#c9d1ea', manorl: '#5d6680',
  fish: '#9fb7d6', fish2: '#6f88ad', meat: '#b5652f', meat2: '#8a4520', cake: '#ffb3cf', cloth: '#fbfbff', cloth2: '#d8def0',
  pole: '#3b3f55', ac1: '#1f3a8a', ac2: '#0f1f55', ac3: '#9cc4ff', cape: '#7d4bd1', cape2: '#5a30a6', phone: '#2a2f45', mush: '#e2474f', orange: '#ff9f3a', leaf: '#3f9e4f', pot: '#c4673f', path: '#e2d3b3', path2: '#c2b08c',
};

/* 空の色：明け方・昼・夕方・夜 */
const SKIES = {
  morning: ['#ffc9a1', '#ffe2bf', '#d6ecff'],
  day: ['#7fc6ff', '#a2d8ff', '#c8eaff'],
  evening: ['#ff9476', '#ffb486', '#ffd6a2'],
  night: ['#111633', '#182046', '#20295a'],
};
export function timeOfDay(hour) {
  if (hour >= 5 && hour < 7) return 'morning';
  if (hour >= 7 && hour < 16) return 'day';
  if (hour >= 16 && hour < 19) return 'evening';
  return 'night';
}
export function seasonOf(month) {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}
/* 時刻ごとの暗さ（0 = 昼、0.6 くらい = 真夜中）と、朝夕の色み */
const DARK = [0.62, 0.62, 0.62, 0.6, 0.55, 0.38, 0.2, 0.06, 0, 0, 0, 0, 0, 0, 0, 0, 0.03, 0.1, 0.26, 0.42, 0.5, 0.55, 0.58, 0.6];
export const darknessAt = hour => DARK[((hour % 24) + 24) % 24];
const WARM = { 5: ['#ff9a6a', 0.1], 6: ['#ffb070', 0.1], 7: ['#ffc890', 0.06], 16: ['#ffb070', 0.08], 17: ['#ff8a3d', 0.16], 18: ['#ff7040', 0.12] };

const GLOW = new Set(['lit', 'lit2', '#fff7c2', '#fff2b0', '#111633']);

class Canvas {
  constructor() { this.out = []; this.layer = this.out; this.glow = []; this.lights = []; }
  r(x, y, w, h, c, cls, o) {
    if (w > 0 && h > 0) {
      const it = { x, y, w, h, c: C[c] || c };
      if (cls) it.cls = cls;
      if (o !== undefined) it.o = o;
      this.layer.push(it);
      if (GLOW.has(c)) this.glow.push(it);  // 夜も暗くしない（窓・ランプ・月・星）
    }
    return this;
  }
  px(x, y, c) { return this.r(x, y, 1, 1, c); }
  /* そのままの SVG（なめらか版・立体版のがちゃん） */
  raw(svg) { if (svg) this.layer.push({ raw: svg }); return this; }
  /* 点の並び（文字の配列）を、横に同じ色が続くところはまとめて描く */
  grid(g, x, y, map = ch => ch) {
    g.forEach((row, j) => {
      let i = 0;
      while (i < row.length) {
        const ch = map(row[i], i, j);
        let n = 1;
        while (i + n < row.length && map(row[i + n], i + n, j) === ch) n++;
        if (ch && ch !== '.') this.r(x + i, y + j, n, 1, ch);
        i += n;
      }
    });
    return this;
  }
  /* ふちどりつきの四角 */
  box(x, y, w, h, fill, line) { return this.r(x, y, w, h, line).r(x + 1, y + 1, w - 2, h - 2, fill); }
  /* 段々の楕円 */
  oval(cx, cy, rx, ry, c, o) {
    for (let j = -ry; j <= ry; j++) {
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / ((ry + 0.5) * (ry + 0.5)))));
      this.r(cx - hw, cy + j, hw * 2, 1, c, undefined, o);
    }
    return this;
  }
  /* 屋根：ふちどり＋かわらの段 */
  roof(cx, top, half, h, fill, shade, line) {
    for (let j = 0; j < h; j++) {
      const hw = Math.max(1, Math.round(((j + 1) * half) / h));
      this.r(cx - hw, top + j, hw * 2, 1, line);
      if (hw > 1 && j < h - 1) this.r(cx - hw + 1, top + j, hw * 2 - 2, 1, j % 3 === 2 ? shade : fill);
    }
    this.r(cx - half - 1, top + h - 1, half * 2 + 2, 1, line);
    return this;
  }
  /* 窓：枠・十字・光。暗い時間は明かりがつく */
  win(x, y, w, h, lit, frame = 'woodl') {
    this.box(x, y, w, h, lit ? 'lit' : 'glass', frame);
    if (!lit) this.px(x + 1, y + 1, 'glass2');
    this.r(x + Math.floor(w / 2), y + 1, 1, h - 2, frame).r(x + 1, y + Math.floor(h / 2), w - 2, 1, frame);
    if (lit) this.lights.push([x + w / 2, y + h / 2, 7]);
    return this;
  }
  /* 吊りランプ（暗い時間は光る） */
  lamp(x, y, on) {
    this.px(x + 1, y - 1, 'pole').box(x, y, 3, 4, on ? 'lit' : '#f3eecb', 'pole');
    if (on) this.lights.push([x + 1.5, y + 2, 9]);
    return this;
  }
  group(cls, fn, style) {
    const g = { group: cls, items: [] };
    if (style) g.style = style;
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

function cloud(cv, x, y, s = 1) {
  cv.r(x + 3, y, 5 * s, 1, '#ffffff').r(x + 1, y + 1, 9 * s, 1, '#ffffff').r(x, y + 2, 12 * s, 1, '#ffffff').r(x + 1, y + 3, 11 * s, 1, '#e4effc');
}

function drawSky(cv, tod, st) {
  const sky = SKIES[tod];
  cv.r(0, 0, SCENE_W, 16, sky[0]).r(0, 16, SCENE_W, 14, sky[1]).r(0, 30, SCENE_W, GROUND - 30, sky[2]);
  // 境目をドットでぼかす
  for (let x = 0; x < SCENE_W; x += 2) {
    cv.px(x + ((x / 2) % 2), 15, sky[1]).px(x + 1 - ((x / 2) % 2), 14, sky[1]);
    cv.px(x + ((x / 2) % 2), 29, sky[2]).px(x + 1 - ((x / 2) % 2), 28, sky[2]);
  }
  if (tod === 'night') {
    cv.group('gc-twinkle', () => {
      for (const [x, y] of [[8, 4], [22, 11], [37, 3], [55, 8], [70, 2], [86, 12], [99, 5], [118, 9], [126, 2], [46, 15], [12, 20], [62, 18], [30, 24]]) cv.px(x, y, '#fff7c2');
    });
    cv.oval(104, 8, 4, 4, '#fff2b0').oval(106, 7, 3, 3, sky[0]);
    cv.lights.push([104, 8, 8]);
  } else if (tod === 'evening') {
    cv.oval(100, 26, 5, 4, '#ffd36b').oval(100, 26, 3, 2, '#ffe9a8');
    cloud(cv, 14, 9);
  } else {
    cloud(cv, 12, 7); cloud(cv, 82, 12); cloud(cv, 52, 3);
  }
  if (st.garden.includes('rainbow') && tod !== 'night') {
    const bands = ['#ff6b6b', '#ffb05a', '#ffe36b', '#7fd67a', '#6bb8ff', '#9a7cff'];
    bands.forEach((c, i) => {
      const R = 46 - i;
      for (let x = -R; x <= R; x++) cv.r(64 + x, Math.round(GROUND + 6 - Math.sqrt(R * R - x * x) * 0.75), 1, 1, c);
    });
  }
  // 遠くの丘（2重）
  for (let x = 0; x < SCENE_W; x++) {
    const h2 = Math.round(9 + 3 * Math.sin(x / 13 + 1) + 2 * Math.sin(x / 6.1));
    cv.r(x, GROUND - h2, 1, h2, 'hill2');
    const h1 = Math.round(5 + 2 * Math.sin(x / 9) + 1.5 * Math.sin(x / 4.3));
    cv.r(x, GROUND - h1, 1, h1, 'hill').px(x, GROUND - h1, 'hill3');
  }
}

function drawFence(cv) {
  cv.r(0, GROUND - 6, SCENE_W, 1, 'white').r(0, GROUND - 5, SCENE_W, 1, 'white2');
  cv.r(0, GROUND - 2, SCENE_W, 1, 'white').r(0, GROUND - 1, SCENE_W, 1, 'white2');
  for (let x = 2; x < SCENE_W; x += 8) cv.r(x, GROUND - 8, 2, 9, 'white').r(x + 1, GROUND - 8, 1, 9, 'white2').px(x, GROUND - 9, 'white');
}

function drawGround(cv, season) {
  cv.r(0, GROUND, SCENE_W, SCENE_H - GROUND, 'grass').r(0, GROUND, SCENE_W, 1, 'grass4').r(0, GROUND + 1, SCENE_W, 1, 'grass2');
  // 草のふさ
  for (let i = 0; i < 26; i++) {
    const x = (i * 37 + 11) % 126, y = GROUND + 3 + ((i * 13) % 11);
    cv.px(x, y, 'grass2').px(x + 1, y - 1, 'grass3').px(x + 2, y, 'grass2');
  }
  for (let i = 0; i < 30; i++) cv.px((i * 53 + 7) % 128, GROUND + 2 + ((i * 7) % 12), i % 2 ? 'grass3' : 'grass2');
  if (season === 'winter') {
    cv.r(0, GROUND, SCENE_W, 2, 'snow').r(0, GROUND + 2, SCENE_W, 1, 'snow2');
    for (let i = 0; i < 9; i++) cv.r((i * 29 + 5) % 120, GROUND + 5 + ((i * 5) % 8), 4 + (i % 3), 1, 'snow');
  }
}

/* 家の前の小道 */
function drawPath(cv, x0) {
  [[0, 58], [3, 61], [-1, 63]].forEach(([dx, y]) => cv.oval(x0 + dx, y, 2, 1, 'path').px(x0 + dx - 1, y + 1, 'path2'));
}

function drawTree(cv, season, swing) {
  const leaf = { spring: ['#ffb3cf', '#ff8fb8', '#ffd3e2', '#d9779c'], summer: ['#4aa85a', '#3a8f4a', '#6cc46f', '#2b6b38'], autumn: ['#e88a2e', '#cf6f1f', '#f6b356', '#9e4f14'], winter: ['#e8f0ff', '#bccbe6', '#ffffff', '#8e9fbf'] }[season];
  cv.oval(115, 53, 8, 1, '#000000', 0.15);
  cv.r(112, 32, 6, 21, 'woodl').r(113, 32, 4, 21, 'wood2').r(114, 32, 2, 21, 'wood').r(110, 51, 10, 2, 'woodl').r(111, 51, 8, 1, 'wood2');
  cv.oval(115, 24, 13, 10, leaf[3]).oval(115, 24, 12, 9, leaf[0]);
  for (const [x, y] of [[108, 26], [118, 28], [112, 31], [122, 23], [104, 23]]) cv.r(x, y, 4, 2, leaf[1]);
  for (const [x, y] of [[108, 17], [113, 16], [110, 20], [117, 18]]) cv.r(x, y, 3, 1, leaf[2]);
  if (season === 'autumn') cv.px(104, 56, '#e88a2e').px(122, 58, '#f2b34a').px(99, 60, '#cf6f1f');
  if (season === 'spring') cv.px(102, 55, '#ffb3cf').px(121, 60, '#ff8fb8').px(97, 58, '#ffd3e2');
  if (swing) {
    cv.r(102, 33, 11, 1, 'wood2');
    cv.group('gc-swing', () => { cv.r(104, 34, 1, 13, 'pole').r(110, 34, 1, 13, 'pole').r(102, 47, 11, 2, 'wood').r(102, 49, 11, 1, 'wood3'); });
  }
}

function drawHut(cv, kind, season, dark) {
  const lit = dark >= 0.18;
  const winter = season === 'winter';
  if (kind === 'box') {
    // 段ボールのおうち：ふたが開いた箱に、切りぬいた入り口・手書きの表札・毛布・小さなランタン
    const cb = '#d3a26a', cb2 = '#b9874f', cb3 = '#e6bd88', cbl = '#6b4520';
    cv.oval(22, 57, 13, 1, '#000000', 0.15);
    // 開いたふた（左右に倒れている）
    for (let j = 0; j < 5; j++) { cv.r(7 + j, 40 + j, 6, 1, j ? cb2 : cbl).px(7 + j, 40 + j, cbl); cv.r(31 - j, 40 + j, 6, 1, j ? cb3 : cbl).px(36 - j, 40 + j, cbl); }
    cv.box(11, 44, 23, 13, cb, cbl).r(12, 45, 21, 1, cb3).r(12, 55, 21, 1, cb2);
    cv.r(12, 44, 21, 1, '#5a3a1c');
    cv.r(13, 43, 6, 1, '#ff9fb8').r(14, 42, 4, 1, '#ffb8c8');  // 毛布がのぞいている
    cv.r(29, 45, 2, 11, '#e9d9b0').r(29, 45, 2, 1, '#cbb98c');  // ガムテープ
    // 切りぬいた入り口（上が丸い）
    cv.r(16, 49, 8, 8, cbl).r(17, 48, 6, 1, cbl).r(17, 49, 6, 8, '#3a2414').r(18, 48, 4, 1, '#3a2414').r(17, 55, 6, 2, '#ff9fb8');
    // 手書きの表札
    cv.box(24, 47, 5, 4, '#fbf7ec', cbl).r(25, 48, 2, 1, '#3f86e8').px(27, 49, '#3f86e8');
    // こわれもの注意のマーク（グラス）
    cv.px(31, 51, '#c0392b').px(32, 51, '#c0392b').px(31, 52, '#c0392b').px(32, 52, '#c0392b').px(31, 53, '#c0392b').r(30, 54, 4, 1, '#c0392b');
    cv.lamp(36, 53, lit);
    drawPath(cv, 20);
  } else if (kind === 'kennel') {
    // 小さな木のおうち：赤い三角屋根、丸い入り口、表札、ランプ、植木鉢
    cv.oval(22, 57, 13, 1, '#000000', 0.15);
    cv.box(12, 44, 21, 13, 'wood', 'woodl');
    for (let x = 15; x < 32; x += 3) cv.r(x, 45, 1, 11, 'wood2');
    cv.r(13, 45, 19, 1, 'wood4');
    cv.roof(22, 34, 13, 12, 'roof', 'roof2', 'roofl');
    if (winter) cv.roof(22, 34, 6, 5, 'snow', 'snow2', 'snow2');
    // 入り口（上が丸い）
    cv.r(19, 50, 7, 7, 'woodl').r(20, 49, 5, 1, 'woodl').r(20, 50, 5, 7, '#3a2414').r(21, 49, 3, 1, '#3a2414').r(20, 55, 5, 2, '#ff9fb8');
    cv.box(19, 46, 7, 3, 'y', 'woodl').px(22, 47, 'woodl');
    cv.r(27, 47, 3, 1, 'pole');
    cv.lamp(28, 48, lit);
    cv.box(34, 53, 4, 4, 'pot', 'woodl').r(35, 51, 2, 2, 'leaf').px(35, 50, 'r').px(36, 50, 'r');
    drawPath(cv, 22);
  } else if (kind === 'hut') {
    // 窓のある木の小屋
    cv.oval(22, 57, 17, 1, '#000000', 0.15);
    cv.box(6, 42, 33, 15, 'plank', 'woodl');
    for (let y = 44; y < 56; y += 3) cv.r(7, y, 31, 1, 'plank2').r(7, y + 1, 31, 1, 'plank3');
    cv.roof(22, 27, 19, 16, 'teal', 'teal2', 'teall');
    if (winter) cv.roof(22, 27, 8, 6, 'snow', 'snow2', 'snow2');
    cv.box(12, 46, 8, 11, 'wood3', 'woodl').px(18, 51, 'y').r(13, 47, 6, 1, 'wood2');
    cv.win(26, 46, 8, 6, lit);
    cv.r(25, 52, 10, 1, 'woodl');
    cv.lamp(21, 46, lit);
    drawPath(cv, 16);
  } else if (kind === 'house') {
    // 赤い屋根の家
    cv.oval(22, 57, 19, 1, '#000000', 0.15);
    cv.box(31, 24, 5, 10, 'brick', 'woodl').r(32, 25, 3, 1, 'brick2');
    cv.box(5, 39, 35, 18, 'cream', 'creaml').r(6, 54, 33, 2, 'cream2');
    cv.roof(22, 22, 21, 18, 'roof', 'roof2', 'roofl');
    if (winter) cv.roof(22, 22, 9, 7, 'snow', 'snow2', 'snow2');
    for (const x of [8, 30]) {
      cv.win(x, 43, 7, 6, lit, 'creaml');
      cv.r(x - 2, 43, 2, 6, 'b').r(x + 7, 43, 2, 6, 'b');
      cv.box(x - 1, 49, 9, 2, 'wood', 'woodl').px(x + 1, 48, 'r').px(x + 4, 48, 'y').px(x + 6, 48, 'p');
    }
    cv.box(18, 44, 9, 13, 'b', 'creaml').r(19, 45, 7, 1, 'l').px(25, 50, 'y');
    cv.lamp(21, 40, lit);
    drawPath(cv, 22);
  } else if (kind === 'cabin') {
    // 煙突つきのログハウス
    cv.oval(23, 57, 21, 1, '#000000', 0.15);
    cv.box(33, 20, 6, 14, 'stone', 'stonel').r(34, 22, 4, 1, 'stone2').r(34, 26, 4, 1, 'stone2');
    cv.group('gc-smoke', () => { cv.r(35, 16, 3, 2, '#e6e9f2').r(37, 12, 3, 2, '#e6e9f2').r(36, 8, 2, 2, '#e6e9f2'); });
    cv.box(3, 37, 40, 20, 'log', 'logl');
    for (let y = 38; y < 55; y += 3) cv.r(4, y, 38, 1, 'log2').r(4, y + 2, 38, 1, 'logl');
    for (const x of [2, 42]) for (let y = 38; y < 55; y += 3) cv.box(x, y, 3, 3, 'wood4', 'logl');
    cv.roof(23, 19, 23, 19, 'green', 'green2', 'greenl');
    if (winter) cv.roof(23, 19, 10, 7, 'snow', 'snow2', 'snow2');
    cv.box(18, 43, 10, 14, 'wood3', 'logl').px(26, 50, 'y').r(19, 44, 8, 1, 'wood2');
    cv.win(7, 42, 8, 7, lit, 'logl');
    cv.win(31, 42, 8, 7, lit, 'logl');
    cv.r(1, 55, 44, 2, 'wood4').r(1, 57, 44, 1, 'woodl');
    cv.lamp(15, 41, lit);
    cv.lamp(29, 41, lit);
    cv.r(22, 11, 1, 9, 'pole').r(23, 11, 6, 4, 'y').px(25, 12, 'k').px(26, 12, 'k').px(25, 13, 'k');
  } else if (kind === 'villa') {
    // 二階建ての家
    cv.oval(23, 57, 22, 1, '#000000', 0.15);
    cv.box(2, 30, 42, 27, 'cream', 'creaml').r(3, 43, 40, 1, 'cream2');
    cv.roof(23, 14, 24, 17, 'navy', 'navy2', 'navyl');
    if (winter) cv.roof(23, 14, 11, 7, 'snow', 'snow2', 'snow2');
    for (const x of [6, 19, 32]) cv.win(x, 33, 8, 7, lit, 'creaml');
    cv.r(14, 41, 18, 1, 'white').r(14, 42, 18, 1, 'white2');
    for (let x = 14; x < 32; x += 3) cv.r(x, 39, 1, 3, 'white');
    for (const x of [6, 32]) cv.win(x, 46, 8, 7, lit, 'creaml');
    cv.box(18, 45, 10, 12, 'wood3', 'woodl').r(22, 46, 1, 11, 'woodl').px(21, 51, 'y').px(24, 51, 'y');
    cv.lamp(15, 46, lit);
    cv.lamp(29, 46, lit);
    for (const x of [2, 38]) cv.oval(x + 3, 56, 4, 2, 'leaf').px(x + 2, 55, '#6cc46f');
    drawPath(cv, 23);
  } else if (kind === 'manor') {
    // 鍵盤の柵のお屋敷
    cv.oval(24, 57, 24, 1, '#000000', 0.15);
    cv.box(2, 29, 44, 27, 'manor', 'manorl').r(3, 42, 42, 1, 'manor2').r(3, 54, 42, 1, 'manor2');
    cv.roof(24, 13, 25, 17, 'navy', 'navy2', 'navyl').r(0, 29, 48, 1, 'y');
    if (winter) cv.roof(24, 13, 11, 7, 'snow', 'snow2', 'snow2');
    cv.win(21, 19, 6, 7, lit, 'Y');
    for (const x of [5, 13, 29, 37]) { cv.win(x, 32, 6, 7, lit, 'manorl'); cv.r(x, 39, 6, 1, 'y'); cv.win(x, 45, 6, 7, lit, 'manorl'); }
    cv.box(19, 43, 10, 13, 'y', 'Y').r(23, 44, 2, 12, 'Y').px(22, 49, 'k').px(25, 49, 'k');
    cv.lamp(16, 43, lit);
    cv.lamp(30, 43, lit);
    // 鍵盤の柵
    for (let x = 0; x < 48; x += 3) cv.box(x, 53, 3, 6, 'white', 'white2');
    for (let x = 2; x < 48; x += 3) if ([0, 1, 3, 4, 5].includes(Math.floor(x / 3) % 7)) cv.r(x, 53, 2, 4, 'k');
  }
}

function drawFood(cv, kind) {
  const plate = (x, y, w) => cv.r(x, y, w, 1, 'W').r(x - 1, y + 1, w + 2, 1, 'w').r(x, y + 2, w, 1, 'W');
  const fish = (x, y) => cv.r(x, y, 5, 2, 'fish').r(x, y + 1, 5, 1, 'fish2').px(x + 5, y - 1, 'fish2').px(x + 5, y + 2, 'fish2').r(x + 5, y, 1, 2, 'fish2').px(x + 1, y, 'k');
  const meat = (x, y) => cv.r(x, y, 5, 3, 'meat').r(x + 1, y + 2, 4, 1, 'meat2').px(x + 1, y, '#d98a54').r(x + 5, y + 1, 2, 1, 'w').px(x + 7, y, 'w').px(x + 7, y + 2, 'w');
  if (kind === 'milk') { cv.oval(93, 61, 7, 1, '#000000', 0.15); plate(88, 58, 10); cv.r(90, 58, 6, 1, '#fffbe8'); }
  else if (kind === 'fish') { cv.oval(92, 61, 8, 1, '#000000', 0.15); plate(86, 58, 12); fish(89, 56); }
  else if (kind === 'bowl') {
    cv.oval(95, 61, 12, 1, '#000000', 0.15);
    cv.box(85, 55, 14, 5, 'r', 'R').r(86, 56, 12, 1, '#f27077'); meat(87, 52); fish(93, 53);
    cv.box(101, 57, 7, 3, 'b', 'o').r(102, 57, 5, 1, 'water2');
  } else if (kind === 'stand' || kind === 'gold') {
    const g = kind === 'gold';
    cv.oval(95, 61, 14, 1, '#000000', 0.15);
    cv.box(82, 52, 26, 3, g ? 'y' : 'wood', g ? 'Y' : 'woodl').r(84, 55, 2, 6, 'woodl').r(104, 55, 2, 6, 'woodl');
    cv.box(84, 48, 10, 4, g ? 'y' : 'r', g ? 'Y' : 'R'); meat(85, 45); fish(89, 46);
    cv.box(97, 49, 8, 3, g ? 'y' : 'b', g ? 'Y' : 'o').r(98, 49, 6, 1, 'water2');
    if (g) cv.group('gc-twinkle', () => { cv.px(86, 47, '#ffffff').px(103, 47, '#ffffff').px(96, 52, '#ffffff'); cv.px(90, 49, '#6bd1ff').px(100, 50, '#ff6bb0'); });
  } else if (kind === 'feast') {
    cv.oval(94, 61, 16, 1, '#000000', 0.15);
    cv.box(78, 50, 32, 4, 'cloth', 'cloth2').r(80, 54, 2, 7, 'woodl').r(106, 54, 2, 7, 'woodl');
    for (let x = 79; x < 109; x += 4) cv.px(x, 53, 'r');
    meat(80, 47); fish(89, 48); cv.box(97, 45, 6, 5, 'cake', '#d9779c').r(98, 45, 4, 1, 'w').px(99, 44, 'r').px(100, 43, 'y');
    cv.r(104, 47, 4, 3, 'orange').px(105, 46, 'leaf');
  }
}

function drawGarden(cv, st, season, dark) {
  const g = st.garden;
  if (g.includes('fountain')) {
    cv.box(88, 44, 16, 5, 'stone', 'stonel').r(89, 47, 14, 1, 'stone2').box(94, 36, 4, 8, 'stone', 'stonel').box(91, 35, 10, 2, 'stone2', 'stonel');
    cv.r(89, 44, 14, 1, 'water');
    cv.group('gc-drop', () => { cv.px(93, 32, 'water2').px(98, 32, 'water2').px(91, 38, 'water2').px(100, 38, 'water2').px(96, 30, 'water2'); });
  }
  if (g.includes('pond')) {
    cv.oval(36, 59, 12, 3, 'waterl').oval(36, 59, 11, 2, 'water').r(29, 58, 8, 1, 'water2').r(38, 60, 4, 1, 'water2');
    cv.r(43, 58, 3, 1, 'leaf').px(44, 57, 'leaf');
    cv.group('gc-swim', () => { cv.r(34, 60, 3, 1, 'orange').px(37, 60, '#ffcf8a'); });
  }
  if (g.includes('lamps')) {
    for (const x of [49, 79]) { cv.r(x, 36, 1, 16, 'pole').r(x - 1, 51, 3, 1, 'pole'); cv.lamp(x - 1, 32, dark >= 0.18); }
  }
  if (g.includes('flowers')) {
    // 季節の花：春はチューリップ色、夏はひまわり、秋はコスモス、冬はつばき（雪つき）
    const PET = { spring: ['#ff8fb8', '#ffd14d', '#ff6b6b'], summer: ['#ffd23f', '#ffb020', '#ffd23f'], autumn: ['#ff8fc8', '#ff9f3a', '#e9a0ff'], winter: ['#d8344a', '#e8485e', '#d8344a'] }[season];
    const mid = season === 'summer' ? '#7a4a1e' : '#ffe680';
    const leaf = season === 'winter' ? '#2b6b38' : 'leaf';
    const fl = [[3, 55], [42, 57], [80, 57], [98, 58], [121, 55], [46, 59]];
    if (g.includes('mushroom')) fl.push([14, 58], [86, 59], [116, 58], [28, 59]);
    fl.forEach(([x, y], i) => {
      const c = PET[i % 3];
      cv.r(x + 1, y + 3, 1, 2, leaf).px(x, y + 4, leaf).px(x + 2, y + 3, leaf);
      cv.px(x + 1, y, c).px(x, y + 1, c).px(x + 2, y + 1, c).px(x + 1, y + 2, c).px(x + 1, y + 1, mid);
      if (season === 'winter') cv.px(x, y, 'snow');
    });
  }
  if (g.includes('mushroom')) {
    cv.r(106, 57, 5, 2, 'mush').px(107, 57, 'w').px(109, 58, 'w').r(107, 59, 3, 2, 'w');
    cv.r(122, 55, 3, 1, 'mush').r(123, 56, 1, 2, 'w');
  }
}

/* 毎日のおつかいを続けたごほうびの飾り */
function drawDecos(cv, deco) {
  const has = id => deco.includes(id);
  if (has('balloon')) cv.group('gc-float', () => {
    cv.oval(76, 9, 5, 6, '#e2474f');
    for (const x of [73, 76, 79]) cv.r(x, 4, 1, 11, '#ffffff');
    cv.r(74, 16, 1, 3, '#6b3f1d').r(78, 16, 1, 3, '#6b3f1d').box(73, 19, 7, 3, '#c98a4b', '#6b3f1d');
  });
  if (has('shooting')) cv.group('gc-shoot', () => { cv.px(96, 4, '#fff7c2').px(95, 5, '#ffe9a8').px(94, 6, '#ffd86b').px(93, 7, '#ffcf4a'); cv.r(97, 3, 2, 2, '#ffffff'); });
  if (has('garland')) {
    for (let x = 0; x < SCENE_W; x++) cv.px(x, GROUND - 10 + Math.round(1.5 * Math.sin((x % 32) / 32 * Math.PI)), '#8a7558');
    cv.group('gc-twinkle', () => { ['#ffe36b', '#ff8fb8', '#9fd8ff', '#b98cff'].forEach((c, i) => { for (let x = 4 + i * 8; x < SCENE_W; x += 32) { const y = GROUND - 9 + Math.round(1.5 * Math.sin((x % 32) / 32 * Math.PI)); cv.px(x, y, c).px(x - 1, y + 1, c).px(x + 1, y + 1, c).px(x, y + 2, c); } }); });
  }
  if (has('birdhouse')) {
    cv.r(90, 33, 2, 9, 'white2');
    cv.roof(91, 26, 5, 4, 'roof', 'roof2', 'roofl').box(87, 29, 9, 6, 'wood', 'woodl').r(90, 31, 2, 2, '#3a2414');
    cv.r(93, 24, 2, 2, '#ffcf4a').px(95, 24, '#ff9f3a').px(93, 24, '#1a2238');
  }
  if (has('pinwheel')) {
    cv.r(80, 49, 1, 10, 'woodl');
    cv.group('gc-spin-a', () => { cv.r(78, 45, 2, 2, '#ff6b6b').r(81, 45, 2, 2, '#6bb8ff').r(78, 48, 2, 2, '#ffe36b').r(81, 48, 2, 2, '#7fd67a').px(80, 47, '#ffffff'); });
    cv.group('gc-spin-b', () => { cv.r(79, 44, 2, 2, '#ff6b6b').r(82, 46, 2, 2, '#6bb8ff').r(77, 47, 2, 2, '#ffe36b').r(80, 49, 2, 2, '#7fd67a').px(80, 47, '#ffffff'); });
  }
  if (has('sign')) {
    cv.r(5, 57, 1, 7, 'woodl').box(1, 53, 9, 5, 'wood4', 'woodl');
    cv.px(4, 55, '#3f86e8').px(6, 55, '#3f86e8').px(5, 56, '#3f86e8').px(3, 54, '#3f86e8').px(7, 54, '#3f86e8');   // 肉球
  }
  if (has('piano')) {
    cv.oval(118, 63, 7, 1, '#000000', 0.18);
    cv.r(112, 55, 13, 4, '#1a1a22').r(113, 52, 9, 3, '#1a1a22').px(122, 53, '#1a1a22').r(113, 51, 1, 2, '#3a3a48');
    cv.r(112, 58, 13, 1, '#f5f5f0');
    for (let x = 113; x < 125; x += 2) cv.px(x, 58, '#1a1a22');
    cv.r(113, 59, 1, 4, '#1a1a22').r(123, 59, 1, 4, '#1a1a22').r(118, 59, 1, 3, '#1a1a22');
  }
  if (has('trophy')) {
    cv.r(12, 55, 6, 3, 'y').r(13, 58, 4, 1, 'Y').r(14, 59, 2, 2, 'Y').r(12, 61, 6, 2, '#8a5a1e').px(11, 56, 'y').px(18, 56, 'y').px(13, 55, '#fff7c2');
  }
}

/* 誕生日（6月29日）：青い風船 / 記念日（8月18日）：7色の旗 */
function drawBalloons(cv) {
  cv.group('gc-swim', () => {
    for (const [x, y, c] of [[50, 18, '#3f86e8'], [56, 14, '#8cc0ff'], [74, 16, '#3f86e8'], [80, 20, '#c9e2ff']]) {
      cv.oval(x, y, 2, 3, c).px(x - 1, y - 2, '#ffffff').r(x, y + 4, 1, 10, '#5d6680');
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
  adult: { neck: 16, eye: 9 },
};

/* ===== 新しいがちゃん（まんまるの大きな瞳・ほっぺ・丸いからだ）=====
 * 左半分だけ描いて左右反転する。瞳のハイライト（s）は両目とも左上にそろえるため、右目は左目をそのまま写す */
function M2(half, eyeFrom, eyeTo) {
  return half.map(r => {
    const W = r.length * 2;
    let full = r + [...r].reverse().join('');
    const seg = r.slice(eyeFrom, eyeTo + 1);
    if (/[es]/.test(seg)) { const st = W - 1 - eyeTo; full = full.slice(0, st) + seg + full.slice(st + seg.length); }
    return full;
  });
}
export const SPRITES_NEW = {
  baby: M2([
'.kk.....',
'kbpk.kkk',
'kppbkbdb',
'kbbbbbbd',
'kdeeebbb',
'kbseebbb',
'kdeeebbb',
'kbeeebbb',
'kppbbbww',
'.kbbbwwn',
'..kkwkwk',
'..kbkwww',
'.kbdbkww',
'.kwwbkww',
'..kkkkkk',
], 2, 4),
  young: M2([
'..kk......',
'.kbbk.....',
'kbppbk.kkk',
'kbppbbkbdb',
'kbbbbbbbbd',
'kdbbbbbbbb',
'kbdbeebbbb',
'kbbeseebbb',
'kdbeseebbb',
'kbbeeeebbb',
'kppbeebbww',
'kdbbbbwwwn',
'.kBbbwwkwk',
'..kkwwwwkw',
'..kbbkwwww',
'.kbdbbwwww',
'.kbbdbkwww',
'.kwwbbkwww',
'..kkkkkkkk',
], 3, 6),
  adult: M2([
'...kk.......',
'..kbbk......',
'.kbppbk.kkkk',
'.kbppbbkbbdb',
'.kbbbbbbbbdb',
'kbdbbbbbbbbb',
'kbbdbbbbbbbb',
'kdbbeebbbbbb',
'kbbeseebbbbb',
'kdbeseebbbbb',
'kbbeeeebbbbb',
'kbbbeebbbbww',
'kdppbbbwwwwn',
'kBbbbwwwwkwk',
'.kBbwwwwwwkw',
'..kkwwwwwwww',
'..kbbkkwwwww',
'.kbdbbbwwwww',
'.kbbdbbwwwww',
'.kbbbbbkwwww',
'.kwwwbbkwwww',
'..kkkkkkkkkk',
], 3, 6),
};
const STAGE_NEW = STAGE;
/* 見た目の種類：'new'（新しいがちゃん）か 'classic'（いままでのがちゃん） */
export const STYLES = ['3d', 'classic'];   // 選べるのは立体とドット絵。前にあった「新しいドット」「なめらか」や未設定は立体として扱う
export const styleOf = s => (STYLES.includes(s) ? s : '3d');
/* ドット絵の陰影：左上から光が当たる。右と下のふちの内側を一段暗く、上のふち（左寄り）を一段明るく。
 * 1ドット幅の細いところ（耳・足先）はそのまま。白いおなかも下のふちだけ少し影 */
const SHADED = new WeakMap();
const BODY = new Set(['b', 'd', 'B', 'h', 'y']);
export function shade(sp) {
  if (SHADED.has(sp)) return SHADED.get(sp);
  const at = (i, j) => (sp[j] && sp[j][i]) || '.';
  const W = sp[0].length;
  const out = sp.map((row, j) => [...row].map((ch, i) => {
    const edgeR = at(i + 1, j) === 'k', edgeD = at(i, j + 1) === 'k', edgeU = at(i, j - 1) === 'k';
    if (ch === 'b') {
      if ((edgeR && BODY.has(at(i - 1, j))) || (edgeD && BODY.has(at(i, j - 1)))) return 'B';
      if (edgeU && i < W * 0.6 && BODY.has(at(i, j + 1)) && j < sp.length * 0.5) return 'h';
    }
    if (ch === 'w' && edgeD && at(i, j - 1) === 'w') return 'W';
    return ch;
  }).join(''));
  SHADED.set(sp, out);
  return out;
}
/* ドット絵の表情：'happy'（にっこり目と開いた口）・'sad'（半分の目・下がりまゆ・なみだ） */
const FACES = new WeakMap();
const SKIN = new Set(['b', 'd', 'B', 'h', 'p', 'P']);
export function faceSprite(sp, face) {
  if (!FACES.has(sp)) FACES.set(sp, {});
  const memo = FACES.get(sp);
  if (memo[face]) return memo[face];
  const g = sp.map(r => [...r]);
  const H = g.length, W = g[0].length;
  const at = (x, y) => (g[y] && g[y][x]) || '.';
  const put = (x, y, ch, ok = SKIN) => { if (g[y] && ok.has(g[y][x])) g[y][x] = ch; };
  // 目のかたまり（左目・右目）
  const blobs = [];
  for (const half of [[0, W / 2], [W / 2, W]]) {
    let x0 = 99, x1 = -1, y0 = 99, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = half[0]; x < half[1]; x++) if (/[es]/.test(at(x, y))) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 >= 0) blobs.push({ x0, x1, y0, y1, left: half[0] === 0 });
  }
  const nose = g.findIndex(r => r.includes('n'));
  const cx = W / 2;
  if (face === 'happy') {
    for (const b of blobs) {
      for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) g[y][x] = 'b';
      const top = b.y1 - 1;
      if (b.x1 - b.x0 < 2) {   // 細い目は、まわりに1つずつ広げて山の形に
        put(b.x0 - 1, b.y1, 'k'); put(b.x1 + 1, b.y1, 'k');
        for (let x = b.x0; x <= b.x1; x++) g[top][x] = 'k';
      } else {
        g[b.y1][b.x0] = 'k'; g[b.y1][b.x1] = 'k';
        for (let x = b.x0 + 1; x < b.x1; x++) g[top][x] = 'k';
      }
    }
    if (nose >= 0) {
      const W2 = new Set(['w', 'W']);
      put(cx - 1, nose + 2, 'R', W2); put(cx, nose + 2, 'R', W2);
      put(cx - 1, nose + 3, 'n', W2); put(cx, nose + 3, 'n', W2);
    }
  } else if (face === 'sad') {
    for (const b of blobs) {
      if (b.y1 - b.y0 >= 2) for (let x = b.x0; x <= b.x1; x++) g[b.y0][x] = 'b';
      const sy = b.y1 - b.y0 >= 2 ? b.y0 + 1 : b.y0;
      // ハイライトは内側の上に1つだけ
      for (let y = sy; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) g[y][x] = 'e';
      g[sy][b.left ? b.x0 : b.x0] = 's';
      // 下がりまゆ：内側が高い
      const inner = b.left ? b.x1 : b.x0, outer = b.left ? b.x0 : b.x1, step = b.left ? -1 : 1;
      put(inner, b.y0 - 2, 'k'); put(inner + step, b.y0 - 1, 'k'); if (b.x1 - b.x0 >= 2) put(outer, b.y0 - 1, 'k');
      if (!b.left) { put(b.x1, b.y1 + 1, 'T'); put(b.x1, b.y1 + 2, 'T'); }
    }
  }
  memo[face] = g.map(r => r.join(''));
  return memo[face];
}
export const spritesFor = style => (style === 'classic' ? SPRITES : SPRITES_NEW);
const isVec = style => style === 'smooth' || style === '3d';
const VEC = s => `<g shape-rendering="geometricPrecision" stroke-linejoin="round">${s}</g>`;

/* なめらか版・立体版（正面） */
/* 立体版（正面）：体・まばたき・身につけるもの（どれも Blender で写した画像） */
export const dressedKey = acc => accLayers(acc, false).filter(a => a !== 'aura').join('+');
function drawTiger3d(cv, st) {
  // 小物を着た絵が丸ごとあれば、それを使う（無ければ体に小物を重ねる）
  const key = dressedKey(st.acc), dressed = key && has3d(`${st.tiger}-front+${key}`);
  const body = k => (dressed && has3d(`${st.tiger}-${k}+${key}`) ? `${st.tiger}-${k}+${key}` : tigerName(st.tiger, k, st.legend));
  cv.group('gc-eyes-open', () => cv.raw(img3(body('front'))));
  cv.group('gc-eyes-closed', () => cv.raw(img3(body('blink'))));
  if (st.faces) for (const f of ['happy', 'sad']) cv.group(`gc-face gc-face-${f}`, () => cv.raw(img3(body(f))));
  if (!dressed) for (const a of accLayers(st.acc, false)) cv.raw(img3(`${st.tiger}-front-${a}`));
  if (st.acc.includes('aura')) cv.group('gc-sparkle', () => cv.raw(VEC(auraFront(frontGeo(st.tiger)))));
}
function drawTigerSide3d(cv, st) {
  cv.group('gc-walk-a', () => cv.raw(img3(tigerName(st.tiger, 'walk1', st.legend))));
  cv.group('gc-walk-b', () => cv.raw(img3(tigerName(st.tiger, 'walk2', st.legend))), 'display:none');
  for (const a of accLayers(st.acc, true)) cv.raw(img3(`${st.tiger}-side-${a}`));
  if (st.acc.includes('aura')) cv.group('gc-sparkle', () => cv.raw(VEC(auraSide(sideGeo(st.tiger)))));
}
function drawTigerVec(cv, st) {
  if (st.style === '3d') { drawTiger3d(cv, st); return; }
  const p = smoothFront(st.tiger, st);
  cv.raw(p.back && VEC(p.back));
  cv.group('gc-tail-a', () => cv.raw(VEC(p.tailA)));
  cv.group('gc-tail-b', () => cv.raw(VEC(p.tailB)));
  cv.raw(VEC(p.body));
  cv.group('gc-eyes-open', () => cv.raw(VEC(p.open)));
  cv.group('gc-eyes-closed', () => cv.raw(VEC(p.closed)));
  cv.raw(p.acc && VEC(p.acc));
  if (p.aura) cv.group('gc-sparkle', () => cv.raw(VEC(p.aura)));
}
/* なめらか版・立体版（横向き・歩く2コマ） */
function drawTigerSideVec(cv, st) {
  if (st.style === '3d') { drawTigerSide3d(cv, st); return; }
  const p = smoothSide(st.tiger, st);
  cv.raw(p.back && VEC(p.back));
  cv.group('gc-walk-a', () => cv.raw(VEC(p.a)));
  cv.group('gc-walk-b', () => cv.raw(VEC(p.b)), 'display:none');
  cv.raw(p.acc && VEC(p.acc));
  if (p.aura) cv.group('gc-sparkle', () => cv.raw(VEC(p.aura)));
}
const stageFor = style => (style === 'classic' ? STAGE : STAGE_NEW);

/* ===================== 新しいがちゃん（Gemini の絵） =====================
 * ふつう・にっこり・しょんぼりの3つがそろう（ART.ready）まで、今までの絵のまま。
 * 絵は正面の立ち姿1枚ずつ。庭では横向きの絵のかわりに、同じ絵を左右に動かして歩かせる */
export const artReady = (art = ART) => !!(art && art.ready && art.faces.normal && art.faces.happy && art.faces.sad);
const ART_H = 34;   // 庭（横128×縦64）での高さ
export function artBox(art = ART) {
  const w = ART_H * art.w / art.h;
  return [64 - w / 2, 62 - ART_H, w, ART_H];
}
const artImg = (name, art = ART) => {
  const [x, y, w, h] = artBox(art);
  return `<image href="img/gachan-art/${name}.webp?v=${art.v}" x="${+x.toFixed(3)}" y="${+y.toFixed(3)}" width="${+w.toFixed(3)}" height="${+h.toFixed(3)}"/>`;
};
function drawTigerArt(cv, st, side = false, art = ART) {
  // 小物：着た絵が丸ごとあればそれ、無ければ重ねる絵、どちらも無ければまだ描かない
  const key = dressedKey(st.acc);
  const dressed = key && art.dressed[key] ? art.dressed[key] : null;
  const body = f => (f === 'normal' && dressed) ? dressed : art.faces[f];
  const layers = dressed ? [] : accLayers(st.acc, false).map(a => art.layers[a]).filter(Boolean);
  const put = f => { cv.raw(artImg(body(f), art)); for (const l of layers) cv.raw(artImg(l, art)); };
  if (side) {
    cv.group('gc-walk-a', () => put('normal'));
    cv.group('gc-walk-b', () => { cv.raw(`<g transform="translate(0 -0.8)">`); put('normal'); cv.raw('</g>'); }, 'display:none');
    return;
  }
  cv.group('gc-eyes-open', () => put('normal'));
  cv.group('gc-eyes-closed', () => put('happy'));   // まばたきの絵はないので、ときどきにっこり
  if (st.faces) for (const f of ['happy', 'sad']) cv.group(`gc-face gc-face-${f}`, () => put(f));
}

/* ドット絵の目のまわり（めがね用）：左右それぞれの目の四角 [x0, y0, x1, y1] */
function eyeBoxes(sp, split = true) {
  const mid = sp[0].length / 2, boxes = [null, null];
  sp.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== 'e' && ch !== 's') return;
    const i = split && x >= mid ? 1 : 0, b = boxes[i];
    boxes[i] = b ? [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)] : [x, y, x, y];
  }));
  return boxes.filter(Boolean);
}
const GLASS = '#c9962e';
function drawGlasses(cv, boxes, x0, y0, side = false) {
  for (const [a, b, c, d] of boxes) {
    const X0 = x0 + a - 1, Y0 = y0 + b - 1, X1 = x0 + c + 1, Y1 = y0 + d + 1;
    cv.r(X0 + 1, Y0, X1 - X0 - 1, 1, GLASS).r(X0 + 1, Y1, X1 - X0 - 1, 1, GLASS).r(X0, Y0 + 1, 1, Y1 - Y0 - 1, GLASS).r(X1, Y0 + 1, 1, Y1 - Y0 - 1, GLASS);
    if (side) cv.r(X0 - 4, Y0 + 1, 4, 1, GLASS);   // 横向き：耳へのつる
  }
  if (!side && boxes.length === 2) {
    const [l, r] = boxes;
    cv.r(x0 + l[2] + 2, y0 + l[1], r[0] - l[2] - 3, 1, GLASS);   // ブリッジ
  }
}

function drawTiger(cv, st) {
  if (artReady() && st.style === '3d') { drawTigerArt(cv, st); return; }
  if (isVec(st.style)) { drawTigerVec(cv, st); return; }
  const sp = shade(spritesFor(st.style)[st.tiger]);
  const w = sp[0].length, h = sp.length;
  const x0 = 64 - w / 2, y0 = 61 - h;
  const a = stageFor(st.style)[st.tiger];
  const acc = st.acc;
  const stripe = st.legend ? 'y' : 'd';
  const map = ch => (ch === 'd' ? stripe : ch);
  if (acc.includes('cape')) cv.r(x0 - 2, y0 + a.neck, w + 4, h - a.neck - 1, 'cape').r(x0 - 2, y0 + h - 2, w + 4, 1, 'cape2');
  const tailX = x0 + w - 3, tailY = y0 + h - 9;
  const tail = TAIL.map(r => r.replace(/d/g, stripe));
  cv.group('gc-tail-a', () => cv.grid(tail, tailX, tailY));
  cv.group('gc-tail-b', () => cv.grid(tail, tailX + 1, tailY - 1));
  // 目を閉じた絵（にっこり）
  const closed = sp.map((row, j) => [...row].map(ch => {
    if (ch !== 'e' && ch !== 's') return ch;
    const below = sp[j + 1] && /[es]/.test(sp[j + 1]);
    return below ? 'b' : 'k';
  }).join(''));
  cv.group('gc-eyes-open', () => {
    cv.grid(sp, x0, y0, map);
  });
  cv.group('gc-eyes-closed', () => cv.grid(closed, x0, y0, map));
  if (st.faces) for (const f of ['happy', 'sad']) cv.group(`gc-face gc-face-${f}`, () => cv.grid(faceSprite(sp, f), x0, y0, map));
  const cx = 64;
  const ny = y0 + a.neck;
  for (const [id, c1, c2] of [['scarf', 'r', 'R'], ['bluescarf', 'ac1', 'ac2']]) if (acc.includes(id)) {
    cv.r(x0 + 3, ny, w - 6, 2, c1);
    for (let x = x0 + 4; x < x0 + w - 3; x += 3) cv.px(x, ny + 1, c2);
    cv.r(cx + 3, ny + 2, 3, 4, c1).r(cx + 3, ny + 4, 3, 1, c2);
  }
  if (acc.includes('bell')) cv.r(x0 + 4, ny, w - 8, 1, 'r').r(cx - 1, ny + 1, 2, 1, 'y').r(cx - 1, ny + 2, 2, 1, 'Y');
  if (acc.includes('bowtie')) cv.r(cx - 4, ny, 3, 3, 'ac1').r(cx + 1, ny, 3, 3, 'ac1').r(cx - 1, ny + 1, 2, 1, 'ac2').px(cx - 4, ny + 1, 'ac3').px(cx + 3, ny + 1, 'ac3');
  if (acc.includes('badge')) {
    const by = ny + (acc.includes('scarf') || acc.includes('bluescarf') ? 4 : 3), bx = cx - 6;
    ['#e46a6a', '#ef9a5c', '#eccd62', '#69bf8c', '#6c9de6', '#a78ae0', '#e0479a'].forEach((c, i) => cv.px(bx + (i % 4), by + Math.floor(i / 4), c));
  }
  if (acc.includes('glasses')) drawGlasses(cv, eyeBoxes(sp), x0, y0);
  if (acc.includes('phones')) {
    cv.r(x0 + 3, y0 - 2, w - 6, 1, 'phone').px(x0 + 2, y0 - 1, 'phone').px(x0 + w - 3, y0 - 1, 'phone');
    for (const x of [x0 - 1, x0 + w - 2]) cv.r(x, y0 + a.eye - 2, 3, 5, 'phone').px(x + 1, y0 + a.eye, 'y');
  }
  if (acc.includes('beret')) {
    const bt = acc.includes('phones') ? y0 - 4 : y0 + ({ baby: 1, young: 2, adult: 2 }[st.tiger] || 1) - 2;
    cv.r(cx - 5, bt, 10, 2, 'ac1').r(cx - 4, bt - 1, 8, 1, 'ac1').r(cx - 5, bt + 1, 10, 1, 'ac2').px(cx, bt - 2, 'ac2').px(cx - 3, bt - 1, 'ac3');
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

/* 横向きのがちゃん（右向き）。歩く2コマと、小物 */
function drawTigerSide(cv, st) {
  if (artReady() && st.style === '3d') { drawTigerArt(cv, st, true); return; }
  if (isVec(st.style)) { drawTigerSideVec(cv, st); return; }
  const frames = SIDE[st.tiger].map(shade), meta = SIDE_META[st.tiger];
  const w = frames[0][0].length, h = frames[0].length;
  const x0 = 64 - w / 2, y0 = 61 - h;
  const stripe = st.legend ? 'y' : 'd';
  const map = ch => (ch === 'd' ? stripe : ch);
  const acc = st.acc;
  const [hx, hy, hrx, hry] = meta.head;
  if (acc.includes('cape')) cv.r(x0 + meta.back[0], y0 + meta.back[1], meta.neckX - meta.back[0] + 2, 3, 'cape').r(x0 + meta.back[0], y0 + meta.back[1] + 3, meta.neckX - meta.back[0] + 2, 1, 'cape2');
  cv.group('gc-walk-a', () => cv.grid(frames[0], x0, y0, map));
  cv.group('gc-walk-b', () => cv.grid(frames[1], x0, y0, map), 'display:none');
  const nx = x0 + meta.neckX, ny = y0 + Math.round(hy);
  const scarfC = acc.includes('scarf') ? ['r', 'R'] : acc.includes('bluescarf') ? ['ac1', 'ac2'] : null;
  if (scarfC || acc.includes('bell')) cv.r(nx, ny - 1, scarfC ? 2 : 1, Math.round(hry), scarfC ? scarfC[0] : 'r');
  if (scarfC) cv.r(nx - 3, ny + 1, 3, 2, scarfC[0]).px(nx - 3, ny + 2, scarfC[1]);
  if (acc.includes('bowtie')) cv.r(nx + 1, ny + Math.round(hry) - 3, 2, 3, 'ac1').px(nx + 1, ny + Math.round(hry) - 2, 'ac2');
  if (acc.includes('bell')) cv.r(nx + 1, ny + Math.round(hry) - 2, 2, 1, 'y').r(nx + 1, ny + Math.round(hry) - 1, 2, 1, 'Y');
  if (acc.includes('glasses')) drawGlasses(cv, eyeBoxes(frames[0], false), x0, y0, true);
  const top = y0 + Math.round(hy - hry);
  if (acc.includes('phones')) {
    cv.r(x0 + Math.round(hx - hrx) + 2, top - 1, Math.round(hrx * 2) - 4, 1, 'phone');
    cv.r(x0 + Math.round(hx) - 3, y0 + Math.round(hy) - 2, 3, 4, 'phone').px(x0 + Math.round(hx) - 2, y0 + Math.round(hy), 'y');
  }
  if (acc.includes('beret')) {
    const bx = x0 + Math.round(hx), bt = top - (acc.includes('phones') ? 3 : 1);
    cv.r(bx - 4, bt, 8, 2, 'ac1').r(bx - 3, bt - 1, 6, 1, 'ac1').r(bx - 4, bt + 1, 8, 1, 'ac2').px(bx + 1, bt - 2, 'ac2');
  }
  if (acc.includes('crown')) {
    const cx = x0 + Math.round(hx), ct = top - (acc.includes('phones') ? 6 : 5);
    cv.r(cx - 4, ct + 2, 8, 3, 'y').r(cx - 4, ct + 4, 8, 1, 'Y').px(cx - 4, ct + 1, 'y').px(cx - 1, ct, 'y').px(cx, ct, 'y').px(cx + 3, ct + 1, 'y').px(cx - 1, ct + 2, 'r').px(cx, ct + 2, 'r');
  }
  if (acc.includes('aura')) {
    cv.group('gc-sparkle', () => {
      for (const [dx, dy] of [[-4, 2], [w + 2, 4], [-2, h - 4], [w + 1, h - 3]]) {
        const x = x0 + dx, y = y0 + dy;
        cv.px(x, y, '#fff7c2').px(x - 1, y, 'y').px(x + 1, y, 'y').px(x, y - 1, 'y').px(x, y + 1, 'y');
      }
    });
  }
}

/* 場面ぜんたい：絵の部品の一覧を返す（テストでも使う）
 * 時刻で空の色と暗さが変わる。暗い時間は窓・ランプ・月のまわりだけ少し明るい */
export function sceneItems(level, opts = {}) {
  const { hour = 12, month = 6 } = opts;
  const st = applyLook(stateAt(level), opts.look);
  const tod = timeOfDay(hour), season = seasonOf(month);
  const dark = darknessAt(hour);
  if (st.style === '3d') return scene3d(st, tod, season, dark, opts, hour);
  const cv = new Canvas();
  drawSky(cv, tod, st);
  drawFence(cv);
  drawGround(cv, season);
  if (st.garden.includes('tree')) drawTree(cv, season, st.garden.includes('swing'));
  drawHut(cv, st.hut, season, dark);
  drawGarden(cv, st, season, dark);
  drawFood(cv, st.food);
  const deco = (opts.deco || []).filter(id => !st.hide.has(id));
  if (deco.length) drawDecos(cv, deco);
  const ev = opts.date ? eventOf(opts.date) : null;
  if (ev === 'ev_gachan_birthday') drawBalloons(cv);
  if (ev === 'ev_debut') drawPennants(cv);
  if (st.garden.includes('butterfly') && dark < 0.3) {
    cv.group('gc-fly', () => { cv.px(40, 40, '#ffd36b').px(42, 40, '#ffd36b').px(41, 41, 'k'); cv.px(90, 36, '#9fd8ff').px(92, 36, '#9fd8ff').px(91, 37, 'k'); });
  }
  const warm = WARM[hour];
  if (warm) cv.r(0, 0, SCENE_W, SCENE_H, warm[0], 'gc-tint', warm[1]);
  if (dark > 0) {
    const glow = cv.glow;
    cv.r(0, 0, SCENE_W, SCENE_H, '#0a0f2e', 'gc-dim', dark);
    // 明かりのまわりをふんわり明るく
    if (dark >= 0.18) for (const [x, y, r] of cv.lights) {
      cv.oval(Math.round(x), Math.round(y), r, Math.round(r * 0.8), '#ffd27a', 0.12);
      cv.oval(Math.round(x), Math.round(y), Math.round(r * 0.6), Math.round(r * 0.5), '#ffe3a0', 0.14);
    }
    for (const it of glow) cv.out.push({ ...it });
  }
  // がちゃんは夜も少しだけ明るめに（明かりに照らされている感じ）
  const style = dark > 0.05 ? `filter:brightness(${(1 - dark * 0.55).toFixed(2)})` : null;
  // がちゃん：正面（立ちどまっているとき）と横向き（歩くとき）。gc-mover ごと左右に動かす
  const sp = spritesFor(st.style)[st.tiger];
  cv.group('gc-mover', () => {
    cv.oval(64, 61, sp[0].length / 2 + 1, 1, '#000000', 0.18);   // 足もとの影
    cv.group('gc-tiger', () => {
      cv.group('gc-front', () => drawTiger(cv, st));
      cv.group('gc-side', () => drawTigerSide(cv, st), 'display:none');
    }, style);
  });
  if (season === 'winter') cv.group('gc-snow', () => { for (let i = 0; i < 14; i++) cv.px((i * 37 + 5) % 128, (i * 23 + 3) % 48, '#ffffff'); });
  return { items: cv.out, state: st, tod, season, dark };
}

/* 立体版の庭：空は色の変化、地面・家・木・ごはん・飾り・がちゃんは Blender で写した画像 */
function scene3d(st, tod, season, dark, opts, hour) {
  const cv = new Canvas();
  cv.raw(sky3d(tod, st.garden.includes('rainbow')));
  const deco = (opts.deco || []).filter(id => !st.hide.has(id));
  const ev = opts.date ? eventOf(opts.date) : null;
  const { lights, after } = garden3d(cv, st, season, dark, deco, ev);
  const warm = WARM[hour];
  if (warm) cv.r(0, 0, SCENE_W, SCENE_H, warm[0], 'gc-tint', warm[1]);
  if (dark > 0) {
    cv.r(0, 0, SCENE_W, SCENE_H, '#0a0f2e', 'gc-dim', dark);
    if (dark >= 0.18) cv.raw(glow3d(lights, tod === 'night'));
    for (const a of after) cv.raw(a);
  }
  const style = dark > 0.05 ? `filter:brightness(${(1 - dark * 0.55).toFixed(2)})` : null;
  cv.group('gc-mover', () => {
    if (artReady() && st.style === '3d') cv.raw(VEC(`<ellipse cx="64" cy="61.6" rx="${(artBox()[2] * 0.42).toFixed(2)}" ry="1.1" fill="#000" opacity="0.18"/>`));   // 足もとの影
    cv.group('gc-tiger', () => {
      cv.group('gc-front', () => drawTiger(cv, st));
      cv.group('gc-side', () => drawTigerSide(cv, st), 'display:none');
    }, style);
  });
  if (season === 'winter') cv.group('gc-snow', () => cv.raw(VEC(Array.from({ length: 16 }, (_, i) => `<circle cx="${(i * 37 + 5) % 128}" cy="${(i * 23 + 3) % 48}" r="${i % 3 ? 0.45 : 0.7}" fill="#ffffff" opacity="0.9"/>`).join(''))));
  return { items: cv.out, state: st, tod, season, dark };
}

function toSvgParts(items) {
  return items.map(it => it.raw ? it.raw : it.group
    ? `<g class="${it.group}"${it.style ? ` style="${it.style}"` : ''}>${toSvgParts(it.items)}</g>`
    : `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="${it.c}"${it.o !== undefined ? ` fill-opacity="${it.o}"` : ''}${it.cls ? ` class="${it.cls}"` : ''}/>`).join('');
}
export function sceneSvg(level, opts = {}) {
  const { items } = sceneItems(level, opts);
  return `<svg class="gc-scene" viewBox="0 0 ${SCENE_W} ${SCENE_H}" shape-rendering="crispEdges" role="img" aria-label="がちゃんの庭（レベル${level}）">${toSvgParts(items)}</svg>`;
}

/* 虎だけの小さな絵（結果画面・練習中のひとこと用） */
export function tigerSvg(level, cls = 'gc-mini', look = null, { faces = false } = {}) {
  const st = applyLook(stateAt(level), look);
  st.faces = faces;   // 練習中のがちゃん：にっこり・しょんぼりの顔も入れておき、CSS で切り替える
  const cv = new Canvas();
  cv.group('gc-tiger', () => drawTiger(cv, st));
  if (artReady() && st.style === '3d') {
    const [x, y, w, h] = artBox();
    const pad = faces ? 0.3 : 1.5;
    return `<svg class="${cls}" viewBox="${+(x - pad).toFixed(3)} ${+(y - pad).toFixed(3)} ${+(w + pad * 2).toFixed(3)} ${+(h + pad * 2).toFixed(3)}" aria-hidden="true">${toSvgParts(cv.out)}</svg>`;
  }
  const r3 = st.style === '3d' && (rectOf(`${st.tiger}-front-scarf`) || rectOf(`${st.tiger}-front`));
  if (r3 && faces) {   // 練習中の小さながちゃんは、まわりの余白と右にのびる影を切って体を大きく見せる
    const b = rectOf(`${st.tiger}-front`) || r3;
    const x = b[0] + 2.5, y = b[1] + 4, half = 64 - x;
    return `<svg class="${cls}" viewBox="${x} ${y} ${half * 2} ${b[3] - 5.5}" aria-hidden="true">${toSvgParts(cv.out)}</svg>`;
  }
  if (r3) return `<svg class="${cls}" viewBox="${r3[0]} ${r3[1]} ${r3[2]} ${r3[3]}" aria-hidden="true">${toSvgParts(cv.out)}</svg>`;
  const sp = spritesFor(st.style)[st.tiger];
  const w = sp[0].length, h = sp.length;
  if (faces) return `<svg class="${cls}" viewBox="${64 - w / 2 - 1} ${61 - h - 3} ${w + 5} ${h + 4}" shape-rendering="crispEdges" aria-hidden="true">${toSvgParts(cv.out)}</svg>`;
  const top = 61 - h - 8;
  return `<svg class="${cls}" viewBox="${64 - w / 2 - 4} ${top} ${w + 10} ${h + 9}" shape-rendering="crispEdges" aria-hidden="true">${toSvgParts(cv.out)}</svg>`;
}

/* ===================== しゃべる ===================== */

/* 庭にまだないものの話をしない（あるものの話をする）ための決まり。上から順に、最初に当てはまったものだけを見る */
const HOUSE_LIKE = ['hut', 'house', 'cabin', 'villa', 'manor'];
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
  if (m === 5 && d === 29) return 'ev_departure';
  if (m === 12 && d === 14) return 'ev_period';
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
const TIME_CATS = new Set(['morning', 'day', 'evening', 'night', 'latenight']);
const TIME_WORDS = [
  [/(の|は)朝|朝(の|は|から|練|いちばん|ごはん|日|露)|おはよう|早起き|起きたら/, h => h >= 4 && h < 11],
  [/午後|昼下がり|お昼/, h => h >= 11 && h < 18],
  [/(の|は)夜|夜(は|の|に|空|風|長)|今夜|おやすみ|こんばんは|寝る前/, h => h >= 17 || h < 5],
];
export function fitsHour(line, hour) {
  for (const [re, ok] of TIME_WORDS) if (re.test(line) && !ok(hour)) return false;
  return true;
}
export function pickLine(lines, cat, st, { rng = Math.random, recent = [], vars = {}, hour = null } = {}) {
  const all = (lines[cat] || []).filter(t => allowed(t, st) && (hour === null || TIME_CATS.has(cat) || fitsHour(t, hour)));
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
  opts = { ...opts, hour: ctx.now.getHours() };
  const st = ctx.st || stateAt(ctx.level);   // 庭にある物（新しい庭では、置いている物）
  const vars = { days: ctx.streak ? ctx.streak.days : 0, next: ctx.streak ? ctx.streak.days + 1 : 1, goal: ctx.goal, left: Math.max(0, ctx.goal - ctx.today), lv: ctx.level, quest: ctx.quest || '' };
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
  if (ev) list.push([ev, ['ev_gachan_birthday', 'ev_debut', 'ev_departure', 'ev_period'].includes(ev) ? 70 : 30]);
  list.push([timeCategory(ctx.now.getHours()), 22]);
  list.push([seasonOf(ctx.now.getMonth() + 1), 9]);
  list.push([DOW_CAT[ctx.now.getDay()], 7]);
  if (ctx.today >= ctx.goal) list.push(['goal_done', 14]);
  else if (ctx.today > 0 && ctx.goal - ctx.today <= 10) list.push(['goal_near', 16]);
  if (ctx.streak && ctx.streak.days >= 2) list.push([ctx.streak.doneToday ? 'streak' : 'streak_wait', 12]);
  else if (ctx.streak && ctx.streak.doneToday) list.push(['streak_today', 6]);
  list.push(['idle', 16], ['motif', 9], ['members', 7], ['imp', 11], ['song', 12], ['boss', 4], ['tips', 10], ['cheer', 6], ['garden', 5]);
  if (ctx.quest && !ctx.questDone) list.push(['quest_hint', 12]);
  const cat = weighted(list, rng);
  return pickLine(lines, cat, st, { ...opts, vars }) || pickLine(lines, 'idle', st, { ...opts, vars });
}

/* タップしたときのひとこと */
export function tapLine(lines, level, opts = {}) {
  const rng = opts.rng || Math.random;
  const ev = opts.now ? eventOf(opts.now) : null;
  const list = [['tap', 40], ['idle', 22], ['motif', 14], ['members', 10], ['imp', 12], ['song', 14], ['tips', 18], ['garden', 8], ['cheer', 7]];
  if (['ev_gachan_birthday', 'ev_debut', 'ev_departure', 'ev_period'].includes(ev)) list.push([ev, 40]);
  const cat = weighted(list, rng);
  return pickLine(lines, cat, opts.st || stateAt(level), { ...opts, hour: opts.now ? opts.now.getHours() : null });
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
