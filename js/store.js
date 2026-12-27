/* 保存（端末の localStorage）。Google ドライブ同期でも同じ形の JSON を使う。
 *
 * 回答記録は「書き足すだけ」。1件ごとに固有の id があるので、別の端末やドライブの記録と
 * 合わせるときは id の和集合を取るだけでよく、同期で記録が消えることはない。
 * 同じ github.io の他のサイトと localStorage を共有するため、キーには必ず pnt_ を付ける。
 */

const K_ANS = 'pnt_answers_v1';
const K_SET = 'pnt_settings_v1';
const K_DEV = 'pnt_device';

export const DEFAULT_SETTINGS = {
  theme: 'night',          // night | retro | pop | imp
  nameStyle: 'solfege',    // solfege | letter | jp
  mode: 'see',             // see（楽譜を見て）| hear（音を聴いて）| both（楽譜と音）| voice（楽譜を見て音声）
  input: 'tap',            // tap | voice | midi（モード「楽譜を見て声で答える」は常に voice）
  midiStrict: true,
  micSens: 1,              // マイクの感度（0.6 低い・1 ふつう・1.6 高い）        // 電子ピアノ：オクターブまで正確に判定する
  accidentals: 'none',     // none | sf（♯・♭）| sfn（♯・♭・♮）
  keySig: 0,               // 調号の♯・♭の数の上限（0 = 調号なし）
  dual: false,
  wide: false,
  gachanLook: null,        // がちゃんの着せ替え・庭のカスタマイズ（null＝いちばん新しいもの）             // 離れた音を多めに
  qtype: 'single',         // single（1音ずつ）| melody（短いメロディ）| chord（和音）
  melodyLen: 6,            // メロディの音の数（4・6・8）
  keyRange: 'full',        // full（本物の鍵盤の位置。高さまで判定）| octave（1オクターブ。音名だけ）             // 大譜表で上下同時に2音
  score: 'treble',         // treble | bass | grand
  level: 'beginner',       // beginner | intermediate | advanced | expert | custom
  custom: { treble: ['D4', 'G5'], bass: ['F2', 'B3'] },
  count: 20,               // 1回の問題数（0 = 時間無制限で続ける）
  dailyGoal: 30,
  letterName: '',   // おたよりの宛名（空なら「きみ」）
  dailyLetterDay: '',   // 毎朝の手紙を届けた日
  own: {},                 // 買った物 { 品のID: 時刻 }（同期でどちらの端末の分も残す）
  trophies: null,          // 取ったトロフィー { ID: [木の日, 銀の日, 金の日] }（同期でどちらの端末の分も残す。null はまだ一度も数えていない）
  recitals: null,          // 発表会の賞状 { 会の名前: 記録 }（js/recital.js。同期でどちらの端末の分も残す）
  vis: [],                 // アプリを開いて、ログインボーナスを受け取った日（同期でどちらの端末の分も残す）
  led: {},                 // 音符の通帳（もらった数・払った数をその時のまま。js/notes.js。同期でどちらの端末の分も残す）
  wear: null,              // がちゃんが身につけている物 { 場所: 品のID }（null なら、前の「そうび」から引きつぐ）
  garden: null,            // 庭に置いている物 { 置き場所: 品のID }（null なら、持っている物からおすすめに並べる）
  guests: null,            // 庭のお客さんに会った記録 { 日付: ['a:id', 'b:id', 'c:id'] }（guests.js。同期でどちらの端末の分も残す）
  room: null,              // 家の中に置いている物 { '部屋-場所': 品のID }（null なら、はじめから持っている物を並べる。room.js）
  autoPlay: true,
  playAfter: true,         // 楽譜を見て答えるモードで、答えたあとに正解の音を鳴らす
  volume: 0.8,
  stopOnMiss: false,       // まちがえたら「次へ」を押すまで止める
  updated_at: '',
};

const nowIso = () => new Date().toISOString();

function lsGet(k, d) {
  try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
}

export function deviceId() {
  let d = null;
  try { d = localStorage.getItem(K_DEV); } catch (e) {}
  if (!d) {
    d = Math.random().toString(36).slice(2, 8);
    try { localStorage.setItem(K_DEV, d); } catch (e) {}
  }
  return d;
}

export function loadSettings() {
  const s = lsGet(K_SET, {});
  return Object.assign({}, DEFAULT_SETTINGS, s, { custom: Object.assign({}, DEFAULT_SETTINGS.custom, s.custom || {}) });
}

export function saveSettings(s) {
  s.updated_at = nowIso();
  lsSet(K_SET, s);
}

/* 更新日時を変えずに保存する（音符の通帳を書き足したとき。ほかの端末で変えた設定に勝たないように） */
export function keepSettings(s) {
  lsSet(K_SET, s);
}

export function loadAnswers() {
  const a = lsGet(K_ANS, []);
  return Array.isArray(a) ? a : [];
}

export function saveAnswers(list) {
  return lsSet(K_ANS, list);
}

let seq = 0;
export function newAnswerId() {
  seq = (seq + 1) % 1296;
  return Date.now().toString(36) + '-' + deviceId() + '-' + seq.toString(36);
}

/* 端末の日付（YYYY-MM-DD） */
export function localDate(t = Date.now()) {
  const d = new Date(t);
  const p = x => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

export function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return localDate(new Date(y, m - 1, d + n, 12).getTime());
}

/* 日別の回答数 */
export function countByDay(answers) {
  const m = new Map();
  for (const a of answers) m.set(a.d, (m.get(a.d) || 0) + 1);
  return m;
}

/* 連続日数。今日まだ練習していなければ昨日までの連続を数える（今日やれば +1） */
export function streak(answers, today = localDate()) {
  const days = countByDay(answers);
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return { days: n, doneToday: days.has(today) };
}

/* 和集合で合わせる（同期・読み込み用）。時刻順に並べる */
export function mergeAnswers(a, b) {
  const map = new Map();
  for (const x of a || []) if (x && x.id) map.set(x.id, x);
  for (const x of b || []) if (x && x.id && !map.has(x.id)) map.set(x.id, x);
  return [...map.values()].sort((p, q) => (p.t || 0) - (q.t || 0));
}

export const README =
  'Piano Note Trainer（ピアノの譜読み・音感トレーニング）の練習記録。' +
  'answers は1問ごとの記録: id=固有ID, t=回答時刻(ミリ秒), d=日付(YYYY-MM-DD), m=練習モード(see=楽譜を見て/hear=音を聴いて/both=楽譜と音/voice=楽譜を見て音声), ' +
  'l=譜表(single=1段/grand=大譜表), c=音部記号(treble=ト音記号/bass=ヘ音記号/ear=楽譜なしで音だけ), n=出題した音(国際式。中央のド=C4), ' +
  'a=回答した音名(0=ド,1=レ,2=ミ,3=ファ,4=ソ,5=ラ,6=シ, -1=回答なし), ok=正解か, ms=回答までの時間(ミリ秒), ' +
  'i=入力方法(tap=ボタン/key=キーボード/voice=音声/midi=電子ピアノの鍵盤), pm=押した鍵盤のMIDI番号(60=中央のド), v=音声認識の結果(ok=認識できた/fail=聞き取れなかった), heard=聞き取った言葉, rp=もう一度聴いた回数, ap=答えた鍵盤(0=ド,1=ド♯/レ♭,…,11=シ), ks=調号(G=ト長調など), sh=楽譜の臨時記号(#,b,n=ナチュラル), du=大譜表の上下同時の問題, lv=難易度(weak=苦手克服/stage=発表会), rc=発表会の名前。' +
  'settings はアプリの設定。このJSONから苦手な音や成長を分析できます。';

export function exportObject(settings, answers) {
  return { _readme: README, schema_version: 1, exported_at: nowIso(), settings, answers };
}

export function parseImport(text) {
  const j = JSON.parse(text);
  if (!j || !Array.isArray(j.answers)) throw new Error('Piano Note Trainer の記録ファイルではありません');
  return j;
}
