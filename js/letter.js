/* がちゃんの週刊おたより
 * - 1週間は月曜〜日曜。月曜になると、前の週の手紙が1通とどく
 * - 中身は練習の記録（回答）から、その場で計算する（だから保存はいらない。読んだかどうかだけ覚えておく）
 * - 「のびた音」は、前の週とくらべられるだけ答えた音（両方の週で MIN_CMP 回以上）だけ
 * - 「苦手な音」は、その週に MIN_WEAK 回以上答えて、正解率が低い音
 * - 練習が少ない週・なかった週も、責めない文面にする */
<<<<<<< HEAD
import { parseNote, fullName } from './theory.js?v=202612231009';
=======
import { parseNote, fullName } from './theory.js?v=202612231009';
>>>>>>> origin/main

export const MIN_CMP = 5;     // のびたと言うには、前の週もこの週も、この回数以上
export const GROW_PT = 15;    // 正解率がこのポイント以上あがったら「のびた」
export const MIN_WEAK = 4;    // 苦手と言うには、この週にこの回数以上
export const WEAK_RATE = 75;  // 正解率がこれより下なら「苦手」
export const FEW = 20;        // この週の回答がこれより少ないと「すこしの週」
export const MAX_LETTERS = 12;
export const NAME_MAX = 20;

/* 宛名：前後の空白・改行・制御文字を取りのぞき、20文字まで */
export function cleanName(s) {
  return [...String(s || '').replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, NAME_MAX).join('');
}
export const toLine = name => `${cleanName(name) || 'きみ'}へ`;

const p2 = x => String(x).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export function addDays(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
/* その日をふくむ週の月曜日 */
export function weekStart(s) { const d = parse(s); return addDays(s, -((d.getDay() + 6) % 7)); }
export function weekLabel(ws) {
  const a = parse(ws), b = parse(addDays(ws, 6));
  return `${a.getMonth() + 1}月${a.getDate()}日〜${b.getMonth() + 1}月${b.getDate()}日`;
}

/* とどいている手紙の週（新しい順）。最初に練習した週から、きのうまでに終わった週まで */
export function letterWeeks(answers, today) {
  if (!answers.length) return [];
  let first = answers[0].d;
  for (const a of answers) if (a.d && a.d < first) first = a.d;
  const last = addDays(weekStart(today), -7);
  const out = [];
  for (let w = last; w >= weekStart(first) && out.length < MAX_LETTERS; w = addDays(w, -7)) out.push(w);
  return out;
}

const CLEF_JP = { treble: 'ト音', bass: 'ヘ音', ear: '聴いて' };
export function noteLabel(key, style = 'solfege') {
  const [c, n] = key.split(':');
  let name = n;
  try { name = fullName(parseNote(n), style); } catch { /* そのまま */ }
  return `${CLEF_JP[c] || ''}の${name}`;
}

function inWeek(answers, ws) {
  const we = addDays(ws, 6);
  return answers.filter(a => a.d >= ws && a.d <= we);
}
function perNote(list) {
  const m = new Map();
  for (const a of list) {
    if (!a.n) continue;
    const k = `${a.c || 'treble'}:${a.n}`;
    const s = m.get(k) || { n: 0, ok: 0 };
    s.n++; if (a.ok) s.ok++;
    m.set(k, s);
  }
  return m;
}
const pct = s => Math.round((s.ok / s.n) * 100);

/* 1週間ぶんの手紙の数字 */
export function letterData(answers, ws) {
  const cur = inWeek(answers, ws), prev = inWeek(answers, addDays(ws, -7));
  const total = cur.length, ok = cur.filter(a => a.ok).length;
  const days = new Set(cur.map(a => a.d)).size;
  const cm = perNote(cur), pm = perNote(prev);
  const grew = [];
  for (const [k, s] of cm) {
    const b = pm.get(k);
    if (!b || s.n < MIN_CMP || b.n < MIN_CMP) continue;
    const before = pct(b), after = pct(s);
    if (after - before >= GROW_PT && after >= 60) grew.push({ key: k, before, after, n: s.n });
  }
  grew.sort((x, y) => (y.after - y.before) - (x.after - x.before) || y.n - x.n);
  const weak = [];
  for (const [k, s] of cm) if (s.n >= MIN_WEAK && pct(s) < WEAK_RATE) weak.push({ key: k, rate: pct(s), n: s.n, miss: s.n - s.ok });
  weak.sort((x, y) => x.rate - y.rate || y.n - x.n);
  let best = null;
  for (const [k, s] of cm) if (s.n >= MIN_CMP && pct(s) === 100 && (!best || s.n > best.n)) best = { key: k, n: s.n };
  return {
    week: ws, total, ok, rate: total ? Math.round((ok / total) * 100) : 0, days,
    prevTotal: prev.length, prevRate: prev.length ? Math.round((prev.filter(a => a.ok).length / prev.length) * 100) : null,
    grew: grew.slice(0, 3), weak: weak.slice(0, 3), best,
    kind: total === 0 ? 'none' : total < FEW ? 'few' : 'normal',
  };
}

/* 週ごとに文面が少し変わるように（同じ週ならいつ開いても同じ文） */
function pickBy(list, seed) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

/* 手紙の本文。段落（文字列）と、のびた音・苦手な音の一覧（{title, kind, items, note}）の配列。名前などの個人の情報は入れない */
export const blockText = b => (typeof b === 'string' ? b : `${b.title}：${b.items.map(i => `${i.name}（${i.value}）`).join('、')}。${b.note}`);
export function letterText(d, style = 'solfege') {
  const L = k => noteLabel(k, style);
  const out = [];
  if (d.kind === 'none') {
    out.push(pickBy([
      '先週はお休みの週だったね。オレは庭でひなたぼっこしながら、のんびり待ってたよ。',
      '先週はピアノをひと休みした週。そういう週があるから、また楽しく続けられるんだと思う。',
      '先週はお休みだったね。オレはしっぽの手入れをしてたよ。',
    ], d.week));
    out.push('今週、1問だけでも顔を見せてくれたら、オレはすごくうれしい。ガオ。');
    out.push(impPS('week_none', d.week, true));
    return out;
  }
  // 少しの週は正解率を文に入れない（数字の欄には出る）。点数より、さわったことをよろこぶ
  const head = `先週は${d.days}日、${d.total}問いっしょに読んだね。` + (d.kind === 'few' ? '' : `正解率は${d.rate}％。`);
  if (d.kind === 'few') {
    out.push(head + pickBy([
      'すこしでもピアノにさわった週は、ちゃんと前に進んでる。',
      'いそがしい中で時間をつくってくれて、ありがとう。',
      '少しの練習でも、目はちゃんと楽譜に慣れていくよ。',
    ], d.week));
  } else {
    let cmp = '';
    if (d.prevTotal > 0 && d.total > d.prevTotal) cmp = `その前の週より${d.total - d.prevTotal}問多いよ。`;
    else if (d.prevRate !== null && d.rate > d.prevRate) cmp = `正解率がその前の週より${d.rate - d.prevRate}ポイント上がったよ。`;
    out.push(head + (cmp || pickBy(['こつこつ続いてるの、オレは知ってる。', 'いいペースだね。', '毎回ちゃんと向き合ってるのが伝わってくる。'], d.week)));
  }
  if (d.grew.length) {
    out.push({ title: 'のびた音', kind: 'grew', items: d.grew.map(g => ({ name: L(g.key), value: `${g.before}％ → ${g.after}％` })), note: '前の週より、ずっと読めるようになってる！' });
  } else if (d.best) {
    out.push(`${L(d.best.key)}は、${d.best.n}回ぜんぶ正解。もう得意な音だね。`);
  }
  if (d.weak.length) {
    out.push({ title: '苦手な音', kind: 'weak', items: d.weak.map(w => ({ name: L(w.key), value: `${w.n}回で${w.rate}％` })), note: '「苦手克服」で、オレといっしょにもう一度見てみよう。' });
  } else if (d.kind === 'normal') {
    out.push('先週は、目立って苦手な音はなかったよ。すごい。');
  }
  out.push(pickBy([
    '今週もゆっくり、いっしょにいこう。',
    '今週もピアノの前で待ってるね。',
    'また今週も、楽譜の上で会おう。',
  ], d.week + 'end'));
  out.push(impPS(d.kind === 'few' ? 'week_few' : d.grew.length ? 'week_grew' : d.weak.length ? 'week_weak' : 'week', d.week, true));
  return out;
}

/* 開発者モード用の見本の記録（本物の記録には入れない）。2週間ぶん、のびた音と苦手な音が出るように作る */
export function sampleAnswers(today) {
  const ws = addDays(weekStart(today), -7), pw = addDays(ws, -7);
  const out = [];
  let t = 1;
  const add = (week, day, clef, n, okCount, total) => {
    for (let i = 0; i < total; i++) out.push({ id: 's' + t, t: t++, d: addDays(week, day), c: clef, n, ok: i < okCount, sample: true });
  };
  // 前の週
  add(pw, 1, 'treble', 'F5', 3, 7); add(pw, 1, 'treble', 'E4', 6, 6); add(pw, 3, 'bass', 'A2', 2, 6);
  add(pw, 3, 'treble', 'G4', 5, 6); add(pw, 5, 'bass', 'C3', 3, 5);
  // 先週
  add(ws, 0, 'treble', 'F5', 8, 9); add(ws, 0, 'treble', 'E4', 7, 7); add(ws, 2, 'bass', 'A2', 6, 7);
  add(ws, 2, 'bass', 'E2', 2, 6); add(ws, 4, 'treble', 'A5', 3, 5); add(ws, 4, 'treble', 'G4', 6, 6);
  add(ws, 6, 'bass', 'C3', 4, 5);
  return out;
}

/* ===================== 毎朝の手紙 =====================
 * その日はじめてアプリを開いたときに、きのうのことを書いた手紙が1通とどく。
 * 日付の区切りは端末の日付。空いた日数は練習の記録から数える。
 * 月曜は、きのう（日曜）の手紙に、先週のおたよりをいっしょに入れて1通にする */
export const LONG_GAP = 7;   // これ以上空いたら「久しぶり」
function daysBetween(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }

export function dailyData(answers, day) {
  const y = addDays(day, -1);
  const before = answers.filter(a => a.d && a.d < day);
  const monday = weekStart(day) === day;
  if (!before.length) return { day, kind: 'first', monday };
  const daySet = new Set(before.map(a => a.d));
  const ys = before.filter(a => a.d === y);
  if (ys.length) {
    let streak = 0;
    for (let d = y; daySet.has(d); d = addDays(d, -1)) streak++;
    const ok = ys.filter(a => a.ok).length;
    let miss = null;
    for (const [k, s] of perNote(ys)) { const m = s.n - s.ok; if (m >= 2 && (!miss || m > miss.miss)) miss = { key: k, miss: m }; }
    return { day, kind: 'did', monday, total: ys.length, ok, rate: Math.round((ok / ys.length) * 100), streak, miss };
  }
  const last = [...daySet].sort().pop();
  const gap = daysBetween(last, day) - 1;   // 練習しなかった日数（きのうまで）
  return { day, kind: gap >= LONG_GAP ? 'long' : gap >= 2 ? 'gap' : 'miss1', monday, gap, since: gap + 1 };
}

/* opts.uncertain：ドライブの同期がまだ終わっていないとき。ほかの端末で練習したかもしれないので、空いた日のことは書かない */
export function dailyText(d, { style = 'solfege', uncertain = false } = {}) {
  const L = k => noteLabel(k, style);
  const s = d.day;
  const out = [];
  if (d.kind === 'first') {
    out.push(pickBy([
      'はじめまして！オレはがちゃん。青いトラだよ。これから毎朝、きのうのことを手紙に書いて届けるね。',
      'はじめまして、オレはがちゃん。ピアノの音が大好きな青いトラだよ。毎朝、手紙を書くからね。',
    ], s));
    out.push('まずは1問、いっしょに楽譜を読んでみよう。ガオ！');
    out.push(impPS('first', s));
    return out;
  }
  if (d.kind !== 'did' && uncertain) {
    out.push(pickBy(['おはよう！今日もピアノの前で待ってるね。', 'おはよう。今日はどんな音に会えるかな。'], s));
    out.push(impPS('unsure', s));
    return out;
  }
  if (d.kind === 'did') {
    out.push(`きのうは${d.total}問いっしょに読んだね。` + (d.total >= 10 ? `正解率は${d.rate}％。` : '') + pickBy(['楽しかった！', 'ありがとう。', 'オレ、ごきげんで寝たよ。'], s));
    if (d.streak >= 2) out.push(pickBy([`これで${d.streak}日つづいてるよ。すごい！`, `${d.streak}日つづけて会えてる。オレ、うれしい。`], s + 'st'));
    if (d.miss) out.push(`${L(d.miss.key)}で、ちょっと迷ったね。今日また会えたら、きっと読めるよ。`);
    out.push(pickBy(['今日もいっしょにがんばろう。', '今日もピアノの前で待ってるね。', '今日はどんな音に会えるかな。'], s + 'end'));
    out.push(impPS('did', s));
    return out;
  }
  if (d.kind === 'miss1') {
    out.push(pickBy([
      'きのうはやってくれなかったね。オレ、ピアノの前でちょっとだけ待ってたんだよ。',
      'きのうは会えなかったね。しっぽをくるくるしながら待ってたよ。',
      'きのうはお休みだったね。オレ、ちょっぴりさみしかった。',
      'きのうは来てくれなかったね。オレ、鍵盤の上でごろごろしてたよ。',
    ], s));
    out.push(pickBy(['でも、今日こうして開いてくれてうれしい！', 'だから今日会えて、すごくうれしい。', 'でもいいんだ。今日会えたから。'], s + 'b'));
    out.push(impPS('miss1', s));
    return out;
  }
  if (d.kind === 'gap') {
    out.push(pickBy([
      `${d.gap}日間やってくれなかったね。オレ、毎日窓から外を見て待ってたよ。`,
      `${d.gap}日も会えなかったね。オレ、ちょっとしょんぼりしてた。`,
      `${d.gap}日間、ピアノの前でひとりで待ってたよ。さみしかったなあ。`,
    ], s));
    out.push(pickBy(['また会えて、ほっとした。今日は1問だけでもいっしょにどう？', 'おかえり！今日は少しだけ、いっしょに読もう。'], s + 'b'));
    out.push(impPS('gap', s));
    return out;
  }
  out.push(pickBy([
    `久しぶりだね！${d.since}日ぶりかな。オレのこと、覚えててくれた？`,
    `久しぶり！${d.since}日ぶりだよ。ずっと待ってたんだ。`,
    `わあ、久しぶりだね。${d.since}日ぶりに会えた！`,
  ], s));
  out.push(pickBy(['ゆっくりでいいから、また始めよう。オレはいつでもここにいるよ。', 'まずは1問だけ。それだけで、オレはすごくうれしい。'], s + 'b'));
  out.push(impPS('long', s));
  return out;
}

/* とどいている毎朝の手紙（新しい順）。最初に練習した次の日から、今日まで（最大7通）。まだ練習していなければ今日の1通だけ */
export function dailyDays(answers, today, max = 7) {
  let first = null;
  for (const a of answers) if (a.d && (!first || a.d < first)) first = a.d;
  if (!first || first >= today) return [today];
  const out = [];
  for (let d = today; d > first && out.length < max; d = addDays(d, -1)) out.push(d);
  return out;
}

/* 開発者モードの見本：練習した翌日・1日空いた・何日も空いた・はじめて */
export const DAILY_SAMPLES = [['did', '練習した翌日'], ['miss1', '1日空いた'], ['gap', '3日空いた'], ['long', '何日も空いた'], ['first', 'はじめて']];
export function sampleDaily(kind, today) {
  const y = addDays(today, -1);
  const at = { did: [y, addDays(y, -1)], miss1: [addDays(today, -2)], gap: [addDays(today, -4)], long: [addDays(today, -12)], first: [] }[kind] || [];
  const out = [];
  at.forEach((d, j) => {
    for (let i = 0; i < 24; i++) out.push({ d, c: i % 3 ? 'treble' : 'bass', n: ['F5', 'E4', 'A2', 'G4'][i % 4], ok: !(j === 0 && i % 7 === 2), t: i, sample: true });
  });
  return out;
}

/* 手紙の追伸：IMP.の曲名やアルバム名を入れる（歌詞は使わない）。
 * 日ごと（週の手紙は週ごと）に順番に変わるので、つづけて同じ曲にならない */
const PS = {
  did: [
    "きのうの練習、CRUISIN'みたいに順調だったね。",
    'きのうのきみに、Spotlightを当てたい気分。',
    'きのう読めた音たち、I Got Itって顔してたよ。',
    'このまま毎日つづけたら、BAM-BOOみたいにぐんぐん伸びるよ。',
    'きのうはFLOWに乗れてたね。今日もその流れで。',
    'きのうの1問1問が、Effortっていう曲名みたいに積み重なってる。',
    'きのうの正解、Light it Upって感じでぴかぴかだった。',
    'Busy Beeみたいにいそがしい日でも、来てくれてありがとう。',
  ],
  miss1: [
    'きのうはひと休み。今日からまたSWITCHing、気持ちを切りかえよう。',
    'ひと休みのあとは、REALIZE。休んだぶん、気づくこともあるんだ。',
    "今日はCRUISIN'みたいに、ゆっくり走り出せばいいよ。",
    'きのうはPeriod、ひと区切り。今日から新しい1ページ。',
    'こっち向いて…って、ちょっとだけ思ってた。でも今日会えたからいいんだ。',
    'Still Dreaming。オレは、またきみと練習する夢を見てたよ。',
  ],
  gap: [
    '会えなかったあいだ、IMP.の曲を聴いてたよ。いちばん聴いたのはミチシルベ。',
    '迷ったときは、光る鍵盤がきみのミチシルベ。',
    'Rodeoは、ふり落とされても乗り直すんだ。練習も同じだよ。',
    'ここからまたDEPARTURE。出発しなおすのに、おそいなんてないよ。',
    'NINNIN JACKみたいに、しのび足でそっともどってきてね。',
    'Alignって、そろえ直すこと。今日の1問で、また音をそろえよう。',
  ],
  long: [
    'ここからまたDEPARTURE。出発はいつだって今日なんだ。',
    'オレ、Still Dreamingって曲名みたいに、きみが来る夢を見てた。',
    "まずはCRUISIN'。のんびり流すくらいで、ちょうどいい。",
    '久しぶりのきみに、Spotlightを当てたい気分。',
    'Revolutionは、たった1問から始まるんだ。',
  ],
  first: [
    "オレの好きな曲はCRUISIN'。旅立ちがテーマなんだ。きみの譜読みの旅も、今日から。",
    'IMP.の1stアルバムは『DEPARTURE』。出発って意味。きみの出発も、今日だね。',
    'これから毎朝、IMP.の曲の話もちょっとずつするね。',
  ],
  unsure: [
    '今日のおともに、IMP.の曲を1曲どう？おすすめはFLOW。',
    "朝はCRUISIN'みたいに、ゆっくり走り出そう。",
    'Periodは冬のラブソング。寒い朝にぴったり。',
    'I Got It。今日の1問目で、そう言えるといいな。',
  ],
  week: [
    "先週の練習は、CRUISIN'みたいに順調な旅だったね。",
    '先週のきみに、Spotlightを。',
    'IMP.の3rdアルバム『PERIOD.』みたいに、1週間にもひと区切りの点を打とう。',
    '1週間つづけるって、Effortっていう曲名どおりだね。',
    '今週もFLOWに乗っていこう。',
    'がんばった1週間のごほうびに、CARAMELでも食べたい。',
    '先週のがんばりは、Light it Upって感じで光ってた。',
    'Busy Beeみたいな1週間、おつかれさま。',
  ],
  week_grew: [
    'のびた音があるって、ちょっとしたRevolutionだよね。',
    'のびた音を見てたら、I Got Itって言いたくなった。',
    'BAM-BOOみたいに、ぐんぐん伸びてるよ。',
    'REALIZE。読めるようになったって、自分でも気づいてる？',
  ],
  week_weak: [
    '苦手な音は、ミチシルベの鍵盤を見ながらいっしょに。',
    'Rodeoは乗り直しが肝心。苦手な音にも、また乗ってみよう。',
    'Alignって、そろえること。苦手な音も、目印の音にそろえて数えよう。',
    'NINNIN JACKみたいに、しのび足で苦手な音に近づこう。',
  ],
  week_few: [
    'Busy Beeみたいにいそがしい週だったのかな。少しでも来てくれて、うれしかった。',
    "少しの練習でも、CRUISIN'はちゃんと進んでる。",
    'Still Dreaming。オレは、またたくさん読める日を楽しみにしてる。',
  ],
  week_none: [
    'お休みの週は、Periodのひと区切り。今週からまたDEPARTUREだ。',
    'お休みのあいだ、オレはIMP.の曲を聴いてたよ。いちばん聴いたのはSWITCHing。',
    'Still Dreaming。きみとまた練習する夢、見てたよ。',
  ],
};
const dayNum = s => Math.round(parse(s).getTime() / 86400000);
export const PS_KEYS = Object.keys(PS);
export function psList(scene) { return PS[scene] || []; }
/* scene の追伸を、日付（週の手紙は週の始まりの日）で順番に選ぶ */
export function impPS(scene, seed, weekly = false) {
  const list = PS[scene] || PS.did;
  const n = weekly ? Math.floor(dayNum(seed) / 7) : dayNum(seed);
  return 'P.S. ' + list[((n % list.length) + list.length) % list.length];
}
