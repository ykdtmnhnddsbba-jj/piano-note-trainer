/* がちゃんからの毎日のおつかい（お題）
 * - その日のお題は日付から決まる（どの端末でも同じお題）
 * - できたかどうかは、その日の回答の記録から計算する（だから Google ドライブで同期される）
 * - おつかいを続けた日数（いちばん長く続いた記録）で、庭の飾りが増える。一度ふえた飾りは消えない */

export const QUESTS = [
  { id: 'count20', text: '今日は20問読もう', target: 20, w: 4, count: a => a.length },
  { id: 'count30', text: '今日は30問に挑戦', target: 30, w: 2, count: a => a.length },
  { id: 'ok15', text: '正解を15問あつめよう', target: 15, w: 3, count: a => a.filter(x => x.ok).length },
  { id: 'bass10', text: 'ヘ音記号の音を10問', target: 10, w: 2, count: a => a.filter(x => x.c === 'bass').length },
  { id: 'treble10', text: 'ト音記号の音を10問', target: 10, w: 2, count: a => a.filter(x => x.c === 'treble').length },
  { id: 'combo8', text: '8問連続で正解しよう', target: 8, w: 2, count: a => maxCombo(a) },
  { id: 'ta1', text: 'タイムアタックに1回挑戦', target: 1, w: 2, count: a => new Set(a.filter(x => x.ta).map(x => x.ta)).size },
  { id: 'melody2', text: 'メロディを2曲読もう', target: 2, w: 2, count: a => fullGroups(a, 'mel') },
  { id: 'chord5', text: '和音を5つ読もう', target: 5, w: 2, count: a => fullGroups(a, 'chd') },
  { id: 'ear10', text: '音を聴いて10問答えよう', target: 10, w: 1, count: a => a.filter(x => x.c === 'ear').length },
  { id: 'weak10', text: '苦手克服で10問', target: 10, w: 1, count: a => a.filter(x => x.lv === 'weak').length },
  { id: 'fast10', text: '2秒以内の正解を10問', target: 10, w: 2, count: a => a.filter(x => x.ok && x.ms > 0 && x.ms <= 2000).length },
];
/* 「音を聴いて10問」のかわりのお題。上の一覧に足すと、ほかの日のくじの結果まで変わるので、分けておく */
const RUN5 = { id: 'run5x3', text: '5問連続の正解を3回', target: 3, count: a => runsOf(a, 5) };

function maxCombo(a) {
  let best = 0, run = 0;
  for (const x of [...a].sort((p, q) => p.t - q.t)) { run = x.ok ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}
/* n問つづけて正解した回数（10問つづけば、5問連続が2回） */
function runsOf(a, n) {
  let times = 0, run = 0;
  for (const x of [...a].sort((p, q) => p.t - q.t)) { run = x.ok ? run + 1 : 0; if (run && run % n === 0) times++; }
  return times;
}
/* 最後まで答えたメロディ・和音の数（1つの問題の音がそろっているもの） */
function fullGroups(a, qt) {
  const g = new Map();
  for (const x of a) if (x.qt === qt && x.qg) g.set(x.qg, (g.get(x.qg) || 0) + 1);
  const need = qt === 'chd' ? 3 : 4;
  return [...g.values()].filter(n => n >= need).length;
}

/* タイムアタックは画面から隠してあるので、この日からは出さない。前の日のお題は変えない（できた日・連続日数・音符がずれないように） */
const NO_TA_FROM = '2026-12-24';
/* 音を聴くお題も、この日からは RUN5 に替える（前の日はそのまま） */
const NO_EAR_FROM = '2026-12-24';

function draw(list, seed) {
  let h = 2166136261;
  for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  let r = h % list.reduce((s, q) => s + q.w, 0);
  for (const q of list) { if ((r -= q.w) < 0) return q; }
  return list[0];
}
/* 日付（YYYY-MM-DD）から、その日のお題を決める */
export function questOf(day) {
  const q = drawn(day);
  return q.id === 'ear10' && day >= NO_EAR_FROM ? RUN5 : q;
}
function drawn(day) {
  const q = draw(QUESTS, 'gachan:' + day);
  if (q.id !== 'ta1' || day < NO_TA_FROM) return q;
  // タイムアタックが当たった日だけ、前の日・次の日とちがうお題から引き直す（ほかの日のお題は、そのまま）
  const near = [-1, 1].map(n => draw(QUESTS, 'gachan:' + new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)).id);
  return draw(QUESTS.filter(x => x.id !== 'ta1' && !near.includes(x.id)), 'gachan2:' + day);
}

const valid = a => a.v !== 'fail';

export function questProgress(day, answers) {
  const q = questOf(day);
  const today = answers.filter(a => a.d === day && valid(a));
  const done = Math.min(q.target, q.count(today));
  return { quest: q, done, target: q.target, complete: done >= q.target };
}

/* おつかいができた日の一覧（古い順） */
export function questDays(answers) {
  const byDay = new Map();
  for (const a of answers) if (valid(a) && a.d) (byDay.get(a.d) || byDay.set(a.d, []).get(a.d)).push(a);
  const days = [];
  for (const [d, list] of byDay) { const q = questOf(d); if (q.count(list) >= q.target) days.push(d); }
  return days.sort();
}

const nextDay = d => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + 1); return t.toISOString().slice(0, 10); };

/* いま続いている日数と、いちばん長く続いた日数 */
export function questStreak(answers, today) {
  const days = questDays(answers);
  let best = 0, run = 0, prev = null;
  for (const d of days) { run = prev && nextDay(prev) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  // いま続いているか：最後にできた日が今日か昨日
  const set = new Set(days);
  let cur = 0, d = set.has(today) ? today : null;
  if (!d) { const y = new Date(today + 'T12:00:00'); y.setDate(y.getDate() - 1); const ys = y.toISOString().slice(0, 10); if (set.has(ys)) d = ys; }
  while (d && set.has(d)) { cur++; const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() - 1); d = t.toISOString().slice(0, 10); }
  return { current: cur, best, total: days.length };
}

/* 庭の飾り：おつかいがいちばん長く続いた日数で増える */
export const DECOS = [
  { days: 2, id: 'pinwheel', name: 'かざぐるま' },
  { days: 3, id: 'birdhouse', name: '小鳥の巣箱' },
  { days: 5, id: 'sign', name: 'がちゃんの看板' },
  { days: 7, id: 'garland', name: '星のガーランド' },
  { days: 10, id: 'balloon', name: '空の気球' },
  { days: 14, id: 'piano', name: '小さなグランドピアノ' },
  { days: 21, id: 'shooting', name: '流れ星' },
  { days: 30, id: 'trophy', name: '金のトロフィー' },
];
export const decosFor = best => DECOS.filter(x => best >= x.days).map(x => x.id);
export const nextDeco = best => DECOS.find(x => best < x.days) || null;
