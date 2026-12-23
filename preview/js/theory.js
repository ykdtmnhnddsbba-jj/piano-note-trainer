/* Piano Note Trainer — 音楽理論モジュール
 *
 * 描画（VexFlow）・音源・出題・判定はすべてここの関数を通して音を扱う。
 * 音の正体は「幹音（音名 letter 0-6 = C..B）＋オクターブ（国際式、中央のド = C4）＋変化記号 acc」。
 * そこから MIDI 番号・周波数・五線上の位置・加線の本数をすべて計算で出すので、
 * 画面の位置・鳴る音・正解の音名がずれることはない。test/theory.test.mjs で全音域を検証している。
 */

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const SOLFEGE = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ'];
export const JP_NAMES = ['ハ', 'ニ', 'ホ', 'ヘ', 'ト', 'イ', 'ロ'];
const SEMITONES = [0, 2, 4, 5, 7, 9, 11];

export const A4_HZ = 440;
export const PIANO_LOW = { letter: 5, octave: 0, acc: 0 };  // A0 (MIDI 21)
export const PIANO_HIGH = { letter: 0, octave: 8, acc: 0 }; // C8 (MIDI 108)

/* 音部記号：五線の第1線（いちばん下の線）がどの音か */
export const CLEFS = {
  treble: { name: 'ト音記号', vex: 'treble', bottomLine: { letter: 2, octave: 4, acc: 0 } }, // E4
  bass: { name: 'ヘ音記号', vex: 'bass', bottomLine: { letter: 4, octave: 2, acc: 0 } },   // G2
};

export function note(letter, octave, acc = 0) {
  return { letter, octave, acc };
}

/* "C4" "F#3" "Bb2" → note */
export function parseNote(s) {
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(s).trim());
  if (!m) throw new Error('音名を読めません: ' + s);
  const letter = LETTERS.indexOf(m[1].toUpperCase());
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return note(letter, +m[3], acc);
}

export function toId(n) {
  return LETTERS[n.letter] + (n.acc === 1 ? '#' : n.acc === -1 ? 'b' : '') + n.octave;
}

/* 幹音の通し番号（C0 = 0、1つ上の幹音ごとに +1）。五線上の位置の計算に使う */
export function diatonicIndex(n) {
  return n.octave * 7 + n.letter;
}

export function fromDiatonicIndex(i) {
  return note(((i % 7) + 7) % 7, Math.floor(i / 7), 0);
}

export function midiOf(n) {
  return 12 * (n.octave + 1) + SEMITONES[n.letter] + (n.acc || 0);
}

export function frequencyOfMidi(m) {
  return A4_HZ * Math.pow(2, (m - 69) / 12);
}

export function frequencyOf(n) {
  return frequencyOfMidi(midiOf(n));
}

/* 五線上の位置：0 = 第1線、1 = 第1間、2 = 第2線 … 8 = 第5線。負は下、9以上は上 */
export function staffStep(n, clef) {
  const c = CLEFS[clef];
  if (!c) throw new Error('音部記号が不明: ' + clef);
  return diatonicIndex(n) - diatonicIndex(c.bottomLine);
}

export function isOnLine(step) {
  return ((step % 2) + 2) % 2 === 0;
}

/* 加線の本数（下は負、上は正、五線内は0） */
export function ledgerLines(step) {
  let k = 0;
  if (step < 0) k = -Math.floor(-step / 2);
  else if (step > 8) k = Math.floor((step - 8) / 2);
  return k === 0 ? 0 : k; // -0 を返さない
}

/* 位置の日本語説明（例：「下第1加線」「第3間」） */
export function positionLabel(step) {
  if (step >= 0 && step <= 8) {
    return isOnLine(step) ? `第${step / 2 + 1}線` : `第${(step + 1) / 2}間`;
  }
  if (step < 0) {
    const k = Math.floor(-step / 2);
    return isOnLine(step) ? `下第${k}線` : (k === 0 ? '第1線の下' : `下第${k}間`);
  }
  const k = Math.floor((step - 8) / 2);
  return isOnLine(step) ? `上第${k}線` : (k === 0 ? '第5線の上' : `上第${k}間`);
}

export function vexKey(n) {
  const acc = n.acc === 1 ? '#' : n.acc === -1 ? 'b' : '';
  return LETTERS[n.letter].toLowerCase() + acc + '/' + n.octave;
}

/* 表示名。style: 'solfege'（ドレミ）/ 'letter'（CDE）/ 'jp'（ハニホ） */
export function nameOf(letter, style = 'solfege') {
  if (style === 'letter') return LETTERS[letter];
  if (style === 'jp') return JP_NAMES[letter];
  return SOLFEGE[letter];
}

export function fullName(n, style = 'solfege') {
  const base = nameOf(n.letter, style);
  const accMark = n.acc === 1 ? '♯' : n.acc === -1 ? '♭' : '';
  return base + accMark + n.octave;
}

export function isMiddleC(n) {
  return n.letter === 0 && n.octave === 4 && !n.acc;
}

/* 幹音の範囲（両端を含む） */
export function naturalRange(from, to) {
  const a = diatonicIndex(typeof from === 'string' ? parseNote(from) : from);
  const b = diatonicIndex(typeof to === 'string' ? parseNote(to) : to);
  const out = [];
  for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.push(fromDiatonicIndex(i));
  return out;
}

export function inPianoRange(n) {
  const m = midiOf(n);
  return m >= midiOf(PIANO_LOW) && m <= midiOf(PIANO_HIGH);
}

/* 難易度ごとの出題範囲。from/to は国際式（中央のド = C4） */
export const LEVELS = {
  beginner: {
    name: '初級', desc: '五線の中とすぐ外（加線なし）',
    treble: ['D4', 'G5'], bass: ['F2', 'B3'],
  },
  intermediate: {
    name: '中級', desc: '上下の加線2本まで',
    treble: ['A3', 'C6'], bass: ['C2', 'E4'],
  },
  advanced: {
    name: '上級', desc: '大譜表でト音・ヘ音を混ぜて出題（中央のド付近の読み分けも）',
    treble: ['A3', 'C6'], bass: ['C2', 'E4'], grandOnly: true,
  },
  expert: {
    name: '発展', desc: '広い音域（加線の多い音も）',
    treble: ['A3', 'C7'], bass: ['C1', 'E4'],
  },
};

/* ===================== ♯・♭・♮ と調号 ===================== */

/* 調号に♯がつく順（ファ・ド・ソ・レ・ラ・ミ・シ）と♭がつく順（シ・ミ・ラ・レ・ソ・ド・ファ） */
export const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6];
export const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];

/* 長調の調号（count: ♯の数は正、♭の数は負）。vex は VexFlow の調号指定 */
export const KEY_SIGS = [
  { id: 'C', count: 0, name: 'ハ長調', minor: 'イ短調' },
  { id: 'G', count: 1, name: 'ト長調', minor: 'ホ短調' },
  { id: 'D', count: 2, name: 'ニ長調', minor: 'ロ短調' },
  { id: 'A', count: 3, name: 'イ長調', minor: '嬰ヘ短調' },
  { id: 'E', count: 4, name: 'ホ長調', minor: '嬰ハ短調' },
  { id: 'B', count: 5, name: 'ロ長調', minor: '嬰ト短調' },
  { id: 'F#', count: 6, name: '嬰ヘ長調', minor: '嬰ニ短調' },
  { id: 'C#', count: 7, name: '嬰ハ長調', minor: '嬰イ短調' },
  { id: 'F', count: -1, name: 'ヘ長調', minor: 'ニ短調' },
  { id: 'Bb', count: -2, name: '変ロ長調', minor: 'ト短調' },
  { id: 'Eb', count: -3, name: '変ホ長調', minor: 'ハ短調' },
  { id: 'Ab', count: -4, name: '変イ長調', minor: 'ヘ短調' },
  { id: 'Db', count: -5, name: '変ニ長調', minor: '変ロ短調' },
  { id: 'Gb', count: -6, name: '変ト長調', minor: '変ホ短調' },
  { id: 'Cb', count: -7, name: '変ハ長調', minor: '変イ短調' },
].map(k => ({ ...k, vex: k.id }));

export function keySig(id) {
  return KEY_SIGS.find(k => k.id === id) || KEY_SIGS[0];
}

/* その調で、音名 letter に調号がつけるもの（+1=♯、-1=♭、0=なし） */
export function keyAccidental(letter, keyId) {
  const k = keySig(keyId);
  if (k.count > 0) return SHARP_ORDER.slice(0, k.count).includes(letter) ? 1 : 0;
  if (k.count < 0) return FLAT_ORDER.slice(0, -k.count).includes(letter) ? -1 : 0;
  return 0;
}

/* 長調の主音は、調号の最後の♯の半音上／最後から2番目の♭（理論の検算用） */
export function tonicOf(keyId) {
  const k = keySig(keyId);
  const m = /^([A-G])([#b]?)$/.exec(k.id);
  return { letter: LETTERS.indexOf(m[1]), acc: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0 };
}

/* 楽譜に書かれた音（位置 letter/octave・調号・臨時記号 shown）から、実際に弾く音を決める。
 * shown: '#' | 'b' | 'n'（ナチュラル）| null（臨時記号なし → 調号に従う） */
export function soundingNote(letter, octave, keyId = 'C', shown = null) {
  let acc;
  if (shown === '#') acc = 1;
  else if (shown === 'b') acc = -1;
  else if (shown === 'n') acc = 0;
  else acc = keyAccidental(letter, keyId);
  return note(letter, octave, acc);
}

export function pitchClass(n) {
  return ((midiOf(n) % 12) + 12) % 12;
}

/* 鍵盤（ピッチクラス 0〜11）の白鍵の音名。黒鍵は null */
const PC_WHITE = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
export function whiteLetterOfPc(pc) {
  const l = PC_WHITE[((pc % 12) + 12) % 12];
  return l === undefined ? null : l;
}

/* ♯・♭つきの名前（例：ファ♯、シ♭） */
export function spelledName(n, style = 'solfege') {
  const mark = n.acc === 1 ? '♯' : n.acc === -1 ? '♭' : '';
  return nameOf(n.letter, style) + mark;
}

/* 黒鍵の呼び方（例：ド♯／レ♭） */
export function blackKeyName(pc, style = 'solfege') {
  const below = whiteLetterOfPc(pc - 1), above = whiteLetterOfPc(pc + 1);
  return `${nameOf(below, style)}♯／${nameOf(above, style)}♭`;
}
