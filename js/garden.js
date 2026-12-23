/* がちゃんの庭（ホーム）と、がちゃんの絵（表情・身につける物）
 * 絵：img/gachan-art/（表情 normal・smile・happy・sad・sleep・surprise、身につける物 w-名前、まわりに漂うつぶ a-名前）
 *     img/garden/（庭の物）、img/garden-bg/（地面・雲）。どれも水彩と色えんぴつのタッチ
 * 庭は横1200×縦900の絵として考え、物は置き場所（SPOT_XY）の下のまん中を合わせて置く */
<<<<<<< HEAD
import { ART } from './gachan-art-data.js?v=202612231009';
import { GSIZE, GART_V } from './garden-data.js?v=202612231009';
import { AURA } from './aura-data.js?v=202612231009';
import { ITEM, SPOTS, HOMES, gardenOf, spotFits } from './shop.js?v=202612231009';
=======
import { ART } from './gachan-art-data.js?v=202612231009';
import { GSIZE, GART_V } from './garden-data.js?v=202612231009';
import { AURA } from './aura-data.js?v=202612231009';
import { ITEM, SPOTS, HOMES, gardenOf, spotFits } from './shop.js?v=202612231009';
>>>>>>> origin/main

const V = ART.v;
const GV = GART_V;
export const FACES = ['smile', 'normal', 'happy', 'sad', 'sleep', 'surprise'].filter(f => ART.faces[f]);
const BEHIND = new Set(['cape', 'batwing', 'umbrella', 'angel', 'butterfly', 'balloons']);           // 体のうしろに重ねる物
const BACKED = new Set(['tailcoat', 'backpack', 'royalcape']);     // 前と後ろの2枚（w-名前 と w-名前-b）がある物
const HELD = new Set(['baton', 'score', 'mic', 'bouquet', 'tambourine', 'violin']);    // 指を上に重ねて、にぎっている絵にした物（カードでは指なし）
/* 重なる順（小さいほど下）。場所ごとの順と、品ごとの例外（長ぐつはズボンの上、すその長い服はくつの上、前をあけて着る上着はオーバーオールの上） */
const WEAR_Z = { S: 10, P: 20, T: 30, C: 40, N: 44, B: 46, R: 50, E: 55, H: 60, G: 70, A: 80 };
const ITEM_Z = { boots: 25, rainboots: 25, slippers: 25, pajama: 22, stage: 22, chick: 26, dress: 28, gown: 28, overalls: 35, vest: 37, cardigan: 37, denimjacket: 37, tailcoat: 37 };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* がちゃんの絵：表情は全部重ねておき、クラス（f-表情）で1つだけ見せる。服は表情の上（マントだけ下） */
export function figureHtml({ wear = {}, face = 'smile', cls = '', faces = null, label = 'がちゃん' } = {}) {
  const zOf = id => ITEM_Z[id] || WEAR_Z[ITEM[id].kind];
  const ids = Object.keys(WEAR_Z).map(k => wear[k]).filter(id => id && ITEM[id] && !AURA[id]).sort((a, b) => zOf(a) - zOf(b));
  const aura = AURA[wear.A] ? wear.A : '', live = aura && !faces;
  const img = (src, c) => `<img src="img/gachan-art/${src}.webp?v=${V}" class="${c}" alt="" draggable="false" decoding="async">`;
  const list = faces || FACES;
  return `<span class="gf ${cls} f-${face}" role="img" aria-label="${esc(label)}" style="aspect-ratio:${ART.w}/${ART.h}">`
    + (aura && AURA[aura].back ? img(`w-${aura}-b`, `gf-w gf-back${live ? ' au-glow' : ''}`) : '')
    + ids.filter(id => BEHIND.has(id) || BACKED.has(id)).map(id => img('w-' + id + (BACKED.has(id) ? '-b' : ''), 'gf-w gf-back')).join('')
    + list.map(f => img(f, 'gf-face gf-' + f)).join('')
    + ids.filter(id => !BEHIND.has(id)).map(id => img('w-' + id, 'gf-w')).join('')
    + (live ? (AURA[aura].front ? img(`w-${aura}-f`, 'gf-w') : '') + auraHtml(aura) : aura ? img('w-' + aura, 'gf-w') : '')
    + '</span>';
}
/* まわりに漂う物：つぶを1つずつ動かす（動き方は css の .au-名前。「動きを減らす」設定なら止まったまま見える）
 * 小さながちゃん（faces を渡した時。練習中・手紙・トロフィー）は、つぶを1枚にまとめた動かない絵を使う */
function auraHtml(id) {
  return AURA[id].parts.map(([src, x, y, s, move, delay, dur]) => `<i class="au au-${move}" style="left:${(x - s / 2).toFixed(1)}%;top:${(y - s / 2 * ART.w / ART.h).toFixed(1)}%;width:${s}%;animation-delay:${delay}s;animation-duration:${dur}s"><img src="img/gachan-art/a-${src}.webp?v=${V}" alt="" draggable="false" decoding="async"></i>`).join('');
}

/* 置き場所 [よこのまん中, 下のはし, 大きさ, 印]（庭を 1200×900 としたときの px）。奥の物から先に描く
 * 印 [左, 上, よこ, たて] は、もようがえと おみせで指でおす所。物の大きさに関係なくいつも同じ場所で、どの印どうしも重ならず、
 * スマホでも指の先より小さくならない（よこ170・たて150 より小さくしない）。はみ出た絵の部分をおしても選べる（gachan-ui.js spotAt）
 * 家（HOME_XY）は動かない。がちゃんは手前の道（よこ 46〜66%）を歩くので、家にも置き場所にも重ならない */
export const SPOT_XY = {
  sky: [640, 322, 0.6, [545, 128, 190, 160]], fence: [600, 602, 1, [452, 384, 178, 160]], big: [760, 622, 0.62, [670, 384, 196, 160]], tree: [1030, 664, 0.8, [926, 424, 208, 200]],
  s3: [340, 775, 0.75, [246, 622, 190, 156]], s1: [130, 868, 0.7, [18, 712, 192, 160]], s2: [1070, 868, 0.7, [974, 712, 200, 160]],
};
const HOME_XY = [232, 652], HOME_MAX = [450, 480];
/* 家の絵（home-1〜5 は同じ縮尺で描いてある）。いちばん大きい home-5 が HOME_MAX に収まる割合で、どの段階も同じだけ縮める */
export function homeArt(n) {
  const id = HOMES[n - 1] ? HOMES[n - 1].id : 'home-1', last = GSIZE[HOMES[HOMES.length - 1].id];
  const s = Math.min(1, HOME_MAX[0] / last[0], HOME_MAX[1] / last[1]);
  return { src: itemSrc(id), w: GSIZE[id][0] * s, h: GSIZE[id][1] * s };
}
/* 家をおす所 [左, 上, よこ, たて]（ホームの庭で、家の中に入るボタン） */
export function homeRect(n) { const { w, h } = homeArt(n); return [HOME_XY[0] - w / 2, HOME_XY[1] - h, w, h]; }
/* 家の屋根の上（もようがえの「おうちを大きく」のボタンを出す所） */
const homeTop = n => Math.max(110, HOME_XY[1] - homeArt(n).h - 58);
export const landSrc = season => `img/garden-bg/land-${season}.webp?v=${GV}`;
export const itemSrc = id => `img/garden/${id}.webp?v=${GV}`;
export const wearSrc = id => `img/gachan-art/w-${id}.webp?v=${V}`;
/* カードの絵：前と後ろの2枚がある物は重ねた絵、まわりに漂う物はがちゃんといっしょの絵、イヤリングは左右を近づけた絵、手に持つ物は指のない絵（-t） */
export const wearCardSrc = id => wearSrc(AURA[id] || BACKED.has(id) || HELD.has(id) || /^ear-/.test(id) ? id + '-t' : id);
/* その置き場所に物を置いたときの、絵の場所 [左, 上, よこ, たて]。id がなければ、印の場所 */
export function spotRect(sp, id) {
  const [x, y, s, pad] = SPOT_XY[sp];
  if (!id || !GSIZE[id]) return pad;
  const w = GSIZE[id][0] * s, h = GSIZE[id][1] * s;
  return [x - w / 2, y - h, w, h];
}
export const pct = (v, of) => `${+(100 * v / of).toFixed(3)}%`;
export function seasonOf(month) { return month === 12 || month <= 2 ? 'snow' : month >= 9 && month <= 11 ? 'autumn' : 'green'; }
export function timeOf(hour) { return hour >= 5 && hour < 7 ? 'morning' : hour >= 7 && hour < 16 ? 'day' : hour >= 16 && hour < 19 ? 'evening' : 'night'; }

/* 庭のHTML。garden は { 置き場所: 品のID }、wear は { 場所: 品のID }、home は家の段階
 * fresh：えらんでいる物（強く光らせる置き場所。'home' なら家）、marked：置いてある物をうすく光らせる、over：上に重ねる印、still：動かさない */
export function gardenHtml({ garden = {}, wear = {}, home = 1, hour = 12, month = 6, face = 'smile', fresh = '', marked = false, over = '', still = false } = {}) {
  const tod = timeOf(hour), season = seasonOf(month);
  const img = (cls, src, alt, [x, y, w]) => `<img class="gd-item ${cls}" src="${src}" alt="${esc(alt)}" draggable="false" decoding="async"
      style="left:${pct(x, 1200)};top:${pct(y, 900)};width:${pct(w, 1200)}">`;
  const hm = homeArt(home);
  const items = Object.keys(SPOT_XY).filter(sp => garden[sp] && GSIZE[garden[sp]])
    .map(sp => [SPOT_XY[sp][1], img(`gd-${sp}${fresh === sp ? ' fresh' : marked ? ' marked' : ''}`, itemSrc(garden[sp]), ITEM[garden[sp]] ? ITEM[garden[sp]].name : garden[sp], spotRect(sp, garden[sp]))])
    .concat([[HOME_XY[1], img(`gd-home${fresh === 'home' ? ' fresh' : ''}`, hm.src, HOMES[home - 1] ? HOMES[home - 1].name : 'おうち', [HOME_XY[0] - hm.w / 2, HOME_XY[1] - hm.h, hm.w])]])
    .sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
  return `<div class="gd gd-${tod} gd-in-${season}${still ? ' gd-still' : ''}">
    <div class="gd-sky"></div>
    <img class="gd-clouds" src="img/garden-bg/clouds.webp?v=${GV}" alt="" draggable="false">
    <img class="gd-land" src="${landSrc(season)}" alt="" draggable="false">
    ${items}
    <div class="gd-mover" style="left:56%"><div class="gd-hop"><div class="gd-flip">${figureHtml({ wear, face, cls: 'gd-gachan' })}</div></div><div class="gd-shadow"></div></div>
    ${season === 'snow' ? '<div class="gd-snow" aria-hidden="true"></div>' : ''}
    <div class="gd-dim"></div>${over}
  </div>`;
}
/* 飾れる場所。ここは庭だけで、家の中の部屋は room.js の roomPlace が同じ形で返す。同じ形で足すと、おみせのためし置きと もようがえ（js/gachan-ui.js）がそのまま使える
 * key：設定（settings）に入る名前、spots：置き場所、of：いまの並べ方、fits：置けるか、rect：絵の場所、size：絵の大きさ、html：場所の絵 */
export const PLACES = {
  garden: { key: 'garden', name: '庭', spots: SPOTS, of: gardenOf, fits: spotFits, rect: spotRect, size: [1200, 900], homeTop, html: ({ items, ...o }) => gardenHtml({ garden: items, ...o }) },
};

/* がちゃんを動かす：ときどき左右に歩く・跳ねる・まばたき・話すときは口を動かす。夜はときどき目を閉じる
 * walk=false：ベッドでねている時など、その場から動かない（話しかけると少しだけ目をあけて、またねる） */
export function startGarden(root, { reduced = false, night = false, walk = true } = {}) {
  const mover = root.querySelector('.gd-mover'), flip = root.querySelector('.gd-flip'), hop = root.querySelector('.gd-hop'), fig = root.querySelector('.gd-gachan');
  if (!mover || !fig) return null;
  let base = night ? 'sleep' : 'smile';
  let face = base, x = 56, target = 56, dir = 1, mode = 'idle', until = performance.now() + 2500, talkUntil = 0, faceUntil = 0, nextBlink = performance.now() + 2500;
  const setFace = f => { if (face !== f) { fig.classList.remove('f-' + face); fig.classList.add('f-' + f); face = f; } };
  const hopNow = () => { hop.classList.remove('hop'); void hop.offsetWidth; hop.classList.add('hop'); };
  const st = {
    say(ms = 2600) { talkUntil = performance.now() + ms; if (night && walk) base = 'smile'; },
    show(f, ms = 1600) { setFace(f); faceUntil = performance.now() + ms; },
    jump() { if (walk) { hopNow(); st.show('happy', 1400); } else st.show('smile', 1800); },
    stop() { clearInterval(st.iv); },
  };
  if (reduced) { setFace(base); return st; }
  st.iv = setInterval(() => {
    if (document.hidden || !root.isConnected) return;
    const now = performance.now();
    // 表情
    if (now < faceUntil) { /* いまの表情のまま */ } else if (now < talkUntil) setFace(Math.floor(now / 160) % 2 ? 'normal' : 'smile');
    else if (now > nextBlink) { setFace('sleep'); if (now > nextBlink + 150) nextBlink = now + 2200 + Math.random() * 3500; }
    else setFace(base);
    if (!walk) return;
    // 歩く
    if (mode === 'idle' && now > until) {
      if (Math.random() < 0.25) { hopNow(); until = now + 2200; }
      else {
        target = 46 + Math.random() * 20;
        if (Math.abs(target - x) < 4) target = x > 56 ? 47 : 65;
        dir = Math.sign(target - x) || 1; mode = 'walk';
        flip.style.transform = dir < 0 ? 'scaleX(-1)' : '';
        mover.classList.add('walking');
      }
    }
    if (mode === 'walk') {
      x += dir * 0.35;
      if ((dir > 0 && x >= target) || (dir < 0 && x <= target)) {
        x = target; mode = 'idle'; until = now + 2500 + Math.random() * 4500; mover.classList.remove('walking');
        if (Math.random() < 0.3) hopNow();
      }
      mover.style.left = x.toFixed(2) + '%';
    }
  }, 60);
  return st;
}
