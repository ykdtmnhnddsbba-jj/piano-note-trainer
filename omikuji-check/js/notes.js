/* 音符（おかね）の通帳
 *
 * もらった数と払った数を、その時の数のまま settings.led に1行ずつ残す。いまの残りは、その足し引き。
 * あとで品の値段やもらい方を変えても、もう書いてある行は変わらないので、前の分も残りも動かない。
 * 残りの数だけを上書きで保存することはしない（2台で別々に使ったとき、片方の分が消えるため）。
 *
 * 行の名前は「何の分か」で決まる。だから2台で同じ分を書いても、合わせると1行になり、二重にもらわない：
 *   d:日付 … その日の問題の分 [音符, 数えた問題の数]（1日の上限と、10問以上の日の分もふくむ）
 *   q:日付 … おつかい   v:日付 … 来た日   s:番号 … 7日ごとのスタンプ   l:レベル … レベルアップ
 *   b:品のID … 買った物に払った数（家は b:home-2〜）   a:なまえ … 実績のごほうび（grant で書く）
 * b: だけが引く分。ほかの行は、知らない名前でも足す（あとの版で増えても、前の版の画面で数がずれない） */

/* 音符のもらい方 */
export const PAY = {
  ok: 2,          // 正解1問
  ng: 1,          // まちがえても、がんばった分
  dayCap: 240,    // 1日に問題でもらえる上限
  practiceDay: 20,// practiceMin 問以上練習した日
  practiceMin: 10,
  visit: 10,      // アプリを開いた日
  stamp7: 50,     // 7日ごとのスタンプ（つづけてでなくてよい）
  quest: 30,      // おつかいができた日
  level: 30,      // がちゃんのレベルが1つ上がるごと（経験値も、むだにならない）
};
/* もらい方を変えるときは、PAY を直すのではなく、ここに [はじめる日, 新しい決まり] を足す
 * （同期であとから届いた前の日の記録も、その日の決まりで数えるため） */
const PAY_STEPS = [['', PAY]];
export const payOn = (day, steps = PAY_STEPS) => steps.reduce((p, [from, rule]) => (day >= from ? rule : p), steps[0][1]);

/* 1日の問題でもらえる数。p = { n: 数えた問題の数, ok: 正解の数 } */
export const dayPay = (p, pay) => Math.min(pay.dayCap, p.ok * pay.ok + (p.n - p.ok) * pay.ng) + (p.n >= pay.practiceMin ? pay.practiceDay : 0);

function byDay(answers) {
  const m = new Map();
  for (const a of answers) {
    if (a.v === 'fail' || !a.d) continue;
    const p = m.get(a.d) || { n: 0, ok: 0, list: [] };
    p.n++; if (a.ok) p.ok++;
    p.list.push(a);
    m.set(a.d, p);
  }
  return m;
}

/* 通帳に、まだ書いていない分を書き足す。変わったら新しい通帳を、変わらなければ null を返す
 * もう書いた行は直さない。ただし、その日の問題がふえたとき（練習のつづき・ほかの端末の分）は、その日の行だけ数え直す（へることはない） */
export function settle(led, { answers = [], vis = [], own = {}, level = 1, day = '', priceOf = () => 0, questDone = () => false, steps = PAY_STEPS }) {
  const out = { ...led };
  let changed = false;
  const add = (k, v) => { if (!(k in out)) { out[k] = v; changed = true; } };
  for (const [d, p] of byDay(answers)) {
    const k = 'd:' + d, was = out[k], pay = payOn(d, steps);
    if (was && was[1] >= p.n) continue;
    out[k] = [Math.max(was ? was[0] : 0, dayPay(p, pay)), p.n];
    changed = true;
    if (!('q:' + d in out) && questDone(d, p.list)) add('q:' + d, pay.quest);
  }
  const days = [...new Set(vis)].sort();
  for (const d of days) add('v:' + d, payOn(d, steps).visit);
  for (let i = 1; i * 7 <= days.length; i++) add('s:' + i, payOn(days[i * 7 - 1], steps).stamp7);
  for (let l = 2; l <= level; l++) add('l:' + l, payOn(day, steps).level);
  for (const id of Object.keys(own)) { const p = priceOf(id); if (typeof p === 'number') add('b:' + id, p); }
  return changed ? out : null;
}

/* 1回だけのごほうび（実績など）を書く。もう書いてあれば何もしない */
export const grant = (led, name, notes) => ('a:' + name in led ? led : { ...led, ['a:' + name]: notes });

const amount = v => (Array.isArray(v) ? v[0] : v) || 0;
/* いまの残り。free = 音符を使わずに持っている物（引きつぎ・季節のおくり物）には、払ったことにしない */
export function balance(led, free = new Set()) {
  let n = 0;
  for (const [k, v] of Object.entries(led)) {
    if (!k.startsWith('b:')) n += amount(v);
    else if (!free.has(k.slice(2))) n -= amount(v);
  }
  return n;
}

/* 2台の通帳を合わせる。どちらかにしかない行は残す。同じ行は、日の分なら問題の多い方、もらった分は多い方、払った分は少ない方 */
export function mergeLedger(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) {
    const w = out[k];
    if (w === undefined) out[k] = v;
    else if (Array.isArray(v) && Array.isArray(w)) out[k] = v[1] > w[1] || (v[1] === w[1] && v[0] > w[0]) ? v : w;
    else out[k] = k.startsWith('b:') ? Math.min(amount(v), amount(w)) : Math.max(amount(v), amount(w));
  }
  return out;
}
