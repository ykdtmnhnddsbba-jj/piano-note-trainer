/* がちゃんの庭（ホーム）と、がちゃんの絵（表情・身につける物）
 * 絵：img/gachan-art/（表情 normal・smile・happy・sad・sleep・surprise と、身につける物 w-名前）
 *     img/garden/（庭の物）、img/garden-bg/（地面・雲）。どれも水彩と色えんぴつのタッチ
 * 庭は横1200×縦900の絵として考え、物は置き場所（SPOT_XY）の下のまん中を合わせて置く */
import { ART } from './gachan-art-data.js?v=202612230652';
import { GSIZE } from './garden-data.js?v=202612230652';
import { ITEM } from './shop.js?v=202612230652';

const V = ART.v;
const GV = '202612230700';
export const FACES = ['smile', 'normal', 'happy', 'sad', 'sleep', 'surprise'].filter(f => ART.faces[f]);
const BEHIND = new Set(['cape', 'batwing', 'umbrella']);           // 体のうしろに重ねる物
const WEAR_ORDER = ['C', 'N', 'B', 'E', 'H', 'G'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* がちゃんの絵：表情は全部重ねておき、クラス（f-表情）で1つだけ見せる。服は表情の上（マントだけ下） */
export function figureHtml({ wear = {}, face = 'smile', cls = '', faces = null, label = 'がちゃん' } = {}) {
  const ids = WEAR_ORDER.map(k => wear[k]).filter(id => id && ITEM[id]);
  const img = (src, c) => `<img src="img/gachan-art/${src}.webp?v=${V}" class="${c}" alt="" draggable="false" decoding="async">`;
  const list = faces || FACES;
  return `<span class="gf ${cls} f-${face}" role="img" aria-label="${esc(label)}" style="aspect-ratio:${ART.w}/${ART.h}">`
    + ids.filter(id => BEHIND.has(id)).map(id => img('w-' + id, 'gf-w gf-back')).join('')
    + list.map(f => img(f, 'gf-face gf-' + f)).join('')
    + ids.filter(id => !BEHIND.has(id)).map(id => img('w-' + id, 'gf-w')).join('')
    + '</span>';
}

/* 置き場所 [よこのまん中, 下のはし, 大きさ]（庭を 1200×900 としたときの px）。奥の物から先に描く */
export const SPOT_XY = {
  sky: [930, 330, 0.6], fence: [600, 602, 1], big: [800, 622, 0.62], house: [235, 652, 0.78], tree: [1000, 664, 0.8],
  s3: [330, 772, 0.75], s1: [130, 862, 0.7], s2: [1070, 868, 0.7],
};
const pct = (v, of) => `${+(100 * v / of).toFixed(3)}%`;
export function seasonOf(month) { return month === 12 || month <= 2 ? 'snow' : month >= 9 && month <= 11 ? 'autumn' : 'green'; }
export function timeOf(hour) { return hour >= 5 && hour < 7 ? 'morning' : hour >= 7 && hour < 16 ? 'day' : hour >= 16 && hour < 19 ? 'evening' : 'night'; }

/* 庭のHTML。garden は { 置き場所: 品のID }、wear は { 場所: 品のID } */
export function gardenHtml({ garden = {}, wear = {}, hour = 12, month = 6, face = 'smile' } = {}) {
  const tod = timeOf(hour), season = seasonOf(month);
  const items = Object.entries(SPOT_XY).sort((a, b) => a[1][1] - b[1][1]).map(([sp, [x, y, s]]) => {
    const id = garden[sp];
    if (!id || !GSIZE[id]) return '';
    const [w, h] = GSIZE[id];
    const W = w * s, H = h * s;
    return `<img class="gd-item gd-${sp}" src="img/garden/${id}.webp?v=${GV}" alt="${esc(ITEM[id] ? ITEM[id].name : id)}" draggable="false" decoding="async"
      style="left:${pct(x - W / 2, 1200)};top:${pct(y - H, 900)};width:${pct(W, 1200)}">`;
  }).join('');
  return `<div class="gd gd-${tod} gd-${season}">
    <div class="gd-sky"></div>
    <img class="gd-clouds" src="img/garden-bg/clouds.webp?v=${GV}" alt="" draggable="false">
    <img class="gd-land" src="img/garden-bg/land-${season}.webp?v=${GV}" alt="" draggable="false">
    ${items}
    <div class="gd-mover" style="left:50%"><div class="gd-hop"><div class="gd-flip">${figureHtml({ wear, face, cls: 'gd-gachan' })}</div></div><div class="gd-shadow"></div></div>
    ${season === 'snow' ? '<div class="gd-snow" aria-hidden="true"></div>' : ''}
    <div class="gd-dim"></div>
  </div>`;
}

/* がちゃんを動かす：ときどき左右に歩く・跳ねる・まばたき・話すときは口を動かす。夜はときどき目を閉じる */
export function startGarden(root, { reduced = false, night = false } = {}) {
  const mover = root.querySelector('.gd-mover'), flip = root.querySelector('.gd-flip'), hop = root.querySelector('.gd-hop'), fig = root.querySelector('.gd-gachan');
  if (!mover || !fig) return null;
  let base = night ? 'sleep' : 'smile';
  let face = base, x = 50, target = 50, dir = 1, mode = 'idle', until = performance.now() + 2500, talkUntil = 0, faceUntil = 0, nextBlink = performance.now() + 2500;
  const setFace = f => { if (face !== f) { fig.classList.remove('f-' + face); fig.classList.add('f-' + f); face = f; } };
  const hopNow = () => { hop.classList.remove('hop'); void hop.offsetWidth; hop.classList.add('hop'); };
  const st = {
    say(ms = 2600) { talkUntil = performance.now() + ms; if (night) base = 'smile'; },
    show(f, ms = 1600) { setFace(f); faceUntil = performance.now() + ms; },
    jump() { hopNow(); st.show('happy', 1400); },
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
    // 歩く
    if (mode === 'idle' && now > until) {
      if (Math.random() < 0.25) { hopNow(); until = now + 2200; }
      else {
        target = 36 + Math.random() * 28;
        if (Math.abs(target - x) < 4) target = x > 50 ? 40 : 60;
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
