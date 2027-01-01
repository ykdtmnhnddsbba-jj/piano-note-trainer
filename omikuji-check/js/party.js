/* お祝いの日の舞台のきまりと台本（画面は party-app.js、花火は party-fx.js）
 * 年に1日、その日のあいだだけ、がちゃんたち7人の舞台が開く。
 * 物語：6匹の音がドからラ、がちゃんがシ。7人でもひとつ足りない「高いド」が、きょうの主役の音。
 * 名前は、端末の設定（おたよりの宛名）から読む。ここには書かない */
export const PARTY_DAY = '12-31';
export const isPartyDay = day => String(day).slice(5) === PARTY_DAY;
export const partyYear = day => String(day).slice(0, 4);

/* 7人：id、名前、色、音（MIDI）、舞台の場所 [よこのまん中 %, 下のはし cqw, よこはば cqw]（cqw は舞台のはばの %）。back はだんの上 */
export const CAST = [
  { id: 'raion', name: 'かげ', color: '#ff6b62', midi: 60, at: [16, 13.5, 25] },
  { id: 'momoneko', name: 'あらちゃん', color: '#ff9cc8', midi: 62, at: [16.5, 33.5, 21.5], back: true },
  { id: 'kawauso', name: 'もってぃー', color: '#7ddc97', midi: 64, at: [33.5, 35.5, 21.5], back: true },
  { id: 'ooinu', name: 'みなち', color: '#ffd95e', midi: 65, at: [66.5, 35.5, 22.5], back: true },
  { id: 'murakitsune', name: 'よこ', color: '#bd9bff', midi: 67, at: [84, 33.5, 22.5], back: true },
  { id: 'koara', name: 'ばっきー', color: '#ffab66', midi: 69, at: [85, 13.5, 25] },
  { id: 'gachan', name: 'がちゃん', color: '#6db4ff', midi: 71, at: [50, 17.5, 39] },
];
export const STAR = { color: '#ffe27a', midi: 72 };   // さいごの「ド」
export const byId = Object.fromEntries(CAST.map(c => [c.id, c]));
export const NOTE_NAMES = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド'];

/* 登場のひとこと（だれかの発言ではなく、動物たちの言葉） */
export const ENTER = {
  raion: 'いちばんのり！お祝いの日は、走ってくるに決まってる！',
  momoneko: 'きょうのウインクは、ぜんぶ、きみのだよ。',
  kawauso: 'すいーっと、お祝いに来たよ。',
  ooinu: 'この日を、ずっと待ってたんだ！しっぽが止まらないよ！',
  murakitsune: 'ひみつの作戦、いよいよ開始だよ。',
  koara: 'とっておきのステップで、お祝いするね。',
};
/* さいごの場面で、おした時のお祝いのひとこと */
export const WISHES = {
  raion: ['おめでとう！新しい1年も、いっしょに走ろう！', 'きょうは、まぐろ丼を大もりにするぞ！'],
  momoneko: ['おめでとう。きょうの主役、すごくにあってるよ。', 'この場面、マンガなら見開きだね。'],
  kawauso: ['おめでとう。きょうは、たくさんきみの話を聞かせて。', 'ひと休みも、だいじなお祝いだよ。'],
  ooinu: ['おめでとうーっ！ケーキ、いっしょに食べようね！', 'きみが生まれた日に、いちばん大きなひまわりを！'],
  murakitsune: ['おめでとう。作戦は大成功、かな？', 'きみの笑顔、ど真ん中のストライクだね。'],
  koara: ['おめでとう。いい音がして、体が動いちゃうよ。', 'コーヒーをいれたよ。ケーキのおともに、どうぞ。'],
  gachan: ['{name}、だいすきだぞ！', 'オレの「シ」のとなりは、ずっと{name}の「ド」だからな。', 'きょうは、がんばらなくていい日。オレがとなりにいるぞ。'],
};
export const fill = (t, name) => t.replaceAll('{name}', name);

/* みんなで弾く曲：お祝いの歌のメロディー（1893年の Good Morning to All がもと。著作権の切れた曲。歌詞は載せない）。[MIDI, 拍]。どの音も、その音の子が弾く */
export const SONG = [
  [67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2], [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2],
  [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1.4], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3],
];
/* 左手：[はじまる拍, MIDI…] */
export const BASS = [[1, 48, 55, 64], [4, 43, 55, 65], [7, 43, 55, 65], [10, 48, 55, 64], [13, 48, 55, 64], [16, 41, 53, 60], [19.4, 48, 55, 64], [21.4, 43, 55, 65], [22.4, 48, 52, 55, 64]];
export const BEAT = 520;
/* その音を弾く子（高いドは、みんなの真ん中の星） */
export const playerOf = midi => CAST.find(c => c.midi % 12 === midi % 12) || null;
/* [ミリ秒, MIDI, 長さ] */
export function songTimes(beat = BEAT) { let t = 0; const out = []; for (const [m, b] of SONG) { out.push([Math.round(t * beat), m, Math.round(b * beat)]); t += b; } return out; }
export const songLength = (beat = BEAT) => { const l = songTimes(beat).at(-1); return l[0] + l[2]; };

/* 声で呼ぶ時、読みかたを決めた方がよい名前か（ひらがな・カタカナだけなら、そのまま読める） */
export const needsYomi = name => /[^\p{Script=Hiragana}\p{Script=Katakana}ー・～~〜♪!！\s]/u.test(name || '');
/* 名前の文字の大きさ（舞台のはばの %）。長い名前でも1行に入る */
const nameWidth = name => Math.max(1, [...(name || '')].reduce((s, c) => s + (/[ -~]/.test(c) ? .62 : 1), 0) * 1.06);
export const nameSize = name => Math.min(19, +(84 / nameWidth(name)).toFixed(2));
export const plateSize = name => Math.min(3.2, +(13.2 / nameWidth(name)).toFixed(2));   // ケーキの札
