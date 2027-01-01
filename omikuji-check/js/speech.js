/* 音声回答（Web Speech API、日本語）
 *
 * 「ド」「レ」のような短い一音は、認識結果が「度」「土」「どう」「例」「見」などになりやすい。
 * そこで聞き取った文字をひらがなにそろえ、音名ごとの言い換え表で判定する。
 * 表にない言葉は「聞き取れなかった」として、まちがいとは分けて扱う（test/speech.test.mjs で検証）。
 */

/* 言い換え表。キーは正規化（ひらがな・長音や記号を除去・英字は小文字）した後の文字列 */
const SOLFEGE_WORDS = [
  /* ド */ ['ど', 'どぅ', 'どう', 'どお', 'どっ', '度', '土', '怒', '努', 'ドゥ', 'do', 'doe', 'dough', 'doh', 'ドレミのど'],
  /* レ */ ['れ', 'れい', 'れえ', 'れっ', '例', '礼', '零', '霊', 're', 'ray', 'rei'],
  /* ミ */ ['み', 'みい', 'みっ', '見', '美', '三', '身', '実', 'mi', 'me', 'mee'],
  /* ファ */ ['ふぁ', 'ふぁあ', 'ふぁっ', 'ふあ', 'ふわ', 'ふぁん', 'fa', 'far', 'fah'],
  /* ソ */ ['そ', 'そう', 'そお', 'そっ', 'そる', '祖', '曽', 'so', 'sew', 'sol', 'soh'],
  /* ラ */ ['ら', 'らあ', 'らっ', 'la', 'lah', 'rah', 'ra'],
  /* シ */ ['し', 'しい', 'しっ', '死', '四', '市', '氏', '詩', '師', '紙', 'ti', 'si', 'see', 'she', 'tea'],
];
const LETTER_WORDS = [
  ['c', 'しー', 'しい', 'し', 'シー'], ['d', 'でぃー', 'でぃ', 'でー'], ['e', 'いー', 'いい'],
  ['f', 'えふ', 'えっふ'], ['g', 'じー', 'じい'], ['a', 'えー', 'えい'], ['b', 'びー', 'びい'],
];
const JP_WORDS = [
  ['は', 'はあ', '葉', '歯', '派', 'ハ'], ['に', 'にい', '二', '荷'], ['ほ', 'ほう', 'ほお', '帆', '穂'],
  ['へ', 'へえ', '屁'], ['と', 'とお', 'とう', '十', '戸'], ['い', 'いい', '胃', '井'], ['ろ', 'ろう', 'ろお', '炉', '路'],
];

/* カタカナ → ひらがな、全角英数 → 半角、小文字化、空白・記号・長音の除去 */
export function normalize(s) {
  return String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\sー〜~・、。,.!?！？「」『』"'`]/g, '');
}

function buildTable(lists) {
  const m = new Map();
  lists.forEach((words, letter) => {
    for (const w of words) {
      const k = normalize(w);
      if (k && !m.has(k)) m.set(k, letter);
    }
  });
  return m;
}
const TABLES = {
  solfege: buildTable(SOLFEGE_WORDS),
  letter: buildTable(LETTER_WORDS),
  jp: buildTable(JP_WORDS),
};

/* 聞き取った文字列 → 音名（0=ド … 6=シ）。わからなければ null。
 * style: 画面の音名表示（solfege / letter / jp）。ドレミは常に受け付け、英語・日本音名はその表示のときだけ受け付ける
 *（「は」= ハ（ド）と「ファ」の聞き違い、のような衝突を避けるため） */
export function matchNoteName(text, style = 'solfege') {
  const n = normalize(text);
  if (!n) return null;
  const tables = style === 'solfege' ? [TABLES.solfege] : [TABLES[style], TABLES.solfege];
  for (const t of tables) {
    if (t.has(n)) return t.get(n);
  }
  // 「どー」「そうそう」のような伸ばし・繰り返し：同じ音名の言葉だけでできていれば、その音名
  for (const t of tables) {
    const keys = [...t.keys()].sort((a, b) => b.length - a.length);
    let rest = n, found = null, ok = true;
    while (rest) {
      const k = keys.find(x => rest.startsWith(x));
      if (!k) { ok = false; break; }
      const l = t.get(k);
      if (found !== null && found !== l) { ok = false; break; }
      found = l;
      rest = rest.slice(k.length);
    }
    if (ok && found !== null) return found;
  }
  return null;
}

/* ♯・♭つきの聞き取り（例：「ファシャープ」「シフラット」）→ { letter, acc }。わからなければ null */
const SHARP_WORDS = ['しゃぷ', 'しゃっぷ', 'しゃあぷ', 'sharp', '#', '♯', 'しゃーぷ'];
const FLAT_WORDS = ['ふらっと', 'ふらと', 'flat', '♭'];
const NATURAL_WORDS = ['なちゅらる', 'natural', '♮'];
export function matchPitch(text, style = 'solfege') {
  const n = normalize(text);
  if (!n) return null;
  for (const [words, acc] of [[SHARP_WORDS, 1], [FLAT_WORDS, -1], [NATURAL_WORDS, 0]]) {
    for (const w of words) {
      const k = normalize(w);
      if (k && n.endsWith(k) && n.length > k.length) {
        const l = matchNoteName(n.slice(0, -k.length), style);
        if (l !== null) return { letter: l, acc };
      }
    }
  }
  const l = matchNoteName(n, style);
  return l === null ? null : { letter: l, acc: 0 };
}

/* ブラウザの音声認識 */
export function speechSupported() {
  return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/* 1問ぶんの聞き取り。onMatch(letter, heard) / onMiss(heard) / onError(code) / onState(state) */
export class VoiceAnswer {
  constructor() {
    this.rec = null;
    this.active = false;
    this.style = 'solfege';
    this.handlers = {};
  }

  start(handlers) {
    this.stop();
    if (!speechSupported()) { handlers.onError && handlers.onError('unsupported'); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = 'ja-JP';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    this.rec = rec;
    this.active = true;
    this.handlers = handlers;
    let decided = false;
    let lastHeard = '';
    rec.onstart = () => handlers.onState && handlers.onState('listening');
    rec.onresult = e => {
      if (decided) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        for (let j = 0; j < r.length; j++) {
          const t = r[j].transcript;
          const p = matchPitch(t, this.style);
          if (p !== null) {
            decided = true;
            try { rec.abort(); } catch (err) {}
            handlers.onMatch && handlers.onMatch(p, t.trim());
            return;
          }
        }
        if (r[0] && r[0].transcript.trim()) lastHeard = r[0].transcript.trim();
      }
    };
    rec.onerror = e => {
      if (decided) return;
      if (e.error === 'no-speech' || e.error === 'aborted') return; // 黙っていただけ → onend で聞き直す
      decided = true;
      handlers.onError && handlers.onError(e.error);
    };
    rec.onend = () => {
      if (rec !== this.rec) return;
      if (!decided && this.active) {
        if (lastHeard) { decided = true; handlers.onMiss && handlers.onMiss(lastHeard); }
        else handlers.onSilence && handlers.onSilence();
      }
      handlers.onState && handlers.onState('idle');
    };
    try { rec.start(); } catch (err) { handlers.onError && handlers.onError('start-failed'); }
  }

  stop() {
    this.active = false;
    if (this.rec) {
      const r = this.rec;
      this.rec = null;
      try { r.abort(); } catch (e) {}
    }
  }
}
