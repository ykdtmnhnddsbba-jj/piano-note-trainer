/* 成績の集計（画面に依存しない。test/stats.test.mjs で検証） */
<<<<<<< HEAD
import { naturalRange, toId, parseNote, midiOf } from './theory.js?v=202612231009';
import { addDays, localDate } from './store.js?v=202612231009';
import { noteStats } from './quiz.js?v=202612231009';
=======
import { naturalRange, toId, parseNote, midiOf } from './theory.js?v=202612231009';
import { addDays, localDate } from './store.js?v=202612231009';
import { noteStats } from './quiz.js?v=202612231009';
>>>>>>> origin/main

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

/* 苦手な音がまだ2つないときの、かわりの音：keys（出題の範囲の音）から、読んだ回数の少ない順。同じ回数なら keys の並びのまま */
export function rareKeys(answers, keys, limit = 8) {
  const n = new Map();
  for (const a of answers) if (a.v !== 'fail' && a.c && a.n) n.set(a.c + ':' + a.n, (n.get(a.c + ':' + a.n) || 0) + 1);
  return keys.map((k, i) => [k, n.get(k) || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, limit).map(x => x[0]);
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

/* ===================== タイムアタック ===================== */

/* 練習の設定をまとめた文字列（自己ベストは同じ設定どうしで比べる） */
export function configKey(cfg) {
  const score = cfg.mode === 'hear' ? 'ear' : (cfg.level === 'advanced' ? 'grand' : cfg.score);
  return [cfg.mode === 'voice' ? 'see' : cfg.mode, score, cfg.level, cfg.accidentals || 'none', cfg.mode === 'hear' ? 0 : (cfg.keySig || 0), cfg.dual && score === 'grand' ? 1 : 0].join('|');
}

/* 1回ぶん（ta = 開始時刻のID）ごとの正解数を集計して、設定ごとの自己ベスト */
export function taRuns(answers) {
  const runs = new Map();
  for (const a of answers) {
    if (!a.ta) continue;
    let r = runs.get(a.ta);
    if (!r) runs.set(a.ta, (r = { id: a.ta, tk: a.tk, d: a.d, correct: 0, total: 0 }));
    if (a.v === 'fail') continue;
    r.total++;
    if (a.ok) r.correct++;
  }
  return [...runs.values()];
}

export function taBests(answers) {
  const best = new Map();
  for (const r of taRuns(answers)) {
    const b = best.get(r.tk);
    if (!b || r.correct > b.correct) best.set(r.tk, { ...r, runs: (b ? b.runs : 0) + 1 });
    else b.runs++;
  }
  return best;
}

/* ===================== 難易度のおすすめ ===================== */

export const LEVEL_ORDER = ['beginner', 'intermediate', 'advanced', 'expert'];
const LV_NAME = { beginner: '初級', intermediate: '中級', advanced: '上級', expert: '発展' };

/* いまの設定での最近の成績から、次の段階を提案する（押しつけない。提案だけ）
 * 戻り値：{ id, kind: 'up' | 'down' | 'weak', text, apply: { 設定の変更 } } か null */
export function recommend(answers, s, { need = 40 } = {}) {
  const ear = s.mode === 'hear';
  const grand = s.level === 'advanced' || s.score === 'grand';
  const since = s.recoSince || 0;
  const list = answers.filter(a => a.v !== 'fail' && !a.ta && (a.t || 0) >= since && a.lv === s.level && (a.m || 'see') !== 'hear' === !ear &&
    (ear ? a.c === 'ear' : grand ? a.l === 'grand' : a.c === s.score && a.l !== 'grand') &&
    (a.sh ? 1 : 0) <= ((s.accidentals || 'none') !== 'none' ? 1 : 0)).slice(-need);
  if (list.length < Math.min(30, need)) return null;
  const ok = list.filter(a => a.ok).length / list.length;
  const times = list.filter(a => a.ok && a.i !== 'voice' && a.i !== 'midi').map(a => a.ms);
  const avg = times.length ? times.reduce((x, y) => x + y, 0) / times.length : null;
  const pct = Math.round(ok * 100);
  const idx = LEVEL_ORDER.indexOf(s.level);
  if (list.length >= need && ok >= 0.92 && (avg === null || avg <= 2200)) {
    const head = `最近の${list.length}問は正解率${pct}%${avg ? `・平均${(avg / 1000).toFixed(1)}秒` : ''}。`;
    if (idx >= 0 && idx < LEVEL_ORDER.length - 1) {
      const next = LEVEL_ORDER[idx + 1];
      const apply = { level: next };
      if (next === 'advanced' && !ear) apply.score = 'grand';
      return { id: `up:${s.level}:${s.score}:${s.mode}`, kind: 'up', text: `${head}そろそろ${LV_NAME[next]}に挑戦してみませんか？`, label: `${LV_NAME[next]}にする`, apply };
    }
    if ((s.accidentals || 'none') === 'none') {
      return { id: `up:acc:${s.mode}`, kind: 'up', text: `${head}♯・♭のついた音にも挑戦してみませんか？`, label: '♯・♭を入れる', apply: { accidentals: 'sf' } };
    }
    if (!ear && (s.keySig || 0) < 7) {
      const k = (s.keySig || 0) === 0 ? 2 : s.keySig === 2 ? 4 : 7;
      return { id: `up:key:${k}`, kind: 'up', text: `${head}調号を${k}つまでに増やしてみませんか？`, label: `調号${k}つまで`, apply: { keySig: k } };
    }
    return null;
  }
  if (ok < 0.6) {
    const head = `最近の${list.length}問は正解率${pct}%。`;
    if (idx > 0) {
      const prev = LEVEL_ORDER[idx - 1];
      return { id: `down:${s.level}:${s.mode}`, kind: 'down', text: `${head}${LV_NAME[prev]}で読みを固めてから戻るのもおすすめです。`, label: `${LV_NAME[prev]}にする`, apply: { level: prev } };
    }
    return { id: `weak:${s.level}:${s.mode}`, kind: 'weak', text: `${head}まちがえやすい音を「苦手克服」で集中して練習してみませんか？`, label: '苦手克服をはじめる', apply: null };
  }
  return null;
}

/* ===================== 苦手マップ =====================
 * 譜表（ト音・ヘ音）ごとに、鍵盤1本ずつの「まちがえやすさ」を出す。
 * 同じ鍵盤（F#4 と Gb4 など）はまとめる。直近 12 回で数えるので、克服すると色がうすくなる */
export function weakMap(answers, clef, { recent = 12 } = {}) {
  const by = new Map();
  for (const a of valid(answers)) {
    if (a.c !== clef || !a.n) continue;
    let m;
    try { m = midiOf(parseNote(a.n)); } catch (e) { continue; }
    let s = by.get(m);
    if (!s) by.set(m, (s = { midi: m, list: [] }));
    s.list.push(a);
  }
  const keys = new Map();
  for (const [m, s] of by) {
    const all = s.list, last = all.slice(-recent);
    const ng = last.filter(a => !a.ok);
    const times = last.filter(a => a.ok && a.i !== 'voice' && a.ms > 0).map(a => a.ms);
    const conf = new Map();
    for (const a of ng) { const pc = a.ap != null ? a.ap : null; if (pc != null && pc >= 0) conf.set(pc, (conf.get(pc) || 0) + 1); }
    const top = [...conf].sort((x, y) => y[1] - x[1])[0] || null;
    keys.set(m, {
      midi: m, id: all[all.length - 1].n, total: all.length, n: last.length, ng: ng.length,
      rate: last.length ? ng.length / last.length : 0,
      avgMs: times.length ? times.reduce((x, y) => x + y, 0) / times.length : null,
      confuse: top ? { pc: top[0], count: top[1] } : null,
    });
  }
  const worst = [...keys.values()].filter(k => k.ng > 0)
    .sort((a, b) => b.rate - a.rate || b.ng - a.ng || a.midi - b.midi);
  return { clef, keys, worst, count: [...keys.values()].reduce((s, k) => s + k.total, 0) };
}
