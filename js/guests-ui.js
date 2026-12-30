/* 庭のお客さんのHTML（庭にいる姿・庭の下の知らせ・図鑑・はじめて会った時の窓）。決まりは guests.js、動かすのは guests-app.js */
import { GUEST_ART, GUEST_V } from './guest-art-data.js?v=202612302253';
import { GUESTS, GUEST } from './guests-data.js?v=202612302253';
import { LEVELS, GIFT, linesOf, nameOf, inTime, isAway } from './guests.js?v=202612302253';
import { ITEM } from './shop.js?v=202612302253';
import { itemSrc } from './garden.js?v=202612302253';

/* 絵のある子だけ（主役は、絵がとどいた子から） */
export const POOL = GUESTS.filter(g => GUEST_ART[g.id]);
/* 図鑑に出す子：いま来る子と、会ったことがある、もう来ない子（前の主役と、前の小さなお客さん）。会った数が減って見えないように、数にも入れる */
export const bookOf = friends => POOL.filter(g => !isAway(g.id) || friends[g.id].level);
const src = id => `img/guest/${id}.webp?v=${GUEST_V}`;
const pct = v => `${+(100 * v).toFixed(3)}%`;
const jd = d => { const [, m, x] = d.split('-').map(Number); return `${m}月${x}日`; };
export const pic = (id, cls = '', lazy = false) => `<img class="gv-pic ${cls}" src="${src(id)}" width="${GUEST_ART[id][0]}" height="${GUEST_ART[id][1]}" alt="" draggable="false" decoding="async"${lazy ? ' loading="lazy"' : ''}>`;
const hearts = n => `<span class="gv-hearts" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}">♥</i>`).join('')}</span>`;

/* 庭での場所 [よこのまん中, 下のはし]（庭は 1200×900。上の100は画面で切れる）
 * がちゃんの道（よこ 44〜56%。主役が来ている日）と、家・置き場所の印に、なるべく重ならない所 */
const SEATS = { big: [[902, 812], [330, 893]], ground: [[322, 890], [892, 888], [1114, 700]], air: [[530, 530], [812, 520], [330, 430]], tree: [[962, 470], [1092, 440]] };
export function placeOf(ids, garden = {}) {
  const left = Object.fromEntries(Object.entries(SEATS).map(([k, v]) => [k, [...v]])), out = [];
  const can = ids.filter(i => GUEST_ART[i]), show = [...can.filter(i => GUEST[i].big).slice(0, 2), ...can.filter(i => !GUEST[i].big)].slice(0, 3);   // 主役は2人まで、あわせて3人まで
  for (const id of show) {
    const g = GUEST[id], [aw, ah] = GUEST_ART[id];
    let at = g.big ? 'big' : g.at === 'tree' && !garden.tree ? 'ground' : g.at;
    // 主役が右にいる日は、小さな子は左から
    const seat = left[at].shift() || left.ground.shift();
    if (g.big) left.ground = left.ground.filter(([x]) => Math.abs(x - seat[0]) > 150);
    const s = g.big ? g.h / ah : (at === 'tree' ? 124 : 170) / Math.max(aw, ah), w = aw * s, h = ah * s;
    out.push({ id, at, x: seat[0] - w / 2, y: seat[1] - h, w, h, flip: !!g.flip && seat[0] < 600 });
  }
  return out;
}
export function layerHtml(ids, garden) {
  return placeOf(ids, garden).map((p, i) => `<button class="gv gv-${p.at}" data-guest="${p.id}" aria-label="${nameOf(p.id)}に話しかける" style="left:${pct(p.x / 1200)};top:${pct((p.y - 100) / 800)};width:${pct(p.w / 1200)};--d:${-i * 2.3}s"><span class="gv-move"><span${p.flip ? ' class="gv-flip"' : ''}>${pic(p.id)}</span></span></button>`).join('')
    + '<span class="gv-say" role="status" hidden><b></b><span></span><i></i></span>';
}

/* 庭の絵の下の1行。おすと図鑑 */
export function stripHtml({ ids, wait, met, total }) {
  const main = ids.length ? `<b>${ids.map(nameOf).join('と')}が遊びに来ているよ</b>` : `<b>${wait.left ? `あと${wait.left}問で、だれかが遊びに来るよ` : 'きょうのお客さんを待っています'}</b>`;
  const sub = ids.length && wait.quest ? '<small>おつかいができたら、もう1人来るよ</small>' : '';
  return `<span class="gv-strip-pics" aria-hidden="true">${ids.length ? ids.slice(0, 3).map(id => pic(id)).join('') : '<i>🐾</i>'}</span><span class="gv-strip-t">${main}${sub}</span><span class="gv-strip-go">図鑑<small class="num">${met}/${total}</small></span>`;
}

const likesHtml = g => {
  const own = g.likes.filter(id => ITEM[id]).slice(0, 4);
  return own.length ? `<div class="gv-likes">${own.map(id => `<span><img src="${itemSrc(id)}" alt="" loading="lazy">${ITEM[id].name}</span>`).join('')}</div>` : '';
};
/* 図鑑の1ページ目：一覧。friends は { id: friendOf の結果 } */
export function bookHtml(friends, { day, sel = '', figure = '' } = {}) {
  const all = bookOf(friends), met = all.filter(g => friends[g.id].level).length;
  const card = g => {
    const f = friends[g.id];
    return `<button class="gv-card ${f.level ? 'met' : 'yet'}${f.level === 5 ? ' best' : ''}${sel === g.id ? ' sel' : ''}" data-book="${g.id}" aria-expanded="${sel === g.id}" aria-label="${f.level ? `${nameOf(g.id)}、${LEVELS[f.level]}` : 'まだ会っていないお客さん'}">${pic(g.id, '', true)}<b>${f.level ? nameOf(g.id) : '？'}</b>${f.level ? hearts(f.level) : `<small>${inTime(g, day) || (g.alt || []).length ? 'いま会えるかも' : 'べつの季節'}</small>`}</button>`;
  };
  const group = (t, l) => (l.length ? `<h3 class="gv-h">${t}${isAway(l[0].id) ? '' : `<small class="num">${l.filter(g => friends[g.id].level).length}/${l.length}</small>`}</h3>${rows(l)}` : '');
  // くわしくは、おした絵の行のすぐ下に出す（3つで1行）
  const rows = l => {
    let out = '';
    for (let i = 0; i < l.length; i += 3) {
      const r = l.slice(i, i + 3), s = r.find(g => g.id === sel);
      out += `<div class="gv-row">${r.map(card).join('')}</div>${s ? detailHtml(friends[s.id], figure) : ''}`;
    }
    return out;
  };
  return `<p class="gv-sum">会ったお客さん <b class="num">${met}</b><small class="num">/${all.length}</small></p>
    <p class="hint">1日に10問練習すると、がちゃんのお友だちと小さなお客さんが、1人ずつ遊びに来ます。おつかいができると、お友だちがもう1人来ます。来ない日があっても、なかよしは減りません。</p>
    ${group('がちゃんのお友だち', all.filter(g => g.big && !isAway(g.id)))}${group('小さなお客さん', all.filter(g => !g.big && !isAway(g.id)))}${group('前に来てくれたお友だち', all.filter(g => isAway(g.id)))}`;
}
export function detailHtml(f, figure = '') {
  const g = GUEST[f.id];
  if (!f.level) return `<section class="gv-detail" id="gvDetail"><p class="gv-hint"><b>手がかり</b>${g.hint}</p>${likesHtml(g)}</section>`;
  const more = g.say.filter(([l]) => l > f.level).length;
  return `<section class="gv-detail" id="gvDetail">
    <div class="gv-scene">${f.level >= 3 && figure ? `<span class="gv-fig">${figure}</span>` : ''}${pic(g.id, 'gv-hero')}</div>
    <h4>${nameOf(g.id)}${g.name ? `<small>${g.kind}</small>` : ''}</h4>
    <p class="gv-lv">${hearts(f.level)}<b>${LEVELS[f.level]}</b></p>
    <p class="gv-next">${isAway(g.id) ? '会えた思い出は、ずっとここに残るよ' : f.next ? `あと${f.next}回会うと「${LEVELS[f.level + 1]}」（♪${GIFT[f.level + 1]}）` : 'いちばんのなかよしです'}</p>
    <dl><dt>会った日</dt><dd><span class="num">${f.times}</span>回（${jd(f.first)}${f.times > 1 ? `〜${jd(f.last)}` : ''}）</dd><dt>好きな物</dt><dd>${g.like}</dd></dl>
    ${likesHtml(g)}
    <ul class="gv-lines">${linesOf(g.id, f.level).map(t => `<li>${t}</li>`).join('')}${more && !isAway(g.id) ? `<li class="yet">なかよくなると、あと${more}つ聞けるよ</li>` : ''}</ul>
    ${g.note ? `<button class="chip" data-tone="${g.note}">♪ ${g.note}の音を聴く</button>` : ''}
  </section>`;
}
/* はじめて会った・なかよしが上がった時の窓。はじめての子を先に、3人まで見せる */
export function popHtml(news) {
  const l = [...news].sort((a, b) => a.level - b.level), show = l.slice(0, 3), notes = news.reduce((s, n) => s + n.notes, 0), one = show.length === 1 && l.length === 1;
  const title = one ? (l[0].level === 1 ? 'はじめてのお客さん！' : `${nameOf(l[0].id)}と「${LEVELS[l[0].level]}」になったよ！`) : l[0].level === 1 ? 'お客さんが来たよ！' : 'もっとなかよくなったよ！';
  return `<h2 id="gvPopTitle">${title}</h2>
    <div class="gv-pop n${show.length}">${show.map((n, i) => `<figure style="--i:${i}">${pic(n.id)}<figcaption>${nameOf(n.id)}${one ? '' : `<small>${n.level === 1 ? 'はじめて' : LEVELS[n.level]}</small>`}</figcaption></figure>`).join('')}</div>
    ${one ? `<p class="gv-pop-say">「${linesOf(l[0].id, l[0].level)[l[0].level === 1 ? 0 : linesOf(l[0].id, l[0].level).length - 1]}」</p>` : l.length > 3 ? `<p class="hint">ほか${l.length - 3}人</p>` : ''}
    <p class="tr-aw-get"><span aria-hidden="true">♪</span> おみやげの音符 <b class="num">+${notes}</b></p>`;
}
