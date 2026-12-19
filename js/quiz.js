/* 出題のしくみ（画面に依存しない純粋なロジック。test/quiz.test.mjs で検証）
 *
 * 練習の設定（譜表・難易度・音域）から「出題候補（pool）」を作り、
 * 過去の成績から重みを付けて次の1問を選ぶ。まちがえた音・遅い音ほど出やすい。
 */
import { LEVELS, naturalRange, parseNote, staffStep, toId } from './theory.js?v=202612191418';

/* score: 'treble' | 'bass' | 'grand'。level: LEVELS のキー or 'custom' */
export function layoutOf(cfg) {
  if (cfg.score === 'grand' || (cfg.level === 'advanced')) return 'grand';
  return 'single';
}

export function clefsOf(cfg) {
  if (layoutOf(cfg) === 'grand') return ['treble', 'bass'];
  return [cfg.score === 'bass' ? 'bass' : 'treble'];
}

export function rangeOf(cfg, clef) {
  if (cfg.level === 'custom' && cfg.custom && cfg.custom[clef]) return cfg.custom[clef];
  const lv = LEVELS[cfg.level] || LEVELS.beginner;
  return lv[clef];
}

export function buildPool(cfg) {
  const pool = [];
  for (const clef of clefsOf(cfg)) {
    const [lo, hi] = rangeOf(cfg, clef);
    for (const n of naturalRange(lo, hi)) pool.push({ clef, note: n, key: clef + ':' + toId(n) });
  }
  return pool;
}

/* 表示の縦範囲を決めるための、段ごとの [最低 step, 最高 step] */
export function stepRanges(cfg) {
  const out = {};
  for (const clef of clefsOf(cfg)) {
    const [lo, hi] = rangeOf(cfg, clef);
    out[clef] = [staffStep(parseNote(lo), clef), staffStep(parseNote(hi), clef)];
  }
  return out;
}

/* 回答記録から、音（clef:ID）ごとの直近の成績を集計 */
export function noteStats(answers, recent = 8) {
  const by = new Map();
  for (const a of answers) {
    if (!a.c || !a.n) continue;
    const k = a.c + ':' + a.n;
    let arr = by.get(k);
    if (!arr) by.set(k, (arr = []));
    arr.push(a);
  }
  const stats = new Map();
  for (const [k, arr] of by) {
    const last = arr.slice(-recent);
    const valid = last.filter(a => a.v !== 'fail'); // 音声が聞き取れなかった回は正誤に数えない
    const wrong = valid.filter(a => !a.ok).length;
    const okTimes = valid.filter(a => a.ok && a.i !== 'voice').map(a => a.ms);
    stats.set(k, {
      count: arr.length,
      errRate: valid.length ? wrong / valid.length : 0,
      avgMs: okTimes.length ? okTimes.reduce((s, x) => s + x, 0) / okTimes.length : null,
    });
  }
  return stats;
}

export function weightOf(item, stats, weak = false) {
  const s = stats.get(item.key);
  if (!s) return weak ? 1 : 1.6; // まだ出ていない音は少し出やすく（苦手克服では控えめに）
  const slow = s.avgMs == null ? 0 : Math.min(1, Math.max(0, (s.avgMs - 1500) / 2500));
  return weak ? 0.3 + 8 * s.errRate + 3 * slow : 1 + 3 * s.errRate + slow;
}

/* 次の1問。直前と同じ音は出さない。同じ音名（例：ド）が3回続かないようにする */
export function pickNext(pool, { stats = new Map(), history = [], weak = false, rng = Math.random } = {}) {
  if (!pool.length) return null;
  const lastKey = history.length ? history[history.length - 1].key : null;
  const l1 = history.length ? history[history.length - 1].note.letter : null;
  const l2 = history.length > 1 ? history[history.length - 2].note.letter : null;
  let cand = pool.filter(p => p.key !== lastKey);
  if (l1 !== null && l1 === l2) {
    const c2 = cand.filter(p => p.note.letter !== l1);
    if (c2.length) cand = c2;
  }
  if (!cand.length) cand = pool;
  const ws = cand.map(p => weightOf(p, stats, weak));
  const total = ws.reduce((s, w) => s + w, 0);
  let r = rng() * total;
  for (let i = 0; i < cand.length; i++) {
    r -= ws[i];
    if (r <= 0) return cand[i];
  }
  return cand[cand.length - 1];
}

/* 1回の練習のまとめ */
export function summarize(answers) {
  const valid = answers.filter(a => a.v !== 'fail');
  const ok = valid.filter(a => a.ok).length;
  const times = valid.filter(a => a.ok).map(a => a.ms);
  let best = 0, cur = 0;
  for (const a of answers) {
    if (a.v === 'fail') continue;
    if (a.ok) { cur++; best = Math.max(best, cur); } else cur = 0;
  }
  return {
    total: answers.length,
    answered: valid.length,
    correct: ok,
    rate: valid.length ? ok / valid.length : 0,
    avgMs: times.length ? times.reduce((s, x) => s + x, 0) / times.length : null,
    bestCombo: best,
    mistakes: answers.filter(a => a.v !== 'fail' && !a.ok),
  };
}
