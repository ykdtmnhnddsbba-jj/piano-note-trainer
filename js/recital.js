/* 発表会のきまり（画面に依存しない。test/recital.test.mjs で検証）
 *
 * 週の発表会：小さなステージ。金曜から次の火曜まで開く。その週（月〜日）に読んだ音でできた、10音の1曲
 * 月の発表会：大きなホール。次の月の1日から10日まで開く。その月に読んだ音でできた3曲。賞状に月のまとめが残る
 * 開いていない日は、同じ曲の作り方でリハーサルができる（賞状とごほうびはない）
 *
 * - 点数で落とさない。さいごまで弾いたら成功。のびた所を必ず1つは伝え、下がった数字のことは言わない
 * - 出なかった回は何もへらず、アルバムにも出さない
 * - 弾いた問題は、ふだんの練習の記録に1回だけ入る（lv='stage', rc=会の名前）。発表会のごほうびは、通帳の a:rc:会の名前 の1行
 * - 記録 settings.recitals = { 会の名前: {…} }。会の名前は 'w:月曜の日付' か 'm:YYYY-MM' で、公開したら変えない。
 *   同期はどちらの端末の分も残し、同じ会を2台で弾いたら先の方。ごほうびも、通帳の行の名前が同じなので1回 */
import { parseNote, toId, diatonicIndex, midiOf, fullName, staffStep } from './theory.js?v=202612231009';
import { addDays, weekStart, weekLabel } from './letter.js?v=202612231009';
import { decorate, fixBarAccidentals } from './quiz.js?v=202612231009';

export const REWARD = { w: 50, m: 150 };
export const WEEK_NOTES = 10;
export const MONTH_CLOSE = 10;       // 月の発表会は、次の月のこの日まで
const p2 = x => String(x).padStart(2, '0');
const DOW = '日月火水木金土';
export const kindOf = key => key[0];
export const dayLabel = d => `${+d.slice(5, 7)}月${+d.slice(8, 10)}日（${DOW[new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay()]}）`;
const addMonth = (ym, n) => { const t = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + n; return `${Math.floor(t / 12)}-${p2(t % 12 + 1)}`; };

/* 会 { key, kind, start, end（もとになる練習の期間）, from, to（弾ける日）, month（飾りの月 1〜12）, name, term } */
export function eventOf(key) {
  const kind = kindOf(key), id = key.slice(2);
  if (kind === 'w') return { key, kind, start: id, end: addDays(id, 6), from: addDays(id, 4), to: addDays(id, 8), month: +addDays(id, 3).slice(5, 7), name: '週の発表会', term: weekLabel(id) };
  const next = addMonth(id, 1), m = +id.slice(5, 7);
  return { key, kind, start: `${id}-01`, end: addDays(`${next}-01`, -1), from: `${next}-01`, to: `${next}-${p2(MONTH_CLOSE)}`, month: m, name: `${m}月の発表会`, term: `${+id.slice(0, 4)}年${m}月` };
}
/* きょう弾ける会（なければ null） */
export function openEvent(kind, today) {
  const keys = kind === 'w' ? [weekStart(today), addDays(weekStart(today), -7)].map(d => 'w:' + d) : ['m:' + addMonth(today, -1)];
  return keys.map(eventOf).find(e => today >= e.from && today <= e.to) || null;
}
/* いまの週・いまの月の会（これから開く会。リハーサルはこの会の音で） */
export const nextEvent = (kind, today) => eventOf(kind === 'w' ? 'w:' + weekStart(today) : 'm:' + today.slice(0, 7));

/* ---------- 曲を作る ---------- */
/* 同じ種からは、いつも同じ並び */
export function seeded(text) {
  let h = 2166136261;
  for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const HEADS = [null, ['お正月の', 'つばきの', 'はつゆめの'], ['うめの花の', 'こな雪の', '冬の星の'], ['春風の', 'チューリップの', 'ひだまりの'], ['さくらの', '花びらの', '春の朝の'], ['四つ葉の', '若葉の', 'そよ風の'], ['雨つぶの', 'あじさいの', '虹の'],
  ['星まつりの', '夏の夜の', '天の川の'], ['ひまわりの', '夏休みの', '海風の'], ['お月見の', 'ききょうの', '秋の虫の'], ['コスモスの', '夕やけの', '木の実の'], ['もみじの', 'いちょうの', '落ち葉の'], ['雪の日の', '星空の', 'だんろの']];
const FORMS = ['ワルツ', 'メヌエット', 'ポルカ', '子守歌', '行進曲', 'ノクターン', '小さな歌'];
export function titlesOf(key) {
  const e = eventOf(key), rng = seeded('title:' + key), pick = l => l.splice(Math.floor(rng() * l.length), 1)[0];
  const h = [...HEADS[e.month]], f = [...FORMS];
  return Array.from({ length: e.kind === 'w' ? 1 : 3 }, () => pick(h) + pick(f));
}

const valid = answers => answers.filter(a => a && a.v !== 'fail' && a.d && a.n);
const within = (list, a, b) => list.filter(x => x.d >= a && x.d <= b);
const staffClef = a => (a.c === 'treble' || a.c === 'bass' ? a.c : midiOf(parseNote(a.n)) >= 60 ? 'treble' : 'bass');   // 音だけの練習は、高さで譜表に分ける
const keyFor = a => staffClef(a) + ':' + a.n;
const isStaff = a => a.c === 'treble' || a.c === 'bass';
const readable = p => { const s = staffStep(p.note, p.clef); return s >= -9 && s <= 17; };   // 加線が多すぎる音は、曲に入れない

/* 曲に使う音 { key, clef, note, n, ng, fam（よく読めている） }。その期間の音 → 足りなければ前4週 → 前の全部 → 初級の音 */
export function materialOf(answers, start, end, fallback = []) {
  const out = new Map(), all = valid(answers);
  const add = (list, old) => {
    for (const a of list) {
      let p; try { p = { key: keyFor(a), clef: staffClef(a), note: parseNote(a.n) }; } catch { continue; }
      if (!readable(p)) continue;
      const s = out.get(p.key) || { ...p, n: 0, ng: 0, old };
      s.n++; if (!a.ok) s.ng++;
      out.set(p.key, s);
    }
  };
  add(within(all, start, end), false);
  const steps = [() => add(within(all, addDays(start, -28), addDays(start, -1)), true), () => add(all.filter(a => a.d < start), true),
    () => { for (const f of fallback) { const key = f.clef + ':' + toId(f.note); if (!out.has(key)) out.set(key, { key, clef: f.clef, note: f.note, n: 0, ng: 0, old: true }); } }];
  for (const s of steps) if (out.size < 5) s();
  return [...out.values()].map(s => ({ ...s, fam: s.n > 0 && s.ng / s.n <= 0.25 })).sort((a, b) => midiOf(a.note) - midiOf(b.note));
}

const STEP_W = [0, 48, 26, 14, 8, 4];
/* 音の並び：となりの音へ進むのを中心に、ときどきとぶ。最後はドかソかミで終わる。focus の音をなるべく入れる */
export function tune(list, len, rng, focus = new Set()) {
  if (list.length <= 1) return Array.from({ length: len }, () => list[0]);
  const home = i => [0, 4, 2].indexOf(list[i].note.acc ? 9 : list[i].note.letter);
  let best = null, top = -Infinity;
  for (let k = 0; k < 60; k++) {
    let i = Math.floor(rng() * list.length), prev = 0;
    const idx = [i];
    while (idx.length < len) {
      const ws = list.map((_, j) => { const d = Math.abs(j - i); return j === i ? 0 : (STEP_W[d] || 1) * (focus.has(list[j].key) && !idx.includes(j) ? 2.4 : 1) * (Math.abs(prev) >= 3 && Math.sign(j - i) === Math.sign(prev) ? 0.2 : 1); });
      let r = rng() * ws.reduce((a, b) => a + b, 0), j = ws.findIndex(w => (r -= w) < 0);
      if (j < 0) j = i ? i - 1 : 1;
      prev = j - i; i = j; idx.push(i);
    }
    let score = new Set(idx).size * 1.2 + [...new Set(idx)].filter(j => focus.has(list[j].key)).length * 1.6;
    for (let q = 1; q < len; q++) score -= Math.max(0, Math.abs(diatonicIndex(list[idx[q]].note) - diatonicIndex(list[idx[q - 1]].note)) - 3) * 0.7;
    for (let q = 2; q < len; q++) if (idx[q] === idx[q - 2]) score -= 0.8;
    score += [3, 2, 1.6][home(idx[len - 1])] || 0; score += home(idx[0]) >= 0 ? 1 : 0;
    if (score > top) { top = score; best = idx; }
  }
  return best.map(i => list[i]);
}
const PLAIN = { accidentals: 'none' };
const single = p => ({ ks: 'C', parts: [{ ...decorate(p, PLAIN, 'C'), src: p }] });
function phrase(ps) {
  const parts = ps.map(p => ({ ...decorate(p, PLAIN, 'C'), src: p }));
  parts[parts.length - 1].dur = 'h';
  fixBarAccidentals(parts);
  return { ks: 'C', type: 'melody', parts };
}
/* 右手（ト音）と左手（ヘ音）の両方を読んでいるなら、前半と後半で分ける。どちらかだけなら、その1つで */
function hands(list, len) {
  const t = list.filter(p => p.clef === 'treble'), b = list.filter(p => p.clef === 'bass');
  if (t.length >= 3 && b.length >= 3) { const h = Math.ceil(len / 2); return [[t, h], [b, len - h]]; }
  return [[t.length >= b.length ? t : b, len]];
}

/* その会のプログラム { key, kind, month, titles, sections: [{ name, title, questions }], questions, pool, score, notes, from: 'none'|'few'|'normal' } */
export function programOf(answers, key, { fallback = [], upTo = '' } = {}) {
  const e = eventOf(key), end = upTo && upTo < e.end ? upTo : e.end;
  const list = materialOf(answers, e.start, end, fallback), rng = seeded(key + ':' + list.map(p => p.key).join());
  const cur = within(valid(answers), e.start, end);
  const focus = new Set(list.filter(p => !p.old && (!p.fam || grownKeys(answers, e).has(p.key))).map(p => p.key));
  const run = (l, len, f) => hands(l, len).flatMap(([h, n]) => tune(h, n, rng, f));
  const titles = titlesOf(key), sections = [];
  if (e.kind === 'w') sections.push({ name: '', title: titles[0], questions: run(list, WEEK_NOTES, focus).map(single) });
  else {
    const easy = list.filter(p => p.fam), hard = list.filter(p => focus.has(p.key));
    sections.push({ name: '第1部 なじみの音', title: titles[0], questions: run(easy.length >= 4 ? easy : list, 6, new Set()).map(single) });
    sections.push({ name: '第2部 がんばった音', title: titles[1], questions: run(hard.length >= 4 ? hard : list, 6, focus).map(single) });
    const h = hands(list, 8), four = h.length === 2 ? h.map(([l]) => l) : [h[0][0], h[0][0]];
    sections.push({ name: '第3部 フィナーレ', title: titles[2], questions: four.map(l => phrase(tune(l, 4, rng, focus))) });
  }
  const questions = sections.flatMap((s, i) => s.questions.map(q => ({ ...q, section: i })));
  const pool = [...new Map(questions.flatMap(q => q.parts).map(p => [p.src.key, { clef: p.src.clef, note: p.src.note, key: p.src.key }])).values()];
  const clefs = new Set(pool.map(p => p.clef));
  return { key, kind: e.kind, month: e.month, titles, sections, questions, pool, score: clefs.size > 1 ? 'grand' : [...clefs][0], notes: questions.reduce((n, q) => n + q.parts.length, 0), from: !cur.length ? 'none' : cur.length < 20 ? 'few' : 'normal' };
}
export const seqOf = program => program.questions.flatMap(q => q.parts).map(p => toId(p.note)).join(' ');
/* 曲として鳴らす時の間 [MIDI, はじまり(ms), 長さ(ms)]。4つごとに少しのばし、最後は長く */
export function scoreOf(seq, beat = 380) {
  const ns = String(seq || '').split(' ').filter(Boolean); let t = 0;
  return ns.map((n, i) => { const len = i === ns.length - 1 ? 4 : i % 4 === 3 ? 2 : 1, at = t; t += len * beat; let m = 60; try { m = midiOf(parseNote(n)); } catch { /* よめない音は中央のド */ } return [m, at, len * beat]; });
}

/* ---------- のびた所とまとめ ---------- */
const rate = l => (l.length ? l.filter(a => a.ok).length / l.length : 0);
const group = l => { const m = new Map(); for (const a of l) { const k = a.c + ':' + a.n; (m.get(k) || m.set(k, []).get(k)).push(a); } return m; };
const timed = l => l.filter(a => a.ok && a.i !== 'voice' && a.ms > 0 && a.ms < 15000).map(a => a.ms);
const mean = l => l.reduce((s, x) => s + x, 0) / l.length;
const pct = x => Math.round(x * 100);
const sec = ms => (ms / 1000).toFixed(1);
/* くらべる前の期間：前の週・前の月。記録がなければ、それより前の全部 */
function before(all, e) {
  const prev = e.kind === 'w' ? within(all, addDays(e.start, -7), addDays(e.start, -1)) : within(all, `${addMonth(e.start, -1)}-01`, addDays(e.start, -1));
  return prev.length >= 10 ? prev : all.filter(a => a.d < e.start);
}
function grownKeys(answers, e) { return new Set(grown(valid(answers), e).map(g => g.key)); }
function grown(all, e) {
  const now = group(within(all, e.start, e.end)), old = group(before(all, e)), out = [];
  for (const [key, l] of now) { const b = old.get(key); if (!b || l.length < 4 || b.length < 4) continue; const x = pct(rate(b)), y = pct(rate(l)); if (y - x >= 10 && y >= 60) out.push({ key, x, y }); }
  return out.sort((p, q) => (q.y - q.x) - (p.y - p.x));
}
const CLEF = { treble: 'ト音の', bass: 'ヘ音の', ear: '聴いて ' };
export function noteName(key, style = 'solfege') { const [c, n] = key.split(':'); try { return (CLEF[c] || '') + fullName(parseNote(n), style); } catch { return n; } }

/* のびた所（文の配列。大事な順。必ず1つ以上）。perf = 発表会で答えた記録の id */
export function growthOf(answers, key, perfIds = new Set(), { style = 'solfege', max = 3 } = {}) {
  const e = eventOf(key), all = valid(answers), perf = all.filter(a => perfIds.has(a.id)), rest = all.filter(a => !perfIds.has(a.id));
  const cur = within(rest, e.start, e.end), old = rest.filter(a => a.d < e.start), prev = before(rest, e), out = [], N = k => noteName(k, style);
  if (!cur.length) out.push(rest.length ? 'ひと休みのあとでも、おぼえていた音で弾けた' : 'はじめてのステージで、さいごまで弾けた');
  const g = grown(rest, e)[0];
  if (g) out.push(`${N(g.key)}の正解率 ${g.x}% → ${g.y}%`);
  // 同じ音どうしで、読む速さをくらべる
  const a = group(cur), b = group(prev), x = [], y = [];
  for (const [k, l] of a) { const o = timed(b.get(k) || []), c = timed(l); if (o.length >= 2 && c.length >= 2) { x.push(mean(o)); y.push(mean(c)); } }
  if (x.length >= 3 && mean(x) - mean(y) >= 100 && sec(mean(x)) !== sec(mean(y))) out.push(`1音を読む時間 ${sec(mean(x))}秒 → ${sec(mean(y))}秒`);
  if (cur.length >= 20 && prev.length >= 20 && pct(rate(cur)) - pct(rate(prev)) >= 2) out.push(`ぜんぶの正解率 ${pct(rate(prev))}% → ${pct(rate(cur))}%`);
  const knew = new Set(old.filter(q => q.ok).map(q => q.c + ':' + q.n)), fresh = [...a].filter(([k, l]) => !knew.has(k) && l.some(q => q.ok));
  if (fresh.length) out.push(fresh.length === 1 ? `${N(fresh[0][0])}が、はじめて読めた` : `はじめて読めた音が ${fresh.length}つ`);
  // まちがえたあと、最後に会った時は読めた音
  const fixed = [...group([...cur, ...perf.filter(q => q.d > e.end || !cur.includes(q))])].filter(([k, l]) => a.has(k) && l.some(q => !q.ok) && l[l.length - 1].ok);
  if (fixed.length) out.push(fixed.length === 1 ? `まちがえた${N(fixed[0][0])}を、あとで正しく読めた` : `まちがえた音のうち ${fixed.length}つを、あとで正しく読めた`);
  if (prev.length && cur.length - prev.length >= 5 && prev.every(q => q.d >= (e.kind === 'w' ? addDays(e.start, -7) : `${addMonth(e.start, -1)}-01`))) out.push(`前の${e.kind === 'w' ? '週' : '月'}より ${cur.length - prev.length}問多く読んだ`);
  let run = 0, best = 0; for (const q of perf) { run = q.ok ? run + 1 : 0; best = Math.max(best, run); }
  if (best >= 4) out.push(`本番で ${best}つ続けて正しく読めた`);
  out.push(`これまでに読んだ音が ${all.length}問になった`);   // いつでも言える、ふえていくだけの数
  return out.slice(0, max);
}

/* その日までに「読める」音の数：3回以上出て、最近5回のうち8割以上読めた音 */
export function readableCount(answers, end) {
  let n = 0;
  for (const l of group(valid(answers).filter(a => a.d <= end && isStaff(a))).values()) { const last = l.slice(-5); if (last.length >= 3 && rate(last) >= 0.8) n++; }
  return n;
}
/* 月のまとめの数字。up は、ふえた分（ふえていない時は 0。へったことは伝えない） */
export function summaryOf(answers, key, perfIds = new Set()) {
  const e = eventOf(key), all = valid(answers).filter(a => !perfIds.has(a.id)), cur = within(all, e.start, e.end), t = timed(cur);
  const read = readableCount(all, e.end), was = readableCount(all, addDays(e.start, -1));
  return { days: new Set(cur.map(a => a.d)).size, total: cur.length, rate: cur.length ? pct(rate(cur)) : null, ms: t.length ? Math.round(mean(t)) : null, read, up: Math.max(0, read - was) };
}

/* ---------- 記録 ---------- */
export function recordOf(program, answers, perfIds, { day, now = Date.now(), wear = {}, style } = {}) {
  const perf = valid(answers).filter(a => perfIds.has(a.id));
  return { d: day, t: now, title: program.titles, seq: seqOf(program), n: perf.length, ok: perf.filter(a => a.ok).length, wear: { ...wear }, gain: growthOf(answers, program.key, perfIds, { style, max: program.kind === 'w' ? 2 : 3 }), sum: summaryOf(answers, program.key, perfIds) };
}
/* 会の記録を足す（もうあれば、そのまま） */
export const addRecord = (saved, key, rec) => (saved && saved[key] ? saved : { ...(saved || {}), [key]: rec });
/* 通帳の行 [名前, 音符]。notes.js の grant で書く（同じ名前は1回だけ） */
export const ledgerRows = (saved = {}) => Object.keys(saved || {}).filter(k => /^[wm]:/.test(k)).map(k => ['rc:' + k, REWARD[kindOf(k)]]);
export function mergeRecitals(a = {}, b = {}) {
  const out = { ...(a || {}) };
  for (const [k, r] of Object.entries(b || {})) if (r && (!out[k] || (r.t || 0) < (out[k].t || 0))) out[k] = r;
  return out;
}
/* アルバムの並び（新しい会から。月の賞状と週のカードを分けて） */
export function albumOf(saved = {}) {
  const keys = Object.keys(saved || {}).filter(k => /^w:\d{4}-\d\d-\d\d$|^m:\d{4}-\d\d$/.test(k)).sort().reverse();
  return { m: keys.filter(k => k[0] === 'm'), w: keys.filter(k => k[0] === 'w') };
}
