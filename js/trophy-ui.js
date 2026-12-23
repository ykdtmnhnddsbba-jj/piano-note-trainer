/* 「実績」の画面のHTML（部屋・一覧・くわしく・取ったときのお知らせ）。判定は trophy.js、一覧は trophy-data.js
 * トロフィーは、実績を取ると決まった場所に自動で飾られる（並べる・外す操作はない） */
<<<<<<< HEAD
import { ROOMS, TROPHIES, TIER_NAMES } from './trophy-data.js?v=202612231009';
import { BY_ID, noteFor, goalText, summary, nextUp } from './trophy.js?v=202612231009';
=======
import { ROOMS, TROPHIES, TIER_NAMES } from './trophy-data.js?v=202612231009';
import { BY_ID, noteFor, goalText, summary, nextUp } from './trophy.js?v=202612231009';
>>>>>>> origin/main

const TV = '202612234';
const src = n => `img/trophy/${n}.webp?v=${TV}`;
const pct = v => +(v * 100).toFixed(2) + '%';
const jd = d => { const [, m, x] = d.split('-').map(Number); return `${m}月${x}日`; };
const num = n => Number(n).toLocaleString('ja-JP');

/* 部屋の絵（1000×1380）の中の場所。棚の上の面は y=560 と 920 */
const X = [120, 310, 500, 690, 880], SHELF = [560, 920];
const inRoom = id => TROPHIES.filter(t => t.room === id);
const stars = tier => `<span class="tr-stars" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= tier ? 'on' : ''}">★</i>`).join('')}</span>`;
const stateText = s => (s.tier ? TIER_NAMES[s.tier] : 'まだ');

/* トロフィー1つの絵（台つき）。まだの物は、形だけうすく見せる。銀と金は別の絵（名前-2、名前-3）で、使う段階の分だけ読みこむ */
export function trophyPic(id, tier, cls = '') {
  const t = BY_ID[id];
  const base = t.piano ? '' : `<img class="tr-base" src="${src(`base-${t.room}-${Math.max(1, tier)}`)}" alt="" draggable="false" loading="lazy">`;
  return `<span class="tr-pic ${t.piano ? 'tr-piano-pic' : ''} ${tier ? `tr-t${tier}` : 'tr-yet'} ${cls}"><img class="tr-img" src="${src(tier > 1 ? `${id}-${tier}` : id)}" alt="" draggable="false" decoding="async" loading="lazy">${base}${tier === 3 ? '<i class="tr-tw"></i><i class="tr-tw"></i><i class="tr-tw"></i>' : ''}</span>`;
}

export function roomTabs(status, cur) {
  return `<div class="tr-dots" role="tablist" aria-label="部屋をえらぶ">${ROOMS.map(r => {
    const L = inRoom(r.id), n = L.filter(t => status[t.id].tier).length;
    return `<button role="tab" data-room="${r.id}" aria-selected="${r.id === cur}" class="${r.id === cur ? 'on' : ''}" style="--rc:${r.color}" aria-label="${r.name}（${n}/${L.length}）"><i></i><small class="num">${n}/${L.length}</small></button>`;
  }).join('')}</div>`;
}

/* 1つの部屋。fresh は、いま飾られたばかりのトロフィーのID（ぽんと出る） */
export function roomHtml(id, status, { fig = '', fresh = new Set(), sel = '' } = {}) {
  const r = ROOMS.find(x => x.id === id);
  const btn = (t, x, bottom, w) => {
    const s = status[t.id];
    return `<button class="tr-at ${t.piano ? 'tr-at-piano' : ''} ${fresh.has(t.id) ? 'tr-new' : ''} ${sel === t.id ? 'sel' : ''}" data-tr="${t.id}" style="left:${pct((x - w / 2) / 1000)};bottom:${pct(1 - bottom / 1380)};width:${pct(w / 1000)}" aria-label="${t.name}（${stateText(s)}）">${trophyPic(t.id, s.tier)}</button>`;
  };
  const p = status['piano-' + id];
  return `<div class="tr-room" style="--rc:${r.color}">
    <img class="tr-bg" src="${src('room-' + id)}" alt="" draggable="false">
    ${TROPHIES.filter(t => t.room === id).map(t => btn(t, X[t.slot % 5], SHELF[Math.floor(t.slot / 5)] + 6, 182)).join('')}
    ${btn(BY_ID['piano-' + id], 330, 1332, 400)}
    ${p.tier ? '' : `<span class="tr-piano-note">あと${inRoom(id).length - p.value}こでピアノがとどくよ</span>`}
    ${fig ? `<span class="tr-fig">${fig}</span>` : ''}
  </div>`;
}

/* くわしく（部屋の下に出る） */
export function detailHtml(id, status) {
  const t = BY_ID[id], s = status[id];
  const target = s.next ?? (t.piano ? 0 : t.tiers[2]);
  const rows = [1, 2, 3].map(k => `<li class="${s.tier >= k ? 'on' : ''} t${k}"><b>${TIER_NAMES[k]}</b><span>${goalText(t, k)}</span><em>${s.tier >= k ? (s.dates[k - 1] ? jd(s.dates[k - 1]) : '取った') : '♪' + noteFor(id, k)}</em></li>`).join('');
  return `<div class="tr-detail">${trophyPic(id, s.tier, 'tr-big')}
    <div><h3>${t.name}</h3><p class="tr-why">${t.why}</p>
    ${s.next ? bar(s, t) : '<p class="tr-max">金までそろった！</p>'}</div>
    <ol class="tr-tiers">${rows}</ol></div>`;
}
function bar(s, t) {
  return `<div class="tr-bar" role="img" aria-label="${num(s.value)}/${num(s.next)}"><i style="width:${pct(s.ratio)}"></i></div><small class="tr-prog num">${num(Math.min(s.value, s.next))} / ${num(s.next)}${t.unit || ''}（つぎは${TIER_NAMES[s.tier + 1]}）</small>`;
}

const rowHtml = (id, status) => {
  const t = BY_ID[id], s = status[id];
  return `<button class="tr-row" data-go="${id}">${trophyPic(id, s.tier)}<span class="tr-row-t"><b>${t.name}</b>${stars(s.tier)}
    <small>${goalText(t, Math.min(3, s.tier + 1))}</small>${s.next ? bar(s, t) : ''}</span><em>${s.next ? '♪' + noteFor(id, s.tier + 1) : '✓'}</em></button>`;
};

/* 実績の一覧：上に「もうすぐ」、下に部屋ごと */
export function listHtml(status) {
  const near = nextUp(status, 3);
  return `${near.length ? `<h3 class="tr-h">もうすぐ取れそう</h3>${near.map(id => rowHtml(id, status)).join('')}` : ''}
    ${ROOMS.map(r => `<h3 class="tr-h" style="--rc:${r.color}"><i></i>${r.name}<small>${r.theme}</small></h3>${TROPHIES.filter(t => t.room === r.id).map(t => rowHtml(t.id, status)).join('')}${rowHtml('piano-' + r.id, status)}`).join('')}
    <h3 class="tr-h">7つの部屋がそろったら</h3>${rowHtml('piano-all', status)}`;
}

export function headHtml(status) {
  const s = summary(status);
  return `<div class="tr-sum"><span>トロフィー <b class="num">${s.got}</b><small>/${s.total}</small></span><span><i aria-hidden="true">★</i> <b class="num">${s.tiers}</b><small>/${s.maxTiers}</small></span></div>`;
}

/* 取ったときのお知らせ。同じトロフィーの段階が一度に上がったら、いちばん上だけ見せる */
export function awardHtml(news, { first = false } = {}) {
  const top = new Map(); let notes = 0;
  for (const n of news) { notes += n.notes; if (!top.has(n.id) || top.get(n.id) < n.tier) top.set(n.id, n.tier); }
  const L = [...top].sort((a, b) => (BY_ID[b[0]].piano ? 1 : 0) - (BY_ID[a[0]].piano ? 1 : 0) || b[1] - a[1]);
  const show = L.slice(0, L.length > 6 ? 5 : 6), rooms = [...new Set(L.map(([id]) => BY_ID[id].room).filter(Boolean))];
  const where = rooms.length === 1 ? ROOMS.find(r => r.id === rooms[0]).name : `${rooms.length}つの部屋`;
  return { room: (L.find(([id]) => BY_ID[id].room) ? BY_ID[L.find(([id]) => BY_ID[id].room)[0]].room : 'r'), ids: L.map(x => x[0]), html: `
    <h2 id="trAwardTitle">${first ? 'いままでのがんばりに、トロフィー！' : L.length === 1 && !BY_ID[L[0][0]].piano && L[0][1] > 1 ? `トロフィーが${TIER_NAMES[L[0][1]]}になったよ！` : 'トロフィーをもらったよ！'}</h2>
    <div class="tr-aw n${show.length}">${show.map(([id, tier], i) => `<figure style="--i:${i}">${trophyPic(id, tier)}<figcaption>${BY_ID[id].name}</figcaption></figure>`).join('')}${L.length > 6 ? `<p class="tr-more">ほか<b class="num">${L.length - 5}</b>個</p>` : ''}</div>
    ${L.length === 1 ? `<p class="tr-aw-goal">${goalText(BY_ID[L[0][0]], L[0][1])}</p>` : ''}
    <p class="tr-aw-get"><span aria-hidden="true">♪</span> 音符 <b class="num">+${num(notes)}</b></p>
    <p class="hint">${where}に飾りました</p>` };
}
