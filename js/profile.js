/* がちゃんのステータス（育成ゲームのような能力値・称号・特徴と特技）
 * どれも「レベル」と「回答の記録」から計算するので、Google ドライブで同期される。
 *
 * 特徴の出典（公開されている記事で確かめたものだけ。モチーフは IMP. の鈴木大河さん）
 *  - プロフィール（6月29日生まれ・かに座・千葉県出身・メンバーカラー青・愛称「がちゃん」・
 *    趣味「服を買う」「ネットで服を見る」・特技「コーディネートを考える」「人の相談にのる」・
 *    落ち着いた低音ボイス・冷静沈着なバランサー・IMP.のお世話係）：ticketjam「鈴木大河のプロフィールや魅力を徹底解説！」
 *  - 「IMP.の保健室」と呼ばれる・表情だけで気持ちを察する・声の魅力に自信を持てるようになった：同記事 Part 3
 *  - CRUISIN' のBメロのラップパートで低音を生かす：同記事 Part 4 */

const valid = list => list.filter(a => a.v !== 'fail');

/* 称号：レベルで変わる */
export const TITLES = [
  [1, '見習いの虎'], [5, 'ドレミの虎'], [10, 'ト音記号の虎'], [15, 'ヘ音記号の虎'], [20, '大譜表の虎'],
  [25, 'おとなの虎'], [30, '低音ボイスの虎'], [40, 'IMP.の保健室'], [50, '王冠の虎'], [70, 'きらめきの虎'], [99, '伝説の金の虎'],
];
export const titleOf = level => TITLES.filter(([lv]) => lv <= level).pop()[1];

/* 特徴・特技：レベルが上がると増える */
export const TRAITS = [
  { lv: 1, kind: '特徴', name: '青い虎の男の子', desc: '好きな色は青。メンバーカラーも青。' },
  { lv: 1, kind: '特徴', name: '愛称は「がちゃん」', desc: 'みんなにそう呼ばれている。' },
  { lv: 2, kind: '特徴', name: '6月29日生まれ・かに座', desc: '誕生日には庭に青い風船がかざられる。' },
  { lv: 4, kind: '特徴', name: '千葉育ち', desc: '千葉県で育った。' },
  { lv: 6, kind: '特技', name: '落ち着いた低音ボイス', desc: '低い声が魅力。ヘ音記号の問題がちょっと得意。' },
  { lv: 9, kind: '趣味', name: '服を買う・ネットで服を見る', desc: '新しい身につけるものが手に入ると、すぐ試したくなる。' },
  { lv: 12, kind: '特技', name: 'コーディネートを考える', desc: '小物の組み合わせ（そうび）にこだわる。' },
  { lv: 14, kind: '特技', name: '人の相談にのる', desc: 'まちがえて落ちこんだときは、話を聞いてくれる。' },
  { lv: 17, kind: '特徴', name: '冷静沈着なバランサー', desc: 'にぎやかなときほど、落ち着いて全体を見ている。' },
  { lv: 21, kind: '特徴', name: 'IMP.のお世話係', desc: 'メンバーの忘れ物まで気にかける世話焼き。' },
  { lv: 24, kind: '特徴', name: 'IMP.の保健室', desc: 'メンバーからそう呼ばれるほど、そばにいると安心する存在。' },
  { lv: 28, kind: '特技', name: '表情で気持ちを察する', desc: '言わなくても、つかれているのに気づいてくれる。' },
  { lv: 32, kind: '特技', name: '低音を生かしたラップ', desc: 'CRUISIN\' のBメロのラップパートで低音を生かしている。' },
  { lv: 36, kind: '特徴', name: 'マイナスイオンの声', desc: '聞くとほっとする、と言われる声。' },
  { lv: 45, kind: '特徴', name: '声が自分の魅力に', desc: '前は気にしていた声を、まわりにほめられて魅力だと思えるようになった。' },
];
export const traitsAt = level => TRAITS.filter(t => t.lv <= level);
export const nextTrait = level => TRAITS.find(t => t.lv > level) || null;

/* 練習の記録で増える特技（ゲームの「スキル」） */
export const SKILLS = [
  { id: 'treble', name: 'ト音記号よみ', desc: 'ト音記号で200問正解', test: s => s.okTreble >= 200 },
  { id: 'bass', name: 'ヘ音記号よみ', desc: 'ヘ音記号で200問正解', test: s => s.okBass >= 200 },
  { id: 'ear', name: '音を聴きわける耳', desc: '音だけの問題で100問正解', test: s => s.okEar >= 100 },
  { id: 'fast', name: 'はやよみ', desc: '1.5秒未満の正解が100問', test: s => s.fast >= 100 },
  { id: 'melody', name: 'メロディよみ', desc: 'メロディを30曲読みきる', test: s => s.melodies >= 30 },
  { id: 'arp', name: '分散和音よみ', desc: '分散和音を30個読みきる', test: s => s.chords >= 30 },
  { id: 'days', name: 'こつこつ', desc: '30日練習する', test: s => s.days >= 30 },
  { id: 'voice', name: '声で答える', desc: '声で100問正解', test: s => s.okVoice >= 100 },
];

/* 記録から数える */
export function tally(answers) {
  const v = valid(answers);
  const t = { total: v.length, ok: 0, okTreble: 0, okBass: 0, okEar: 0, okVoice: 0, fast: 0, days: 0, melodies: 0, chords: 0, recentMs: null };
  const days = new Set(), groups = new Map();
  for (const a of v) {
    if (a.d) days.add(a.d);
    if (a.qg) { const g = groups.get(a.qg) || { qt: a.qt, n: 0 }; g.n++; groups.set(a.qg, g); }
    if (!a.ok) continue;
    t.ok++;
    if (a.c === 'treble') t.okTreble++;
    else if (a.c === 'bass') t.okBass++;
    else if (a.c === 'ear') t.okEar++;
    if (a.i === 'voice') t.okVoice++;
    if (a.ms > 0 && a.ms < 1500 && a.i !== 'voice') t.fast++;
  }
  t.days = days.size;
  for (const g of groups.values()) { if (g.qt === 'mel' && g.n >= 4) t.melodies++; if (g.qt === 'chd' && g.n >= 3) t.chords++; }
  const recent = v.filter(a => a.ok && a.ms > 0 && a.i !== 'voice').slice(-100);
  if (recent.length) t.recentMs = recent.reduce((s, a) => s + a.ms, 0) / recent.length;
  return t;
}

/* 能力値：レベルで少しずつ伸び、練習の中身でさらに伸びる。最大 999 */
export const STAT_DEFS = [
  { id: 'read', name: 'よむ力', desc: '楽譜を読んで正解した数' },
  { id: 'ear', name: 'きく力', desc: '音を聴いて正解した数' },
  { id: 'speed', name: 'すばやさ', desc: '最近の正解の速さ' },
  { id: 'grit', name: 'こんじょう', desc: '練習した日数' },
  { id: 'low', name: 'ていおん', desc: 'ヘ音記号の正解。がちゃんの得意分野' },
  { id: 'kind', name: 'やさしさ', desc: 'レベルとともに。IMP.の保健室' },
];
const cap = n => Math.max(1, Math.min(999, Math.round(n)));
export function statsOf(level, answers) {
  const t = tally(answers);
  const speedBonus = t.recentMs == null ? 0 : Math.max(0, Math.min(1, (3500 - t.recentMs) / 2500)) * 120;
  return {
    read: cap(8 + level * 3 + (t.okTreble + t.okBass) / 6),
    ear: cap(5 + level * 2 + t.okEar / 3),
    speed: cap(6 + level * 2 + speedBonus + t.fast / 10),
    grit: cap(5 + level * 2 + t.days * 4),
    low: cap(12 + level * 3 + t.okBass / 5),
    kind: cap(15 + level * 4),
    tally: t,
  };
}
export const skillsOf = answers => { const t = tally(answers); return SKILLS.map(s => ({ ...s, got: s.test(t) })); };
