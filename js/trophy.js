/* 実績の判定（画面に依存しない。test/trophy.test.mjs で検証）
 *
 * どの実績も、練習の記録などから計算した数（measure）と段階の数字をくらべて決める。
 * 取った段階と日付は settings.trophies = { ID: [木の日, 銀の日, 金の日] } に残す。
 * 一度取った段階は、計算しなおした数が小さくなっても消さない（別の端末の記録が間に入ると、連続の数などは変わることがある）。
 * 2台で同時に取っても、同じIDの同じ段階は1つなので、音符は二重にならない。 */
<<<<<<< HEAD
import { TROPHIES, PIANOS, RAINBOW, ROOMS, NOTES } from './trophy-data.js?v=202612231009';
=======
import { TROPHIES, PIANOS, RAINBOW, ROOMS, NOTES } from './trophy-data.js?v=202612231009';
>>>>>>> origin/main

export const ALL = [...TROPHIES, ...PIANOS, RAINBOW];
export const BY_ID = Object.fromEntries(ALL.map(t => [t.id, t]));

const dayNo = d => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);
const stepOf = n => { const m = /^([A-G])([#b]*)(-?\d)$/.exec(n || ''); return m ? 'CDEFGAB'.indexOf(m[1]) + 7 * +m[3] : null; };
const semi = n => { const m = /^([A-G])([#b]*)(-?\d)$/.exec(n || ''); return m ? [0, 2, 4, 5, 7, 9, 11]['CDEFGAB'.indexOf(m[1])] + [...m[2]].reduce((s, c) => s + (c === '#' ? 1 : -1), 0) + 12 * +m[3] : null; };
const inc = (m, k, v = 1) => m.set(k, (m.get(k) || 0) + v);
const count = (m, f) => [...m.values()].filter(f).length;
const deviceOf = id => (String(id || '').split('-')[1] || '');
const C3 = 7 * 3, G5 = 7 * 5 + 4;
const LEVELS = ['intermediate', 'advanced', 'expert'];

/* 記録などから、実績ごとのいまの数を出す
 * ctx: { vis: 来た日, letters: 読んだ週のおたよりの数, wear: 服の数, garden: 庭の物の数, gifts: 季節のおくり物の数, bought: 買った数, level, questDays, questBest } */
export function measure(answers, ctx = {}) {
  const list = answers.filter(a => a && a.v !== 'fail' && a.d);
  const day = new Map(), okDay = new Map(), tDay = new Map(), bDay = new Map(), lettersDay = new Map(), months = new Map(), weeks = new Map(), weekSum = new Map();
  const morning = new Set(), night = new Set(), snack = new Set(), dinner = new Set(), lunch = new Set(), hours = new Set(), dayKinds = new Map(), kinds = new Set(), keys = new Set(), lv = new Map(), groups = new Map();
  const c = { ok: 0, ng: 0, treble: 0, bass: 0, voice: 0, grand: 0, ks: 0, weak: 0, low: 0, high: 0, fast: 0, quick: 0, dual: 0, acc: 0 };
  for (const a of list) {
    inc(day, a.d);
    const h = new Date(a.t || 0).getHours();
    if (a.t) { if (h >= 5 && h < 10) morning.add(a.d); if (h >= 20 || h < 3) night.add(a.d); if (h >= 14 && h < 17) snack.add(a.d); if (h >= 17 && h < 20) dinner.add(a.d); if (h >= 11 && h < 14) lunch.add(a.d); hours.add(h); }
    const ear = a.c === 'ear' || a.m === 'hear';
    if (a.c === 'treble') inc(tDay, a.d);
    if (a.c === 'bass') inc(bDay, a.d);
    const ks = [ear ? 'ear' : a.l === 'grand' ? 'grand' : a.c === 'treble' || a.c === 'bass' ? a.c : null, a.qt, a.i === 'voice' ? 'voice' : null, a.lv === 'weak' ? 'weak' : null, a.du ? 'dual' : null].filter(Boolean);
    const dk = dayKinds.get(a.d) || new Set(); dayKinds.set(a.d, dk);
    for (const k of ks) { kinds.add(k); dk.add(k); }
    if (a.qt) { const k = a.qt + ':' + a.qg; const g = groups.get(k) || { qt: a.qt, n: 0, ng: 0 }; g.n++; if (!a.ok) g.ng++; groups.set(k, g); }
    if (!a.ok) { c.ng++; continue; }
    c.ok++; inc(okDay, a.d);
    const st = stepOf(a.n);
    if (ear) { /* 音を聴く練習は、譜表の数には入れない */ } else if (a.c === 'treble') c.treble++; else if (a.c === 'bass') c.bass++;
    if (a.i === 'voice') c.voice++;
    if (a.l === 'grand') c.grand++;
    if (a.ks) c.ks++;
    if (a.lv === 'weak') c.weak++; else inc(lv, a.lv);
    if (a.du) c.dual++;
    if (a.sh || /[#b]/.test(a.n || '')) c.acc++;
    if (a.ms > 0 && a.ms <= 2000) c.fast++;
    if (a.ms > 0 && a.ms <= 1000) c.quick++;
    if (st !== null) { if (st <= C3) c.low++; if (st >= G5) c.high++; keys.add(semi(a.n)); const s = lettersDay.get(a.d) || new Set(); s.add(st % 7); lettersDay.set(a.d, s); }
  }
  const days = [...day.keys()].sort();
  let streak = 0, run = 0, weekend = 0, more = 0, prev = null, prevCount = 0, best = 0, bestMonth = '', records = 0;
  for (const d of days) {
    const n = dayNo(d);
    run = prev !== null && n - prev === 1 ? run + 1 : 1;
    if (prev !== null && n - prev === 1 && day.get(d) > prevCount) more++;
    streak = Math.max(streak, run); prev = n; prevCount = day.get(d);
    inc(months, d.slice(0, 7)); inc(weeks, Math.floor((n + 3) / 7)); inc(weekSum, Math.floor((n + 3) / 7), day.get(d));   // 月曜はじまりの週
    // 1日の正解数の、その月の自己ベスト。月ごとに新しく始まるので、多い日が1日あっても行きづまらない
    if (d.slice(0, 7) !== bestMonth) { bestMonth = d.slice(0, 7); best = 0; }
    const ok = okDay.get(d) || 0;
    if (ok > best) { if (best) records++; best = ok; }
    if ((n + 3) % 7 >= 5) weekend++;
  }
  const s = sequences(list);
  const both = days.filter(d => (tDay.get(d) || 0) >= 10 && (bDay.get(d) || 0) >= 10).length;
  const G = [...groups.values()];
  const early = new Set(days.filter(d => +d.slice(8, 10) <= 3).map(d => d.slice(0, 7))).size;
  const span = days.length > 1 ? dayNo(days[days.length - 1]) - dayNo(days[0]) : 0;
  return {
    flame: streak, mic: days.length, salt: new Set(ctx.vis || []).size, don: count(day, n => n >= 30), flag: count(weeks, n => n >= 5), tambourine: count(months, n => n >= 15), pot: count(weekSum, n => n >= 100), sunrise: morning.size, chopper: s.thrice, bottle: s.long15,
    bigstar: c.ok, winkheart: count(okDay, n => n >= 30), film: s.runs20, manga: ctx.letters || 0, shinai: s.sharp, ogi: s.jumps, record: records, wings: s.firstTen, cat: hours.size, spray: s.cleaned,
    cup: c.treble, goggles: c.bass, bubble: c.voice, speaker: G.filter(g => g.qt === 'chd' && g.n >= 3).length, book: c.grand, pad: kinds.size, car: keys.size, globe: c.ks, hamburg: dinner.size, race: s.race,
    firstaid: c.weak, balance: both, telescope: night.size, jacket: ctx.wear || 0, pan: ctx.level || 1, lownote: c.low, bandage: s.fixed, hangul: s.solid, tomato: early, whitetee: more,
    ballet: ctx.questDays || 0, sunflower: ctx.questBest || 0, giraffe: c.high, bento: weekend, pochi: ctx.gifts || 0, chicks: ctx.garden || 0, lyric: G.filter(g => g.qt === 'mel' && g.n >= 4).length, pudding: snack.size, ramen: count(dayKinds, x => x.size >= 3), dolphin: s.rescue,
    baseball: s.combo, koma: G.filter(g => g.qt === 'mel' && g.n >= 4 && !g.ng).length, harisen: c.ng, headset: c.fast, clapper: LEVELS.filter(k => (lv.get(k) || 0) >= 30).length, harmony: c.dual, cassette: s.fast5, zabuton: s.ten, poker: s.hand, sushi: c.quick,
    sneaker: list.length, camera: months.size, dumbbell: Math.max(0, ...day.values()), mill: s.runs10, sauna: s.twice, tidybox: count(lettersDay, x => x.size >= 7), mirrorball: c.acc, shopbag: ctx.bought || 0, delivery: lunch.size, tv: span,
  };
}

/* 順番が大事な実績。端末ごとに分けて数える（別の端末の記録が間にはさまっても、数がこわれないように） */
function sequences(list) {
  const out = { combo: 0, ten: 0, fast5: 0, sharp: 0, jumps: 0, runs10: 0, runs20: 0, fixed: 0, solid: 0, firstTen: 0, twice: 0, hand: 0, thrice: 0, long15: 0, cleaned: 0, race: 0, rescue: 0 };
  const byDev = new Map();
  for (const a of list) { const k = deviceOf(a.id); (byDev.get(k) || byDev.set(k, []).get(k)).push(a); }
  const solid = new Set(), first = new Set(), twice = new Set(), thrice = new Set(), cleaned = new Set();
  for (const L of byDev.values()) {
    L.sort((a, b) => (a.t || 0) - (b.t || 0));
    let combo = 0, fast = 0, run = 0, prev = null, win = [], hand = [], lap = [], start = 0, counted = false, slips = 0, sitting = 1, dirty = new Set(), slipDay = 0;
    const missed = new Set(), noteRun = new Map(), head = new Map();
    for (const a of L) {
      const gap = prev ? (a.t || 0) - (prev.t || 0) : Infinity;
      combo = a.ok ? combo + 1 : 0; out.combo = Math.max(out.combo, combo);
      if (combo && combo % 10 === 0) out.ten++;
      fast = a.ok && a.ms > 0 && a.ms <= 2000 ? fast + 1 : 0;
      if (fast === 5) { out.fast5++; fast = 0; }
      // ちがう音を5枚：同じ音が来たら、その音のつぎから集め直す
      if (!a.ok || !a.n) hand = [];
      else { const k = hand.indexOf(a.n); if (k >= 0) hand = hand.slice(k + 1); hand.push(a.n); if (hand.length === 5) { out.hand++; hand = []; } }
      run = gap <= 5 * 60e3 ? run + 1 : 1;
      if (run === 10) out.runs10++;
      if (run === 20) out.runs20++;
      if (run === 1) { start = a.t || 0; counted = false; }
      if (!counted && (a.t || 0) - start >= 15 * 60e3) { out.long15++; counted = true; }
      // 1日に何回に分けたか（30分以上あいたら、次の回）と、その日にまちがえた音のうち、まだ直していない音
      if (!prev || prev.d !== a.d) { sitting = 1; dirty = new Set(); slipDay = 0; } else if (gap >= 30 * 60e3) { sitting++; if (sitting >= 3) thrice.add(a.d); }
      if (a.ok) { if (dirty.delete(a.c + ':' + a.n) && !dirty.size && slipDay >= 3) cleaned.add(a.d); } else { dirty.add(a.c + ':' + a.n); slipDay++; }
      if (a.ok) { if (slips >= 2) out.rescue++; slips = 0; } else slips++;
      if (run === 1) lap = [];
      lap.push(a); if (lap.length > 20) lap.shift();
      if (lap.length === 20 && lap.every(x => x.ms > 0) && lap.filter(x => x.ok).length >= 18 && lap.reduce((x, y) => x + y.ms, 0) <= 40000) { out.race++; lap = []; }
      win.push(a.ok ? 1 : 0); if (win.length > 20) win.shift();
      if (win.length === 20 && win.reduce((x, y) => x + y, 0) >= 19) { out.sharp++; win = []; }
      if (prev && a.ok && gap <= 60e3 && !a.qt && !prev.qt && a.n && prev.n && Math.abs(stepOf(a.n) - stepOf(prev.n)) >= 4) out.jumps++;
      if (prev && prev.d === a.d && gap >= 3 * 3600e3) twice.add(a.d);
      const k = a.c + ':' + a.n;
      if (a.ok) { if (missed.delete(k)) out.fixed++; } else missed.add(k);
      const r = a.ok ? (noteRun.get(k) || 0) + 1 : 0; noteRun.set(k, r); if (r >= 8) solid.add(k);
      const h = head.get(a.d) || { n: 0, ok: 0 }; if (h.n < 10) { h.n++; if (a.ok) h.ok++; if (h.ok === 10) first.add(a.d); } head.set(a.d, h);
      prev = a;
    }
  }
  out.solid = solid.size; out.firstTen = first.size; out.twice = twice.size; out.thrice = thrice.size; out.cleaned = cleaned.size;
  return out;
}

export const tierOf = (t, v) => t.tiers.filter(x => v >= x).length;

/* 全部のトロフィーの、いまのようす { id: { tier, value, next, ratio, dates } }
 * next は次の段階の数（金なら null）。ratio は次までの進みぐあい（0〜1） */
export function statusOf(m, saved = {}, { all = false } = {}) {
  const st = {};
  for (const t of TROPHIES) {
    const v = m[t.id] || 0, dates = saved[t.id] || [];
    const tier = all ? 3 : Math.max(tierOf(t, v), dates.length);
    const next = tier < 3 ? t.tiers[tier] : null;
    st[t.id] = { tier, value: v, next, ratio: next ? Math.min(1, v / next) : 1, dates };
  }
  const group = (id, members) => {
    const dates = saved[id] || [], tier = all ? 3 : Math.max(Math.min(...members.map(x => st[x].tier)), dates.length);
    const value = members.filter(x => st[x].tier > tier).length;
    st[id] = { tier, value: tier >= 3 ? members.length : value, next: tier < 3 ? members.length : null, ratio: tier < 3 ? value / members.length : 1, dates };
  };
  for (const r of ROOMS) group('piano-' + r.id, TROPHIES.filter(t => t.room === r.id).map(t => t.id));
  group(RAINBOW.id, PIANOS.map(p => p.id));
  return st;
}

export const noteFor = (id, tier) => (id === RAINBOW.id ? NOTES.rainbow : BY_ID[id].piano ? NOTES.piano : NOTES.trophy)[tier - 1];

/* 新しく取った段階を記録に足す。返すのは { saved: 新しい記録, news: [{ id, tier, notes }] }（なければ news は空） */
export function award(status, saved = {}, day) {
  const out = Object.assign({}, saved), news = [];
  for (const t of ALL) {
    const have = (saved[t.id] || []).length, now = status[t.id].tier;
    if (now <= have) continue;
    out[t.id] = [...(saved[t.id] || [])];
    for (let k = have + 1; k <= now; k++) { out[t.id].push(day); news.push({ id: t.id, tier: k, notes: noteFor(t.id, k) }); }
  }
  return { saved: out, news };
}

/* 取ったトロフィーの分の、音符の通帳（notes.js）の行。settings.led = rows.reduce((l, [k, n]) => grant(l, k, n), led)
 * 行の名前が同じなら grant が二重に書かないので、何度呼んでもよい */
export function ledgerRows(saved = {}) {
  return Object.entries(saved).flatMap(([id, ds]) => (BY_ID[id] ? ds.slice(0, 3).map((d, i) => [`tr:${id}:${i + 1}`, noteFor(id, i + 1)]) : []));
}

/* 同期：どちらの端末で取った段階も残し、日付は早い方 */
export function mergeTrophies(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
    const x = (a || {})[id] || [], y = (b || {})[id] || [];
    out[id] = Array.from({ length: Math.max(x.length, y.length) }, (_, i) => (!x[i] ? y[i] : !y[i] ? x[i] : x[i] < y[i] ? x[i] : y[i]));
  }
  return out;
}

/* もうすぐ取れるもの（進みぐあいの大きい順） */
export function nextUp(status, n = 3) {
  return TROPHIES.filter(t => status[t.id].next).sort((a, b) => status[b.id].ratio - status[a.id].ratio || status[a.id].tier - status[b.id].tier).slice(0, n).map(t => t.id);
}
export function summary(status) {
  const T1 = ALL.filter(t => status[t.id].tier > 0).length;
  return { got: T1, total: ALL.length, tiers: ALL.reduce((s, t) => s + status[t.id].tier, 0), maxTiers: ALL.length * 3 };
}
export const goalText = (t, tier) => t.goal.replace('{n}', t.piano ? ['', '木', '銀', '金'][Math.min(3, tier)] : String(t.tiers[Math.min(3, tier) - 1]));
