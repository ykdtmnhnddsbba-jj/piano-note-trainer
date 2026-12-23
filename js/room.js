/* がちゃんの家の中（部屋・家具・小物）
 * 部屋は、家の段階で広くなったりふえたりする（ROOMS）。青い扉はどの部屋も同じ場所で、おすと庭に出る
 * 絵：img/room/（tools/garden-art/room.py と room_shell.py が描く）。家に入るまで読まない
 * 1200×900 の絵として考え、うしろから かべ紙 → まどの空 → ゆか → 骨組み → 家具 の順に重ねる
 * 並べ方は settings.room に { '部屋-場所': 品のID } で入る（部屋ごとに分けず1つ）。場所の名前は、公開したら変えない
 * トロフィーは家の中には置かない（「実績」の画面にある） */
<<<<<<< HEAD
import { RSIZE, ROOM_V } from './room-data.js?v=202612231009';
import { ITEM, HOMES } from './shop.js?v=202612231009';
import { figureHtml, pct, timeOf, seasonOf } from './garden.js?v=202612231009';
=======
import { RSIZE, ROOM_V } from './room-data.js?v=202612231009';
import { ITEM, HOMES } from './shop.js?v=202612231009';
import { figureHtml, pct, timeOf, seasonOf } from './garden.js?v=202612231009';
>>>>>>> origin/main

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const roomSrc = id => `img/room/${id}.webp?v=${ROOM_V}`;
export { RSIZE };

/* 青い扉の場所 [左, 上, よこ, たて]。どの置き場所の物も、ここには重ならない（test/room.test.mjs が見る） */
export const DOOR = [118, 276, 236, 380];

/* 置き場所 [置ける種類, 見出し, よこのまん中, 下のはし（つるす物は上のはし）, いちばん大きくて よこ, たて, 印 [左, 上, よこ, たて]]
 * 物は、この大きさに収まるように縮める（ひきのばさない）。印の決まりは庭と同じ（170×150 以上、となりと 30 以上あける） */
const FRONT = {
  s1: ['r-small', '左の手前', 150, 878, 200, 190, [30, 722, 190, 156]],
  s2: ['r-small', '右の手前', 1055, 880, 200, 190, [968, 724, 196, 156]],
  rug: ['r-rug', 'ゆかのまん中', 610, 896, 640, 190, [500, 726, 220, 156]],
};
const WHOLE = { wall: ['r-wall', 'かべ'], floor: ['r-floor', 'ゆか'] };
/* 部屋 [名前, 何段階目の家から, はじめのかべ紙, はじめのゆか]。spots は家の段階で変わる所だけ、関数にしてある */
export const ROOMS = [
  { id: 'main', name: 'リビング', from: 1, wall: 'wall-cream', floor: 'floor-wood', shell: h => (h >= 2 ? 'shell-main2' : 'shell-main1'),
    fire: h => (h >= 2 ? [650, 556, 150] : null),
    spots: h => (h >= 2 ? {
      art: ['r-art', 'かべの左', 437, 292, 140, 165, [356, 128, 170, 156]],
      tall: ['r-tall', 'だんろの左', 432, 650, 158, 342, [360, 446, 170, 170]],
      hang: ['r-hang', '天井', 650, 16, 760, 215, [565, 24, 170, 150]],
      shelf: ['r-small', 'だんろの上', 650, 380, 140, 118, [565, 218, 170, 160]],
      win: ['r-win', 'まどの所', 985, 400, 300, 265, [890, 160, 190, 170]],
      big: ['r-big', '右の奥', 962, 700, 420, 350, [860, 470, 220, 180]],
      ...FRONT,
    } : {
      hang: ['r-hang', '天井', 600, 112, 340, 145, [515, 100, 170, 150]],
      art: ['r-art', 'かべ', 612, 398, 130, 138, [562, 282, 170, 150]],
      tall: ['r-tall', '扉のとなり', 440, 650, 158, 335, [360, 440, 170, 170]],
      win: ['r-win', 'まどの所', 806, 428, 220, 196, [764, 250, 170, 156]],
      big: ['r-big', '右の奥', 830, 700, 410, 330, [730, 476, 220, 180]],
      ...FRONT,
      s1: ['r-small', '左の手前', 205, 878, 190, 190, [114, 722, 190, 156]], s2: ['r-small', '右の手前', 990, 880, 190, 190, [896, 724, 190, 156]],
    }) },
  { id: 'music', name: 'おんがくの部屋', from: 3, wall: 'wall-mint', floor: 'floor-wood', shell: () => 'shell-music',
    spots: () => ({
      art: ['r-art', 'かべの左', 437, 306, 140, 165, [356, 138, 170, 156]],
      tall: ['r-tall', '扉のとなり', 432, 650, 158, 335, [360, 446, 170, 170]],
      win: ['r-win', 'まどの所', 730, 392, 290, 250, [636, 160, 190, 170]],
      art2: ['r-art', 'かべの右', 1050, 372, 150, 200, [964, 172, 180, 160]],
      big: ['r-big', 'ステージの上', 810, 716, 450, 390, [700, 466, 220, 190]],
      ...FRONT,
    }) },
  { id: 'bed', name: 'しんしつ', from: 4, wall: 'wall-pink', floor: 'floor-white', shell: () => 'shell-bed', glass: [[404, 186, 194, 412, '97px 97px 0 0']],
    spots: () => ({
      hang: ['r-hang', '天井', 800, 10, 420, 200, [715, 18, 170, 150]],
      art: ['r-art', 'かべの右', 800, 384, 150, 175, [715, 206, 170, 156]],
      big: ['r-big', 'まん中の奥', 832, 704, 420, 340, [716, 470, 220, 180]],
      tall: ['r-tall', '右の奥', 1106, 646, 150, 330, [1004, 380, 170, 190]],
      ...FRONT,
    }) },
  { id: 'tower', name: '塔の部屋', from: 5, wall: 'wall-sky', floor: 'floor-wood', shell: () => 'shell-tower', glass: [[442, 162, 336, 336, '50%']],
    spots: () => ({
      art: ['r-art', 'かべの右', 950, 350, 150, 175, [866, 176, 170, 156]],
      big: ['r-big', 'まん中の奥', 832, 704, 420, 330, [716, 510, 220, 170]],
      tall: ['r-tall', '右の奥', 1106, 646, 150, 330, [1004, 380, 170, 190]],
      ...FRONT,
    }) },
];
const ROOM = Object.fromEntries(ROOMS.map(r => [r.id, r]));
export const roomsFor = home => ROOMS.filter(r => r.from <= home);
/* 部屋の置き場所 { '部屋-場所': [...] } */
const defs = new Map();
function spotsOf(rid, home) {
  const k = rid + (rid === 'main' && home >= 2 ? 2 : '');
  if (!defs.has(k)) defs.set(k, Object.fromEntries(Object.entries({ ...ROOM[rid].spots(home), ...WHOLE }).map(([s, v]) => [`${rid}-${s}`, v])));
  return defs.get(k);
}
const spotDef = (sp, home = HOMES.length) => { const r = ROOM[sp.split('-')[0]]; return (r && spotsOf(r.id, home)[sp]) || null; };
export const roomFits = (sp, id) => { const d = spotDef(sp); return !!(d && ITEM[id] && ITEM[id].kind === d[0]); };
/* かべ紙とゆか（部屋ぜんたいに使う物。同じ品を、いくつの部屋にも使える） */
export const isWhole = sp => /-(wall|floor)$/.test(sp);

/* 家の中の並べ方。まだ一度も飾っていなければ、はじめから持っている物などを、リビングから順におすすめに並べる */
export function roomOf(settings, owned) {
  const g = {};
  if (settings.room) {
    for (const [sp, id] of Object.entries(settings.room)) if (id && owned.has(id) && roomFits(sp, id)) g[sp] = id;
    return g;
  }
  const used = new Set(), mine = [...owned].map(id => ITEM[id]).filter(i => i && i.kind.startsWith('r-')).sort((a, b) => (+b.price || 0) - (+a.price || 0));
  for (const sp of Object.keys(spotsOf('main', 1))) {
    if (isWhole(sp)) continue;
    const it = mine.find(i => !used.has(i.id) && roomFits(sp, i.id));
    if (it) { g[sp] = it.id; used.add(it.id); }
  }
  return g;
}

/* 絵の場所 [左, 上, よこ, たて]。id がなければ印の場所 */
export function roomRect(sp, id, home) {
  const [kind, , x, y, mw, mh, pad] = spotDef(sp, home) || [];
  if (isWhole(sp)) return sp.endsWith('wall') ? [0, 0, 1200, 600] : [0, 590, 1200, 310];
  if (!pad) return [0, 0, 0, 0];
  if (!id || !RSIZE[id]) return pad;
  const s = Math.min(1, mw / RSIZE[id][0], mh / RSIZE[id][1]), w = RSIZE[id][0] * s, h = RSIZE[id][1] * s;
  return [x - w / 2, kind === 'r-hang' ? y : y - h, w, h];
}

/* まどのガラスの場所（絵の中の割合 % [左, 上, よこ, たて, 角の丸み]）。うしろに空を出す */
const GLASS = { 'win-wood': [12, 7, 76, 78, '4px'], 'win-lace': [18, 13, 64, 72, '4px'], 'win-round': [9, 9, 82, 74, '50%'], 'win-stained': [9, 6, 82, 84, '48% 48% 4px 4px / 36% 36% 4px 4px'] };
/* 夜に光る物（絵の中の割合 % [よこ, たて]、光の大きさ px） */
const LIGHT = { floorlamp: [[75, 28, 190], [16, 42, 120]], pendant: [[50, 80, 300]], chandelier: [[50, 42, 420]], roomtree: [[50, 12, 150]], 'bed-cloud': [[13, 10, 130]] };
export const BEDS = ['bed-wood', 'bed-flower', 'bed-cloud'];
/* ねる時の頭の場所（ベッドの絵の中の割合 % [左, 下から]） */
const PILLOW = { 'bed-wood': [30, 38], 'bed-flower': [30, 38], 'bed-cloud': [33, 40] };

export const isBedtime = hour => hour >= 21 || hour < 5;
/* 部屋のHTML。庭の gardenHtml と同じ使い方（items は家の中ぜんぶの並べ方。room の分だけを出す） */
export function roomHtml({ room = 'main', items = {}, wear = {}, home = 1, hour = 12, month = 6, face = 'smile', fresh = '', marked = false, over = '', still = false } = {}) {
  const r = ROOM[room] || ROOM.main, tod = timeOf(hour), at = s => items[`${r.id}-${s}`];
  const box = ([x, y, w, h], q = '') => `left:${pct(x, 1200)};top:${pct(y, 900)};width:${pct(w, 1200)}${h ? `;height:${pct(h, 900)}` : ''}${q}`;
  const glass = (rc, round) => `<div class="rm-glass" style="${box(rc, `;border-radius:${round}`)}"></div>`;
  const inner = ([x, y, w, h], [l, t, pw, ph]) => [x + w * l / 100, y + h * t / 100, w * pw / 100, h * ph / 100];
  const cls = sp => (fresh === sp ? ' fresh' : marked ? ' marked' : '');
  const lights = [];
  const spots = Object.keys(spotsOf(r.id, home)).filter(sp => !isWhole(sp) && items[sp] && RSIZE[items[sp]]);
  const bedSp = isBedtime(hour) && !still && spots.find(sp => BEDS.includes(items[sp]));
  const figure = (c, style = '') => `<div class="gd-mover ${c}" style="${style}"><div class="gd-hop"><div class="gd-flip">${figureHtml({ wear: c ? {} : wear, face, cls: 'gd-gachan' })}</div></div>${c ? '' : '<div class="gd-shadow"></div>'}</div>`;
  const list = spots.map(sp => {
    const id = items[sp], rc = roomRect(sp, id, home), d = spotDef(sp, home), z = d[0] === 'r-rug' ? 1 : d[0] === 'r-hang' ? 5 : d[3];
    for (const [lx, ly, ls] of LIGHT[id] || []) lights.push([rc[0] + rc[2] * lx / 100, rc[1] + rc[3] * ly / 100, ls]);
    let html = `${GLASS[id] ? glass(inner(rc, GLASS[id]), GLASS[id][4]) : ''}<img class="gd-item rm-${d[0].slice(2)}${cls(sp)}" src="${roomSrc(id)}" alt="${esc(ITEM[id] ? ITEM[id].name : id)}" draggable="false" decoding="async" style="${box(rc.slice(0, 3))}">`;
    if (sp === bedSp) {
      // 頭を左にして、まくらにねかせる（絵を -78度まわし、首から下はふとんの中なので切る）
      const [pl, pb] = PILLOW[id], w = rc[2] * 0.52, cx = rc[0] + rc[2] * pl / 100 + w * 0.104, cy = rc[1] + rc[3] * (1 - pb / 100) - w * 0.266;
      html += figure('rm-inbed', `left:${pct(cx - w / 2, 1200)};top:${pct(cy - w * 480 / 430 / 2, 900)};width:${pct(w, 1200)}`) + '<span class="rm-zzz" aria-hidden="true" style="' + `left:${pct(rc[0] + rc[2] * 0.5, 1200)};top:${pct(rc[1] - 24, 900)}` + '"><i>z</i><i>z</i><i>z</i></span>';
    }
    return [z, html];
  }).sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
  const fire = r.fire && r.fire(home);
  if (fire) lights.push([fire[0], fire[1], fire[2] * 2.6]);
  return `<div class="gd rm gd-${tod} rm-${r.id} gd-in-${seasonOf(month)}${still ? ' gd-still' : ''}">
    <img class="rm-wall${cls(`${r.id}-wall`)}" src="${roomSrc(at('wall') || r.wall)}" alt="" draggable="false">
    ${(r.glass || []).map(g => glass(g, g[4].replace(/(\d+)px/g, (m, n) => pct(+n, 1200).replace('%', 'cqw')))).join('')}
    <img class="rm-floor${cls(`${r.id}-floor`)}" src="${roomSrc(at('floor') || r.floor)}" alt="" draggable="false">
    <img class="rm-shell" src="${roomSrc(r.shell(home))}" alt="" draggable="false">
    ${list}
    ${bedSp ? '' : figure('', 'left:56%')}
    <div class="gd-dim"></div>${lights.map(([x, y, s]) => `<div class="rm-light" style="left:${pct(x, 1200)};top:${pct(y, 900)};width:${pct(s, 1200)}"></div>`).join('')}${over}
  </div>`;
}

/* 飾れる場所としての部屋（garden.js の PLACES と同じ形）。spots はその部屋の分だけ。whole の場所は印を出さず、品をえらぶとすぐ部屋ぜんたいに使う */
export function roomPlace(rid, home) {
  const r = ROOM[rid] && ROOM[rid].from <= home ? ROOM[rid] : ROOM.main;
  return { id: r.id, key: 'room', name: r.name, size: [1200, 900], cls: 'rm-stage', of: roomOf, fits: roomFits, whole: isWhole,
    spots: Object.entries(spotsOf(r.id, home)).map(([sp, d]) => [sp, [d[0]], d[1]]), rect: (sp, id) => roomRect(sp, id, home), html: o => roomHtml({ ...o, home, room: r.id }),
    nameOf: sp => { const d = spotDef(sp, home), q = ROOM[sp.split('-')[0]]; return d ? (q === r ? '' : q.name + 'の') + d[1] : ''; } };
}
/* 家が大きくなると、中で何がふえるか（おみせの「おうち」で見せる） */
export const HOME_INSIDE = { 2: '中が広くなって、だんろがつくよ', 3: '「おんがくの部屋」がふえるよ', 4: '二階に「しんしつ」がふえるよ', 5: 'てっぺんに「塔の部屋」がふえるよ' };

/* 家の中でのひとこと。has は、その部屋に置いてある品のIDの集まり */
const TALK = {
  any: ['ここが、オレのうち。ゆっくりしていってね。', 'ただいまー。やっぱり家は落ちつくな。', '青い扉をおすと、庭に出られるよ。', 'つぎは、どこに何を置こうか。', 'きみが来ると、部屋が明るくなるね。', 'くつろぎすぎて、しっぽがのびてきた。'],
  main: ['いちばん長くいるのは、この部屋かな。', 'ここで、きょうの練習の話をしよう。'],
  music: ['ここなら、好きなだけ音を出せるよ。', 'かべの五線、上から何番目の線かわかる？', 'このステージで、いつか発表会をしよう。'],
  bed: ['二階は、ちょっと静かでしょ。', 'ベランダから、庭がよく見えるんだ。', 'この天井のななめ、秘密基地みたいで好き。'],
  tower: ['てっぺんまで来たね。いいながめ！', 'この望遠鏡で、音符の形の星をさがしてるんだ。', '高い所は、ドキドキするけど好き。'],
  night: ['むにゃ…あと5小節だけ…。', 'すー…すー…。', 'ん…きみか。おやすみ…。'],
};
const TALK_ITEM = {
  upright: 'このピアノ、きみもひいてみる？', grandwhite: '白いピアノって、ちょっと緊張するよね。', sofa: 'ソファ、となりがあいてるよ。', kotatsu: 'こたつに入ると、出られなくなるんだよな…。', teatable: 'お茶、いれようか。ケーキもあるよ。',
  bookshelf: '本だなの楽譜、どれから読む？', fishbowl: '金魚が、2分音符みたいにゆっくり泳いでる。', gramophone: 'レコードの音って、あったかいよね。', teddy: 'くまくんは、オレの親友。', cushion: 'このクッション、オレの手より大きい！', yarn: '毛糸を見ると、つい転がしたくなる…。',
  cuckoo: 'はと時計が鳴ると、いつもびっくりする。', pendulum: 'ふりこの音、メトロノームみたいでしょ。', 'win-stained': '光がさすと、床まで7色になるんだ。', 'rug-piano': 'このラグ、ふんでも音は鳴らないよ。…たぶん。', roomtree: 'ツリーの星、オレがのせたんだ。', books: 'ココアがさめる前に、1さつ読もう。', mirror: 'どう？しまもよう、きまってる？', fan: 'せんぷうきの前で、あーって言いたくなる。', mikan: 'みかん、1つどうぞ。', plant: '葉っぱが、また1まいふえたんだ。', chandelier: 'シャンデリア、王さまの家みたいだね。',
};
export function roomLine(room, items, { night = false, rng = Math.random, last = '' } = {}) {
  const has = Object.entries(items).filter(([sp]) => sp.startsWith(room + '-')).map(([, id]) => id);
  const pool = (night && has.some(id => BEDS.includes(id)) ? TALK.night : [...TALK.any, ...(TALK[room] || []), ...(TALK[room] || []), ...has.map(id => TALK_ITEM[id]).filter(Boolean)]).filter(t => t !== last);
  return pool[Math.floor(rng() * pool.length)] || TALK.any[0];
}

/* 部屋の絵を先に読む（入った時に、絵がばらばらに出ないように）。待つのは長くても ms まで */
export function preload(html, ms = 2500) {
  if (typeof Image === 'undefined') return Promise.resolve();
  const list = [...new Set([...html.matchAll(/src="(img\/room\/[^"]+)"/g)].map(m => m[1]))].map(src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = src; }));
  return Promise.race([Promise.all(list), new Promise(ok => setTimeout(ok, ms))]);
}
