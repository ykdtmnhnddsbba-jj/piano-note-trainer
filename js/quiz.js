/* 出題のしくみ（画面に依存しない純粋なロジック。test/quiz.test.mjs で検証）
 *
 * 練習の設定（譜表・難易度・音域）から「出題候補（pool）」を作り、
 * 過去の成績から重みを付けて次の1問を選ぶ。まちがえた音・遅い音ほど出やすい。
 */
<<<<<<< HEAD
import { LEVELS, naturalRange, parseNote, staffStep, toId, KEY_SIGS, keyAccidental, soundingNote, inPianoRange, diatonicIndex } from './theory.js?v=202612231009';
=======
import { LEVELS, naturalRange, parseNote, staffStep, toId, KEY_SIGS, keyAccidental, soundingNote, inPianoRange, diatonicIndex } from './theory.js?v=202612231009';
>>>>>>> origin/main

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
/* 「離れた音を多めに」：前の問題からの距離（五線の段の差）で重みを変える。5度以上（4段以上）とぶ音が出やすい */
export function jumpFactor(item, last) {
  if (!last) return 1;
  if (item.clef !== last.clef) return 2.5;     // 上の段⇔下の段の行き来も「とぶ」
  const d = Math.abs(diatonicIndex(item.note) - diatonicIndex(last.note));
  return d >= 4 ? 3 : d === 3 ? 1.2 : d === 2 ? 0.45 : 0.2;
}

export function pickNext(pool, { stats = new Map(), history = [], weak = false, wide = false, rng = Math.random } = {}) {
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
  const last = history.length ? history[history.length - 1] : null;
  const ws = cand.map(p => weightOf(p, stats, weak) * (wide ? jumpFactor(p, last) : 1));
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

/* ===================== ♯・♭・調号つきの出題 ===================== */

/* 使う調号（maxCount: 0 = なし、2/4/7 = その数までの♯・♭） */
export function allowedKeys(maxCount) {
  if (!maxCount) return ['C'];
  return KEY_SIGS.filter(k => k.count !== 0 && Math.abs(k.count) <= maxCount).map(k => k.id);
}

export function pickKey(cfg, rng = Math.random) {
  const keys = allowedKeys(cfg.keySig || 0);
  return keys[Math.floor(rng() * keys.length)];
}

/* 出題候補（五線上の位置）に、調号と臨時記号をつけて「実際に弾く音」を決める。
 * accidentals: 'none' | 'sf'（♯・♭）| 'sfn'（♯・♭・♮）
 * 戻り値：{ clef, note（弾く音）, shown（楽譜に書く臨時記号 '#','b','n' か null）, ks（調号）, key（成績用） } */
export function decorate(item, cfg, ks = 'C', rng = Math.random) {
  const { letter, octave } = item.note;
  // 苦手克服などで、もともと♯・♭つきの音が来たときは、調号なしで臨時記号として書く
  if (item.note.acc) {
    const shown = item.note.acc > 0 ? '#' : 'b';
    return { clef: item.clef, note: item.note, shown, ks: 'C', key: item.clef + ':' + toId(item.note) };
  }
  let shown = null;
  const acc = cfg.accidentals || 'none';
  if (acc !== 'none' && rng() < (cfg.accProb ?? 0.45)) {
    const ka = keyAccidental(letter, ks);
    const opts = ka === 0 ? ['#', 'b'] : (acc === 'sfn' ? ['n'] : []);
    if (opts.length) shown = opts[Math.floor(rng() * opts.length)];
  }
  let n = soundingNote(letter, octave, ks, shown);
  if (!inPianoRange(n)) { shown = null; n = soundingNote(letter, octave, ks, null); }
  if (!inPianoRange(n)) { shown = 'n'; n = soundingNote(letter, octave, ks, 'n'); }
  return { clef: item.clef, note: n, shown, ks, key: item.clef + ':' + toId(n) };
}

/* ---------- 小節の中の臨時記号の決まり ----------
 * 臨時記号は、その小節の終わりまで「同じ高さ（同じ線・間）」の音に効く。
 * メロディは1小節として書くので、前に♯がついた音と同じ位置の音は、元の高さにするなら♮を書かないといけない。
 * 音の高さ（note.acc）はそのままにして、書く記号（shown）を正しくそろえる */
const ACC_SYM = { 1: '#', [-1]: 'b', 0: 'n' };
export function fixBarAccidentals(parts) {
  const carried = new Map();
  for (const p of parts) {
    const k = p.clef + ':' + p.note.letter + ':' + p.note.octave;
    const now = carried.has(k) ? carried.get(k) : keyAccidental(p.note.letter, p.ks || 'C');
    const acc = p.note.acc || 0;
    if (acc !== now) p.shown = ACC_SYM[acc];
    else if (p.shown && !carried.has(k) && acc === keyAccidental(p.note.letter, p.ks || 'C') && p.shown !== 'n') p.shown = null;
    if (p.shown) carried.set(k, acc);
  }
  return parts;
}

/* 書いてある記号どおりに読んだときの高さ（テスト用）：調号と、小節の中で前に出た臨時記号から決まる */
export function readBar(parts) {
  const carried = new Map();
  return parts.map(p => {
    const k = p.clef + ':' + p.note.letter + ':' + p.note.octave;
    let acc;
    if (p.shown) { acc = p.shown === '#' ? 1 : p.shown === 'b' ? -1 : 0; carried.set(k, acc); }
    else acc = carried.has(k) ? carried.get(k) : keyAccidental(p.note.letter, p.ks || 'C');
    return acc;
  });
}

function clefPools(pool) {
  const by = {};
  for (const p of pool) (by[p.clef] = by[p.clef] || []).push(p);
  for (const c in by) by[c].sort((a, b) => diatonicIndex(a.note) - diatonicIndex(b.note));
  return by;
}

/* ===================== メロディと分散和音 =====================
 * メロディ：曲らしい形（山なり・谷・上り・下り・波）に沿って、上がったり下がったりする。
 *  - 隣の音へ進むのが半分ほど、3度・4度・5度のとびもまぜる
 *  - 大きくとんだら、次は反対向きに戻る（歌いやすいメロディの決まり）
 *  - 同じ向きに4回以上は続けない
 *  - 調の主音・3度・5度の音から始めて、最後は主音で終わる（終わった感じがする）。最後の音は2分音符 */
const CONTOURS = {
  arch: (t) => (t < 0.55 ? 1 : -1),      // 山なり
  valley: (t) => (t < 0.55 ? -1 : 1),    // 谷
  rise: () => 1,                         // だんだん上がる
  fall: () => -1,                        // だんだん下がる
  wave: (t) => (Math.floor(t * 4) % 2 ? -1 : 1),   // 波
};
const MOVES = [[1, 48], [2, 24], [3, 12], [4, 8], [0, 4], [5, 4]];   // 何段動くか（0=同じ音）と出やすさ

function pickW(list, rng) {
  let r = rng() * list.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of list) if ((r -= w) < 0) return v;
  return list[0][0];
}
const degreeOf = (item, tonic) => (((item.note.letter - tonic) % 7) + 7) % 7;   // 調の何番目の音か（0=主音）

export function melodyIndexes(list, len, tonic, rng = Math.random) {
  const names = Object.keys(CONTOURS);
  const shape = CONTOURS[names[Math.floor(rng() * names.length)]];
  const n = list.length;
  // 始まりの音：主音・3度・5度のうち、段の真ん中あたり（形によって少し上か下）
  const wantStart = shape(0) > 0 ? 0.35 : 0.65;
  const starts = list.map((it, k) => k).filter(k => [0, 2, 4].includes(degreeOf(list[k], tonic)));
  starts.sort((a, b) => Math.abs(a / (n - 1) - wantStart) - Math.abs(b / (n - 1) - wantStart));
  let i = starts.length ? starts[Math.floor(rng() * Math.min(3, starts.length))] : Math.floor(n / 2);
  const idxs = [i];
  let lastMove = 0, run = 0;
  for (let k = 1; k < len; k++) {
    const t = k / (len - 1);
    let d = pickW(MOVES, rng);
    let dir = shape(t);
    if (rng() < 0.22) dir = -dir;                         // ときどき形に逆らう
    if (Math.abs(lastMove) >= 3) { d = 1; dir = -Math.sign(lastMove); }   // 大きくとんだら、反対向きに1歩
    if (run >= 3 && Math.sign(dir) === Math.sign(lastMove)) dir = -dir;   // 同じ向きは3回まで
    if (k === len - 1) {
      // 最後は主音へ。近い主音（4段以内）があればそこへ
      const tonics = list.map((it, x) => x).filter(x => degreeOf(list[x], tonic) === 0 && Math.abs(x - i) <= 4 && x !== i);
      if (tonics.length) { tonics.sort((a, b) => Math.abs(a - i) - Math.abs(b - i)); const j = tonics[0]; idxs.push(j); break; }
    }
    let j = i + dir * d;
    if (j < 0 || j >= n) j = i - dir * d;                 // はみ出すなら反対向き
    j = Math.max(0, Math.min(n - 1, j));
    const mv = j - i;
    run = mv === 0 ? run : Math.sign(mv) === Math.sign(lastMove) ? run + 1 : 1;
    if (mv !== 0) lastMove = mv;
    idxs.push(j);
    i = j;
  }
  return idxs;
}

export function makeMelody(pool, cfg, { len = 6, stats, history = [], weak = false, rng = Math.random } = {}) {
  const ks = pickKey(cfg, rng);
  const by = clefPools(pool);
  const clefs = Object.keys(by).filter(c => by[c].length >= 5);
  const first = pickNext(pool, { stats, history: history.map(h => h.parts[0].src || h.parts[0]), weak, rng });
  const list = by[clefs.includes(first.clef) ? first.clef : clefs[0] || first.clef];
  const tonic = 'CDEFGAB'.indexOf(ks[0]);
  const idxs = melodyIndexes(list, len, tonic, rng);
  const mcfg = { ...cfg, accProb: 0.18 };   // メロディは臨時記号を少なめに
  const parts = idxs.map(k => ({ ...decorate(list[k], mcfg, ks, rng), src: list[k] }));
  parts[parts.length - 1].dur = 'h';
  fixBarAccidentals(parts);
  return { ks, type: 'melody', parts };
}

/* 和音：調の中の三和音（ドミソのように3度ずつ重ねる。上級・発展は転回形も）。
 * 縦に重ねず、1音ずつ横に並べた「分散和音」にして、左から順に読む。
 * 並べ方は、上り・上って下り・アルベルティ（ド・ソ・ミ・ソ）・下り・オクターブ上の主音まで など */
const ARP = [
  [[0, 1, 2], 3], [[0, 1, 2, 1], 3], [[0, 2, 1, 2], 3], [[2, 1, 0], 2], [[0, 1, 2, 3], 3], [[0, 1, 2, 3, 2, 1], 2], [[3, 2, 1, 0], 2], [[0, 2, 1, 3], 1],
];
export function makeChord(pool, cfg, { rng = Math.random } = {}) {
  const ks = pickKey(cfg, rng);
  const by = clefPools(pool);
  const clefs = Object.keys(by).filter(c => by[c].length >= 5);
  const list = by[clefs[Math.floor(rng() * clefs.length)]] || by[Object.keys(by)[0]];
  const shapes = [[0, 2, 4]];
  if (cfg.level === 'advanced' || cfg.level === 'expert' || cfg.level === 'custom') shapes.push([0, 2, 5], [0, 3, 5]);  // 第1・第2転回形
  const cands = [];
  for (const sh of shapes) for (let i = 0; i + sh[2] < list.length; i++) cands.push(sh.map(d => i + d));
  const tri = cands[Math.floor(rng() * cands.length)];
  // 4番目の音：いちばん下の音のオクターブ上（入らなければ、いちばん上の音のオクターブ下…も無理なら使わない）
  const fourth = tri[0] + 7 < list.length ? tri[0] + 7 : null;
  const pats = ARP.filter(([pat]) => !pat.includes(3) || fourth != null);
  const pat = pickW(pats, rng);
  const idxs = pat.map(x => (x === 3 ? fourth : tri[x]));
  const plain = { ...cfg, accidentals: 'none' };
  const parts = idxs.map(k => ({ ...decorate(list[k], plain, ks, rng), src: list[k] }));
  parts[parts.length - 1].dur = 'h';
  return { ks, type: 'chord', arp: true, parts, chord: tri.map(k => list[k]) };
}

/* 1問ぶんの問題。dual（大譜表で上下同時）なら上段・下段から1音ずつ、同じ調号で */
export function makeQuestion(pool, cfg, { stats, history = [], weak = false, rng = Math.random } = {}) {
  const natural = !pool.some(p => p.note.acc);
  if (natural && cfg.qtype === 'melody' && pool.length >= 3) return makeMelody(pool, cfg, { len: cfg.melodyLen || 6, stats, history, weak, rng });
  if (natural && cfg.qtype === 'chord' && pool.length >= 5) return makeChord(pool, cfg, { rng });
  const ks = natural ? pickKey(cfg, rng) : 'C';
  if (cfg.dual) {
    const up = pool.filter(p => p.clef === 'treble'), lo = pool.filter(p => p.clef === 'bass');
    if (up.length && lo.length) {
      const hu = history.map(h => h.parts[0]).filter(Boolean), hl = history.map(h => h.parts[1]).filter(Boolean);
      const a = pickNext(up, { stats, history: hu.map(x => x.src || x), weak, wide: !!cfg.wide, rng });
      const b = pickNext(lo, { stats, history: hl.map(x => x.src || x), weak, wide: !!cfg.wide, rng });
      return { ks, parts: [{ ...decorate(a, cfg, ks, rng), src: a }, { ...decorate(b, cfg, ks, rng), src: b }] };
    }
  }
  const src = pickNext(pool, { stats, history: history.map(h => h.parts[0].src || h.parts[0]), weak, wide: !!cfg.wide, rng });
  return { ks, parts: [{ ...decorate(src, cfg, ks, rng), src }] };
}
