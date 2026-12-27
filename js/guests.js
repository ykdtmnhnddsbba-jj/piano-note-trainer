/* 庭のお客さんの決まり（だれが来るか・会った記録・なかよし・おみやげ）。画面は guests-ui.js と guests-app.js
 *
 * ・その日に NEED 問練習すると1人、その日のおつかいができると、もう1人来る
 * ・もう来ない子（前の主役 old と、お休み中の rest）は、選ばないし、庭にも出さない。会った記録と、なかよし・音符は残す
 * ・主役はランダム（日付から決めるので、同じ記録なら、どの端末でも同じ子になる）。小さなお客さんは、季節・練習した時刻・庭に置いた物でも変わる
 * ・会った記録は settings.guests に { 日付: ['a:id', 'b:id'] } で残す（a=練習の分、b=おつかいの分）。消したり減らしたりはしない
 *   2台で別々に来ていたら、どちらも残す（同じ日の同じ子は1回と数える）。来ない日が続いても、なかよしは下がらない
 * ・なかよしの段階が上がると音符をくれる。通帳（notes.js）の a:g:id:段階 の行なので、2台でも1回だけ
 * ・アプリを開かなかった日の分や、ほかの端末で練習した日の分は、あとから数える */
import { grant } from './notes.js?v=202612272337';
import { questOf } from './quest.js?v=202612272337';
import { GUESTS, GUEST } from './guests-data.js?v=202612272337';

export const GUEST_FROM = '2026-12-23';   // この日の練習から来る
export const NEED = 10;
export const LEVELS = ['', 'はじめまして', 'ともだち', 'なかよし', 'だいのなかよし', 'しんゆう'];
const STEPS = { big: [1, 3, 7, 15, 30], small: [1, 2, 4, 7, 12] };   // 何回会うと、その段階になるか
export const GIFT = [0, 10, 10, 20, 30, 50];
export const stepsOf = id => STEPS[GUEST[id].big ? 'big' : 'small'];

const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const between = (v, a, b) => (a <= b ? v >= a && v <= b : v >= a || v <= b);
const mmdd = day => +day.slice(5, 7) * 100 + +day.slice(8, 10);
const inHours = (h, [a, b]) => (a < b ? h >= a && h < b : h >= a || h < b);
export const inTime = (g, day) => !g.season || g.season.some(([a, b]) => between(mmdd(day), a, b));

/* いま来られるか。c = { day, hour, garden: Set(庭の品), home: 家の段階, streak: 続けた日数 } */
export function canCome(g, c) {
  if (!inTime(g, c.day) && !(g.alt || []).some(i => c.garden.has(i))) return false;
  if (g.hours && !inHours(c.hour, g.hours)) return false;
  const [k, n] = (g.need || '').split(':');
  if (k === 'likes') return g.likes.some(i => c.garden.has(i));
  if (k === 'home') return c.home >= +n;
  if (k === 'streak') return c.streak >= +n;
  return true;
}
/* 来やすさ：主役はみんな同じ（ランダム）。小さなお客さんは、好きな物が置いてあると3倍、いまだけの季節の子・まだ会っていない子は2倍ずつ */
const weight = (g, c, met) => (g.big ? 1 : (g.w || 2) * (g.season && inTime(g, c.day) ? 2 : 1) * (g.likes.some(i => c.garden.has(i)) ? 3 : 1) * (met.has(g.id) ? 1 : 2));
function draw(list, c, met, seed) {
  const ws = list.map(g => weight(g, c, met));
  let r = hash(seed) * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= ws[i]) < 0) return list[i];
  return list[list.length - 1];
}

const idOf = e => e.slice(e.indexOf(':') + 1);
/* もう来ない子か（前の主役と、お休み中の小さなお客さん） */
export const isAway = id => !!(GUEST[id].old || GUEST[id].rest);
/* その日に来た子（同じ子は1つに） */
export const guestsOn = (log, day) => [...new Set(((log || {})[day] || []).map(idOf))].filter(id => GUEST[id]);
/* 会った日の一覧 { id: [日付…] }（古い順） */
export function meetings(log) {
  const m = {};
  for (const day of Object.keys(log || {}).sort()) for (const id of guestsOn(log, day)) (m[id] = m[id] || []).push(day);
  return m;
}
export const levelOf = (id, times) => stepsOf(id).filter(n => times >= n).length;
/* 図鑑の1人分 { times, first, last, level, next: つぎの段階まであと何回（最後の段階なら 0） } */
export function friendOf(id, days = []) {
  const level = levelOf(id, days.length), up = stepsOf(id)[level];
  return { id, times: days.length, first: days[0] || '', last: days[days.length - 1] || '', level, next: up ? up - days.length : 0 };
}

export const NEWCOMER = 3;   // 来た日が3日続けて知っている子だけなら、つぎは、まだ会っていない子が来る（来られる子がいれば）
/* だれが来るかを決める。pool は絵のある子。先に来ている子（there）とはちがう子で、2人目は、主役と小さなお客さんが1人ずつになるように（小さなお客さんがみんなお休みなら、2人とも主役） */
export function choose(slot, c, log, { pool = GUESTS, there = [] } = {}) {
  const past = Object.keys(log || {}).filter(d => d < c.day).sort(), met = new Set(past.flatMap(d => guestsOn(log, d)));
  const can = pool.filter(g => !isAway(g.id) && !there.includes(g.id) && canCome(g, c));
  if (!can.length) return null;
  const fresh = can.filter(g => !met.has(g.id)), seen = new Set(), recent = past.slice(-NEWCOMER);
  for (const d of past.slice(0, -NEWCOMER)) for (const id of guestsOn(log, d)) seen.add(id);
  const dull = recent.length === NEWCOMER && recent.every(d => guestsOn(log, d).every(id => seen.has(id)));
  const big = can.filter(g => g.big), small = can.filter(g => !g.big), seed = `guest:${c.day}:${slot}`;
  let list = can;
  if (dull && fresh.length && slot === 'a') list = fresh;
  else if (big.length && small.length) list = (there.length ? !GUEST[there[0]].big : hash(seed + ':k') < 0.5) ? big : small;
  // きのう来た子は、ほかにいれば続けては来ない
  const last = past.length ? guestsOn(log, past[past.length - 1]) : [], other = list.filter(g => !last.includes(g.id));
  return draw(other.length ? other : list, c, met, seed).id;
}

/* その日の記録から、来る条件がそろった時刻を出す。{ a: 時, b: 時 }（まだなら無い） */
export function earned(day, list) {
  const l = list.filter(x => x.v !== 'fail').sort((p, q) => p.t - q.t), out = {};
  if (l.length < NEED) return out;
  out.a = new Date(l[NEED - 1].t).getHours();
  const q = questOf(day), ok = n => q.count(l.slice(0, n)) >= q.target;
  if (ok(l.length)) {
    let lo = 1, hi = l.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (ok(m)) hi = m; else lo = m + 1; }
    out.b = new Date(l[Math.max(NEED, lo) - 1].t).getHours();
  }
  return out;
}

/* まだ書いていない分を数えて、settings.guests と通帳に書き足す（変わったら true。そのあと保存する）
 * 返す news は、今回はじめて会った子と、なかよしの段階が上がった子 [{ id, level, notes }] */
export function settleGuests(settings, answers, { today, garden, home, streakAt, pool, from = GUEST_FROM }) {
  const byDay = new Map();
  for (const a of answers) if (a.d >= from && a.d <= today) (byDay.get(a.d) || byDay.set(a.d, []).get(a.d)).push(a);
  let log = settings.guests || {}, changed = false;
  for (const day of [...byDay.keys()].sort()) {
    // きょうの分だけは、来ていたのがもう来ない子だけなら、かわりの子を足す（前の版の端末が書いた分もふくめて。記録は消さない）。前の日の分は、ふやさない
    const has = s => (log[day] || []).some(e => e.startsWith(s + ':') && (day !== today || !GUEST[idOf(e)] || !isAway(idOf(e))));
    if (has('a') && has('b')) continue;
    const e = earned(day, byDay.get(day));
    for (const slot of ['a', 'b']) {
      if (!(slot in e) || has(slot)) continue;
      const id = choose(slot, { day, hour: e[slot], garden, home, streak: streakAt(day) }, log, { pool, there: guestsOn(log, day) });
      if (!id) continue;
      log = { ...log, [day]: [...(log[day] || []), `${slot}:${id}`] };
      changed = true;
    }
  }
  // おみやげ：段階ごとに1回だけ
  let led = settings.led || {};
  const news = [];
  for (const [id, days] of Object.entries(meetings(log))) {
    const level = levelOf(id, days.length);
    let notes = 0;
    for (let l = 1; l <= level; l++) { const n = grant(led, `g:${id}:${l}`, GIFT[l]); if (n !== led) { led = n; notes += GIFT[l]; } }
    if (notes) news.push({ id, level, notes });
  }
  if (changed) settings.guests = log;
  if (news.length) settings.led = led;
  return { changed: changed || news.length > 0, news };
}

/* 同期：どちらの端末で会った分も残す */
export function mergeGuests(a, b) {
  const out = { ...(a || {}) };
  for (const [d, l] of Object.entries(b || {})) out[d] = [...new Set([...(out[d] || []), ...l])].sort();
  return out;
}

/* きょう、あと何をすると来るか { left: あと何問（0 なら来た）, quest: おつかいの分がまだか } */
export function waitingFor(day, answers, log) {
  const n = answers.filter(a => a.d === day && a.v !== 'fail').length, l = (log || {})[day] || [];
  return { left: Math.max(0, NEED - n), quest: !l.some(e => e.startsWith('b:')) };
}

/* ひとこと。段階までの中から、前とちがう物を選ぶ */
export const linesOf = (id, level) => GUEST[id].say.filter(([l]) => l <= level).map(x => x[1]);
export function sayOf(id, level, last = '', rnd = Math.random) {
  const all = linesOf(id, level), l = all.length > 1 ? all.filter(t => t !== last) : all;
  return l[Math.floor(rnd() * l.length)] || '';
}
/* よび名：主役は「ミルク」、小さなお客さんは「ことり」 */
export const nameOf = id => GUEST[id].name || GUEST[id].kind;
