/* 成績の集計（画面に依存しない。test/stats.test.mjs で検証） */
import { naturalRange, toId, parseNote, midiOf } from './theory.js?v=202612191428';
import { addDays, localDate } from './store.js?v=202612191428';
import { noteStats } from './quiz.js?v=202612191428';

const valid = list => list.filter(a => a.v !== 'fail');

export function overall(answers) {
  const v = valid(answers);
  const ok = v.filter(a => a.ok).length;
  const t = v.filter(a => a.ok && a.i !== 'voice').map(a => a.ms);
  return {
    total: v.length,
    correct: ok,
    rate: v.length ? ok / v.length : null,
    avgMs: t.length ? t.reduce((s, x) => s + x, 0) / t.length : null,
  };
}

/* 直近 n 日の日別（古い順）：問題数・正解率・平均時間 */
export function daily(answers, n = 14, today = localDate()) {
  const out = [];
  const by = new Map();
  for (const a of valid(answers)) {
    let d = by.get(a.d);
    if (!d) by.set(a.d, (d = []));
    d.push(a);
  }
  for (let i = n - 1; i >= 0; i--) {
    const day = addDays(today, -i);
    const list = by.get(day) || [];
    const o = overall(list);
    out.push({ day, count: list.length, rate: o.rate, avgMs: o.avgMs });
  }
  return out;
}

export const MODE_LABELS = { see: '楽譜を見て', hear: '音を聴いて', both: '楽譜と音', voice: '声で答える' };

export function byMode(answers) {
  const out = [];
  for (const m of Object.keys(MODE_LABELS)) {
    const list = answers.filter(a => (a.m || 'see') === m);
    if (!list.length) continue;
    out.push({ mode: m, label: MODE_LABELS[m], ...overall(list) });
  }
  return out;
}

export function voiceRate(answers) {
  const v = answers.filter(a => a.i === 'voice');
  return v.length ? v.filter(a => a.v !== 'fail').length / v.length : null;
}

/* 88鍵の習熟マップ（白鍵52本）。楽譜・音のどちらで出た音もまとめて、音の高さごとに集計 */
export function keyMastery(answers) {
  const by = new Map();
  for (const a of valid(answers)) {
    if (!a.n) continue;
    let s = by.get(a.n);
    if (!s) by.set(a.n, (s = []));
    s.push(a);
  }
  return naturalRange('A0', 'C8').map(n => {
    const id = toId(n);
    const list = by.get(id) || [];
    const last = list.slice(-8);
    const rate = last.length ? last.filter(a => a.ok).length / last.length : null;
    const times = last.filter(a => a.ok && a.i !== 'voice').map(a => a.ms);
    const avg = times.length ? times.reduce((s, x) => s + x, 0) / times.length : null;
    // 灯る条件：5回以上出て、直近8回の正解率90%以上、平均2.5秒未満（声だけの記録なら時間は問わない）
    const mastered = list.length >= 5 && rate >= 0.9 && (avg === null || avg < 2500);
    return { id, note: n, count: list.length, rate, avgMs: avg, mastered };
  });
}

/* 苦手克服で出題する音（clef:ID）。まちがいが多い・遅い順 */
export function weakKeys(answers, { clefs = ['treble', 'bass'], limit = 12 } = {}) {
  const stats = noteStats(answers);
  const arr = [];
  for (const [key, s] of stats) {
    const [clef] = key.split(':');
    if (!clefs.includes(clef) || s.count < 2) continue;
    const slow = s.avgMs == null ? 0 : Math.max(0, (s.avgMs - 2000) / 3000);
    const score = s.errRate * 2 + slow;
    if (score > 0.05) arr.push({ key, score });
  }
  arr.sort((a, b) => b.score - a.score);
  return arr.slice(0, limit).map(x => x.key);
}

export function weakRanking(answers, limit = 6) {
  const by = new Map();
  for (const a of valid(answers)) {
    const k = a.c + ':' + a.n;
    const s = by.get(k) || { c: a.c, n: a.n, tot: 0, ng: 0 };
    s.tot++; if (!a.ok) s.ng++;
    by.set(k, s);
  }
  return [...by.values()].filter(s => s.tot >= 3 && s.ng > 0)
    .sort((a, b) => b.ng / b.tot - a.ng / a.tot || b.tot - a.tot || midiOf(parseNote(a.n)) - midiOf(parseNote(b.n)))
    .slice(0, limit);
}
