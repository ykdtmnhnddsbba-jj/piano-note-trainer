/* Piano Note Trainer — 画面とアプリの流れ */
import * as T from './theory.js?v=202612191424';
import * as Q from './quiz.js?v=202612191424';
import * as S from './store.js?v=202612191424';
import { renderQuestion, viewFor } from './staff.js?v=202612191424';
import { VoiceAnswer, speechSupported } from './speech.js?v=202612191424';
import { Piano } from './audio.js?v=202612191424';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

let settings = S.loadSettings();
let answers = S.loadAnswers();
let session = null;
const piano = new Piano();
const voice = new VoiceAnswer();
piano.volume = settings.volume;

/* ---------------- 共通 ---------------- */
function applyTheme() {
  document.documentElement.dataset.theme = settings.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (meta && bg) meta.setAttribute('content', bg);
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

let toastTimer = null;
function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

function show(id) {
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  window.scrollTo(0, 0);
}

function openSheet(id) {
  const o = $(id);
  o.hidden = false;
  const first = o.querySelector('button, select, input');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
}
function closeSheets() { $$('.sheet-overlay').forEach(o => (o.hidden = true)); }
$$('.sheet-overlay').forEach(o => {
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-close]')) o.hidden = true; });
});

function persistSettings() { S.saveSettings(settings); }

const CLEF_SHORT = { treble: 'ト', bass: 'ヘ', ear: '耳' };
function fmtSec(ms) { return ms == null ? '-' : (ms / 1000).toFixed(1) + '秒'; }

const LEVEL_NAMES = { beginner: '初級', intermediate: '中級', advanced: '上級', expert: '発展', custom: '音域指定' };
const MODE_NAMES = { see: '', hear: '音を聴いて', both: '楽譜と音', voice: '声で答える' };
const SCORE_NAMES = { treble: 'ト音記号', bass: 'ヘ音記号', grand: '大譜表' };

function presetText() {
  const score = settings.level === 'advanced' ? 'grand' : settings.score;
  const cnt = settings.count ? settings.count + '問' : 'エンドレス';
  let mode = MODE_NAMES[settings.mode] ? MODE_NAMES[settings.mode] + '・' : '';
  if (settings.mode !== 'voice' && settings.input === 'voice') mode += '声で・';
  if (settings.mode === 'hear') return `${mode}${LEVEL_NAMES[settings.level]}・${cnt}`;
  return `${mode}${SCORE_NAMES[score]}・${LEVEL_NAMES[settings.level]}・${cnt}`;
}

/* ---------------- VexFlow の準備 ---------------- */
let vfReady = null;
function waitVexFlow() {
  if (vfReady) return vfReady;
  vfReady = new Promise((resolve, reject) => {
    let n = 0;
    const tick = () => {
      if (window.VexFlow) return resolve(window.VexFlow);
      if (++n > 200) return reject(new Error('楽譜の部品を読み込めませんでした。通信を確認して再読み込みしてください'));
      setTimeout(tick, 50);
    };
    tick();
  }).then(async VF => {
    try { await document.fonts.load('30pt Bravura'); } catch (e) {}
    try { await document.fonts.ready; } catch (e) {}
    return VF;
  });
  return vfReady;
}

/* ---------------- ホーム ---------------- */
const DOW = ['日', '月', '火', '水', '木', '金', '土'];
const WHISPERS = {
  morning: ['朝の5分で、指より先に目をあたためよう。', 'おはよう。まずは1曲ぶんだけ。'],
  day: ['すきま時間に、音符をひとつずつ。', '読めた音は、ちゃんと増えています。'],
  evening: ['夕方の譜面台へ、ようこそ。', '今日のぶんの音符、ここに置いておきます。'],
  night: ['夜更けの練習も、静かでいいものです。', '眠る前に、5線ぶんだけ。'],
};
function whisper() {
  const h = new Date().getHours();
  const key = h < 5 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : h < 21 ? 'evening' : 'night';
  const list = WHISPERS[key];
  return list[new Date().getDate() % list.length];
}

function renderHome() {
  const today = S.localDate();
  const byDay = S.countByDay(answers);
  const cnt = byDay.get(today) || 0;
  const goal = settings.dailyGoal || 30;
  $('#todayCount').textContent = cnt;
  $('#goalCount').textContent = goal;
  const pct = Math.min(1, cnt / goal);
  $('#ringFg').style.strokeDashoffset = String(113.1 * (1 - pct));
  $('#ringPct').textContent = Math.round(pct * 100) + '%';

  // この1週間を鍵盤で（練習した日が光る）
  const keys = [];
  for (let i = 6; i >= 0; i--) {
    const d = S.addDays(today, -i);
    const dow = new Date(d + 'T12:00:00').getDay();
    const wk = dow === 0 ? ' sun' : dow === 6 ? ' sat' : '';
    keys.push(`<div class="sk${wk}${byDay.has(d) ? ' lit' : ''}${i === 0 ? ' is-today' : ''}" title="${d}">${DOW[dow]}</div>`);
  }
  $('#streakKeys').innerHTML = keys.join('');
  const st = S.streak(answers, today);
  let txt;
  if (st.days === 0) txt = '今日から、<b>1</b>日目をはじめよう。';
  else if (st.doneToday) txt = `<b class="num">${st.days}</b>日つづいています。${cnt >= goal ? '今日の目標も達成！' : ''}`;
  else txt = `<b class="num">${st.days}</b>日つづいています。<br>今日弾けば${st.days + 1}日目。`;
  $('#streakText').innerHTML = txt;

  $('#presetText').textContent = presetText();
  $$('.quick .chip').forEach(b => b.classList.toggle('on', b.dataset.score === (settings.level === 'advanced' ? 'grand' : settings.score)));
  $('#whisper').textContent = whisper();
}

$$('.quick .chip').forEach(b => b.addEventListener('click', () => {
  settings.score = b.dataset.score;
  if (settings.level === 'advanced' && settings.score !== 'grand') settings.level = 'intermediate';
  persistSettings();
  renderHome();
}));
$('#btnStart').addEventListener('click', () => startSession());
$('#btnSetup').addEventListener('click', () => { renderSetup(); openSheet('#setupOverlay'); });
$('#btnStats').addEventListener('click', () => { renderStats(); openSheet('#statsOverlay'); });
$('#btnSettings').addEventListener('click', () => { renderSettings(); openSheet('#settingsOverlay'); });
$('#btnAbout').addEventListener('click', () => openSheet('#aboutOverlay'));

/* ---------------- 練習の設定 ---------------- */
function bindSeg(sel, get, set) {
  const el = $(sel);
  const paint = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(get())));
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    set(b.dataset.v);
    persistSettings();
    paint();
    afterSetupChange();
  });
  return paint;
}

const allNaturals = T.naturalRange('A0', 'C8');
function fillRangeSelects() {
  $$('#customRange .cr-row').forEach(row => {
    const clef = row.dataset.clef;
    row.querySelectorAll('select').forEach(sel => {
      const end = +sel.dataset.end;
      sel.innerHTML = allNaturals.map(n => {
        const id = T.toId(n);
        const label = `${T.nameOf(n.letter, settings.nameStyle)}${n.octave}（${id}${T.isMiddleC(n) ? '・中央のド' : ''}）`;
        return `<option value="${id}">${label}</option>`;
      }).join('');
      sel.value = settings.custom[clef][end];
      sel.onchange = () => {
        const r = [...row.querySelectorAll('select')].map(s => s.value);
        const a = T.diatonicIndex(T.parseNote(r[0])), b = T.diatonicIndex(T.parseNote(r[1]));
        settings.custom[clef] = a <= b ? r : [r[1], r[0]];
        persistSettings();
        afterSetupChange();
      };
    });
  });
}

const paintMode = bindSeg('#segMode', () => settings.mode, v => (settings.mode = v));
const paintScore = bindSeg('#segScore', () => (settings.level === 'advanced' ? 'grand' : settings.score), v => {
  settings.score = v;
  if (settings.level === 'advanced' && v !== 'grand') settings.level = 'intermediate';
});
const paintLevel = bindSeg('#segLevel', () => settings.level, v => {
  settings.level = v;
  if (v === 'advanced') settings.score = 'grand';
});
const paintCount = bindSeg('#segCount', () => settings.count, v => (settings.count = +v));
const paintInput = bindSeg('#segInput', () => (settings.mode === 'voice' ? 'voice' : settings.input), v => {
  settings.input = v;
  if (settings.mode === 'voice' && v === 'tap') settings.mode = 'see';
});

function afterSetupChange() {
  paintScore(); paintLevel(); paintMode(); paintInput();
  $('#voiceHint').textContent = speechSupported()
    ? '「ド」「レ」と声に出して答えます。ボタンでも答えられます。'
    : 'このブラウザは音声認識に対応していません（PC・Android の Chrome、iPhone の Safari で使えます）。';
  const lv = T.LEVELS[settings.level];
  const clefs = Q.clefsOf(settings);
  let hint = lv ? lv.desc : '鍵盤のはしからはしまで、好きな音域を選べます。';
  const ranges = clefs.map(c => {
    const [lo, hi] = Q.rangeOf(settings, c);
    const f = id => { const n = T.parseNote(id); return T.nameOf(n.letter, settings.nameStyle) + n.octave; };
    return `${c === 'treble' ? 'ト音' : 'ヘ音'} ${f(lo)}〜${f(hi)}`;
  });
  $('#levelHint').textContent = hint + '（' + ranges.join('、') + '）';
  const cr = $('#customRange');
  cr.hidden = settings.level !== 'custom';
  cr.querySelectorAll('.cr-row').forEach(r => (r.hidden = !clefs.includes(r.dataset.clef)));
  renderHome();
}

function renderSetup() {
  paintMode(); paintScore(); paintLevel(); paintCount(); paintInput();
  fillRangeSelects();
  $('#chkStopMiss').checked = !!settings.stopOnMiss;
  afterSetupChange();
}
$('#chkStopMiss').addEventListener('change', e => { settings.stopOnMiss = e.target.checked; persistSettings(); });
$('#btnSetupStart').addEventListener('click', () => { closeSheets(); startSession(); });

/* ---------------- 設定 ---------------- */
const paintName = bindSeg('#segName', () => settings.nameStyle, v => { settings.nameStyle = v; buildKeys(); });
const paintGoal = bindSeg('#segGoal', () => settings.dailyGoal, v => (settings.dailyGoal = +v));
function renderSettings() {
  paintName(); paintGoal();
  $('#rngVolume').value = settings.volume;
  $('#chkAutoPlay').checked = !!settings.autoPlay;
  $('#chkPlayAfter').checked = !!settings.playAfter;
  $$('#themePick button').forEach(b => b.classList.toggle('on', b.dataset.v === settings.theme));
}
$('#rngVolume').addEventListener('input', e => { settings.volume = +e.target.value; piano.setVolume(settings.volume); });
$('#rngVolume').addEventListener('change', () => persistSettings());
$('#btnTestSound').addEventListener('click', () => {
  piano.unlock();
  [60, 64, 67, 72].forEach((m, i) => setTimeout(() => piano.play(m, { dur: 1.2, stopOthers: false }).catch(err => toast(err.message)), i * 220));
});
$('#chkAutoPlay').addEventListener('change', e => { settings.autoPlay = e.target.checked; persistSettings(); });
$('#chkPlayAfter').addEventListener('change', e => { settings.playAfter = e.target.checked; persistSettings(); });
$('#themePick').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  settings.theme = b.dataset.v;
  persistSettings();
  applyTheme();
  renderSettings();
});
$('#btnExport').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(S.exportObject(settings, answers), null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `piano-note-trainer-${S.localDate()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
$('#fileImport').addEventListener('change', async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const j = S.parseImport(await f.text());
    const before = answers.length;
    answers = S.mergeAnswers(answers, j.answers);
    S.saveAnswers(answers);
    toast(`記録を${answers.length - before}件読み込みました`);
    renderHome();
  } catch (err) {
    toast(err.message, 4000);
  }
  e.target.value = '';
});

/* ---------------- 成績（簡易版。グラフは次の更新で） ---------------- */
function voiceRate() {
  const v = answers.filter(a => a.i === 'voice');
  return v.length ? Math.round(100 * v.filter(a => a.v !== 'fail').length / v.length) + '%' : '-';
}

function renderStats() {
  const valid = answers.filter(a => a.v !== 'fail');
  const ok = valid.filter(a => a.ok).length;
  const taps = valid.filter(a => a.ok && a.i !== 'voice').map(a => a.ms);
  const avg = taps.length ? taps.reduce((s, x) => s + x, 0) / taps.length : null;
  const per = c => {
    const v = valid.filter(a => a.c === c);
    return v.length ? Math.round(100 * v.filter(a => a.ok).length / v.length) + '%' : '-';
  };
  const byNote = new Map();
  for (const a of valid) {
    const k = a.c + ':' + a.n;
    const s = byNote.get(k) || { c: a.c, n: a.n, tot: 0, ng: 0 };
    s.tot++; if (!a.ok) s.ng++;
    byNote.set(k, s);
  }
  const weak = [...byNote.values()].filter(s => s.tot >= 3 && s.ng > 0)
    .sort((a, b) => b.ng / b.tot - a.ng / a.tot || b.tot - a.tot).slice(0, 6);
  const nm = id => { const n = T.parseNote(id); return T.nameOf(n.letter, settings.nameStyle) + n.octave; };
  $('#statsBody').innerHTML = valid.length ? `
    <div class="stat-grid">
      <div><span class="label">総回答</span><b class="num">${valid.length}</b></div>
      <div><span class="label">正解率</span><b class="num">${Math.round(100 * ok / valid.length)}%</b></div>
      <div><span class="label">平均</span><b class="num">${fmtSec(avg)}</b></div>
      <div><span class="label">ト音記号</span><b class="num">${per('treble')}</b></div>
      <div><span class="label">ヘ音記号</span><b class="num">${per('bass')}</b></div>
      <div><span class="label">音だけ</span><b class="num">${per('ear')}</b></div>
      <div><span class="label">連続日数</span><b class="num">${S.streak(answers).days}日</b></div>
      <div><span class="label">今日</span><b class="num">${S.countByDay(answers).get(S.localDate()) || 0}問</b></div>
      <div><span class="label">練習した日</span><b class="num">${S.countByDay(answers).size}日</b></div>
      <div><span class="label">声の聞き取り</span><b class="num">${voiceRate()}</b></div>
    </div>
    <div class="field"><div class="label">苦手な音（3回以上出た音のまちがえ率）</div>
      <div class="weak-list">${weak.length ? weak.map(s => `
        <div class="weak-row"><span>${CLEF_SHORT[s.c] || ''}・${nm(s.n)}</span><span class="bar"><i style="width:${Math.round(100 * s.ng / s.tot)}%"></i></span><span class="num">${Math.round(100 * s.ng / s.tot)}%</span></div>`).join('') : '<p class="hint">まだ苦手な音はありません。</p>'}
      </div>
    </div>
    <p class="hint">グラフや日別の記録、苦手克服モードは次の更新で追加します。</p>`
    : '<p class="hint">まだ記録がありません。まずは1回、練習してみましょう。</p>';
}

/* ---------------- 回答ボタン（白鍵） ---------------- */
function buildKeys() {
  const wrap = $('#keys');
  const sub = settings.nameStyle === 'solfege' ? 'letter' : 'solfege';
  let html = '';
  for (let i = 0; i < 7; i++) {
    html += `<button class="wkey" data-letter="${i}" aria-label="${T.nameOf(i, settings.nameStyle)}">
      <b>${T.nameOf(i, settings.nameStyle)}</b><small>${T.nameOf(i, sub)}</small></button>`;
  }
  // 飾りの黒鍵（ド#・レ#・ファ#・ソ#・ラ#）。将来の♯/♭の回答用に位置を合わせてある
  for (const after of [1, 2, 4, 5, 6]) html += `<span class="bkey" style="left:calc(${(after * 100) / 7}% - 4.1%)"></span>`;
  wrap.innerHTML = html;
}
$('#keys').addEventListener('pointerdown', e => {
  const b = e.target.closest('.wkey');
  if (!b) return;
  e.preventDefault();
  piano.unlock();
  answer(+b.dataset.letter, 'tap');
});
// pointer イベントのない古い端末向け
$('#keys').addEventListener('click', e => {
  if (window.PointerEvent) return;
  const b = e.target.closest('.wkey');
  if (b) answer(+b.dataset.letter, 'tap');
});

/* ---------------- 練習 ---------------- */
function sessionConfig(over = {}) {
  return Object.assign({
    score: settings.score, level: settings.level, custom: settings.custom,
    count: settings.count, mode: settings.mode, stopOnMiss: settings.stopOnMiss,
  }, over);
}

/* 音だけのモードでは、同じ高さの音を1つにまとめる */
function earPool(pool) {
  const seen = new Map();
  for (const p of pool) {
    const id = T.toId(p.note);
    if (!seen.has(id)) seen.set(id, { clef: 'ear', note: p.note, key: 'ear:' + id });
  }
  return [...seen.values()].sort((a, b) => T.midiOf(a.note) - T.midiOf(b.note));
}

async function startSession(over = {}) {
  piano.unlock();  // タップの中で音を使えるようにする（iPhone など）
  const cfg = sessionConfig(over);
  const mode = cfg.mode === 'voice' ? 'see' : cfg.mode;
  let pool = over.pool || Q.buildPool(cfg);
  if (mode === 'hear' && !over.pool) pool = earPool(pool);
  if (!pool.length) { toast('出題できる音がありません。音域を見直してください'); return; }
  const layout = Q.layoutOf(cfg);
  const ranges = mode === 'hear' ? null : (over.pool ? rangesOfPool(pool) : Q.stepRanges(cfg));
  let useVoice = cfg.mode === 'voice' || settings.input === 'voice';
  if (useVoice && !speechSupported()) {
    useVoice = false;
    toast('このブラウザは音声認識に対応していないので、ボタンで答えてください', 4500);
  }
  voice.stop();
  voice.style = settings.nameStyle;
  session = {
    cfg, mode, recMode: cfg.mode === 'voice' ? 'voice' : mode, voice: useVoice, voiceFails: 0,
    pool, layout, view: ranges ? viewFor(layout, ranges) : null,
    history: [], answers: [], combo: 0, q: null, startT: 0, locked: true, timer: null,
    weak: !!over.weak, token: 0, replays: 0,
  };
  buildKeys();
  show('play');
  $('#staff').classList.toggle('hidden', mode === 'hear');
  $('#listen').classList.toggle('hidden', mode !== 'hear');
  $('#btnRef').classList.toggle('hidden', mode !== 'hear');
  $('#mic').classList.toggle('hidden', !useVoice);
  setMic('', '準備中…');
  $('#staff').innerHTML = '<div class="loading">楽譜を準備しています…</div>';
  const waits = [];
  if (mode !== 'hear') waits.push(waitVexFlow());
  if (mode !== 'see' || settings.playAfter) waits.push(piano.preload(pool.map(p => T.midiOf(p.note))));
  try {
    await Promise.all(waits);
  } catch (e) {
    $('#staff').innerHTML = `<div class="loading">${e.message}</div>`;
    return;
  }
  nextQuestion();
}

function rangesOfPool(pool) {
  const out = {};
  for (const p of pool) {
    const s = T.staffStep(p.note, p.clef);
    const r = out[p.clef] || [s, s];
    out[p.clef] = [Math.min(r[0], s), Math.max(r[1], s)];
  }
  return out;
}

function drawCurrent(color) {
  const q = session.q;
  renderQuestion(window.VexFlow, $('#staff'), {
    layout: session.layout, clef: q.clef, note: q.note, view: session.view,
    ink: cssVar('--paper-ink') || '#222', noteColor: color,
  });
}

function nextQuestion() {
  clearTimeout(session.timer);
  const token = ++session.token;
  voice.stop();
  const total = session.cfg.count;
  const done = answeredCount();
  if (total && done >= total) return finishSession();
  const stats = Q.noteStats(answers);
  const q = Q.pickNext(session.pool, { stats, history: session.history, weak: session.weak });
  session.q = q;
  session.history.push(q);
  $$('.wkey').forEach(k => k.classList.remove('ok', 'ng', 'hint', 'press'));
  $('#btnNext').classList.add('hidden');
  $('#sheetMsg').classList.remove('show');
  $('#sheet').classList.remove('ok', 'ng');
  $('#feedback').innerHTML = '&nbsp;';
  session.replays = 0;
  const mode = session.mode;
  if (mode !== 'hear') drawCurrent();
  $('#btnReplay').classList.toggle('hidden', mode === 'see');
  $('#progText').textContent = total ? `${done + 1}/${total}` : `${done + 1}問目`;
  $('#progBar').style.width = total ? `${(100 * done) / total}%` : `${Math.min(100, done * 2)}%`;
  const begin = () => {
    if (!session || session.token !== token) return;
    session.startT = performance.now();
    session.locked = false;
    if (session.voice) listen(token);
  };
  const withSound = mode === 'hear' || (mode === 'both' && settings.autoPlay);
  if (withSound) {
    // 音が鳴り始めた瞬間から時間を計る
    playCurrent().then(t0 => {
      const wait = t0 && piano.ctx ? Math.max(0, (t0 - piano.ctx.currentTime) * 1000) : 0;
      setTimeout(begin, wait);
    }, err => { toast(err.message, 4000); begin(); });
  } else {
    // 描画が画面に出てから時間を計る
    requestAnimationFrame(() => requestAnimationFrame(begin));
  }
}

function answeredCount() {
  return session.answers.filter(a => a.v !== 'fail').length;
}

/* ---------- 音声回答 ---------- */
function setMic(state, text) {
  const m = $('#mic');
  m.classList.toggle('on', state === 'on');
  m.classList.toggle('warn', state === 'warn');
  $('#micText').textContent = text;
}

const VOICE_ERRORS = {
  'not-allowed': 'マイクの使用が許可されていません。ブラウザの設定でマイクを許可するか、ボタンで答えてください',
  'service-not-allowed': 'このブラウザでは音声認識を使えません。ボタンで答えてください',
  'audio-capture': 'マイクが見つかりません。ボタンで答えてください',
  'network': '音声認識に接続できません（ネット接続が必要です）。ボタンで答えてください',
  'unsupported': 'このブラウザは音声認識に対応していません。ボタンで答えてください',
  'start-failed': '音声認識を始められませんでした。ボタンで答えてください',
};

function listen(token) {
  if (!session || !session.voice || session.token !== token || session.locked) return;
  voice.start({
    onState: st => { if (session && session.token === token && !session.locked) setMic(st === 'listening' ? 'on' : '', st === 'listening' ? '聞いています…' : '…'); },
    onMatch: (letter, heard) => {
      if (!session || session.token !== token) return;
      session.voiceFails = 0;
      answer(letter, 'voice', { heard });
    },
    onMiss: heard => {
      if (!session || session.token !== token || session.locked) return;
      // 聞き取れなかった：まちがいとは別に記録して、同じ問題でもう一度聞く
      const q = session.q;
      const rec = baseRecord(q, -1, false, 'voice');
      rec.v = 'fail'; rec.heard = heard.slice(0, 40);
      answers.push(rec); session.answers.push(rec); S.saveAnswers(answers);
      session.voiceFails++;
      setMic('warn', `「${heard}」と聞こえました。もう一度どうぞ`);
      setTimeout(() => listen(token), 700);
    },
    onSilence: () => setTimeout(() => listen(token), 150),
    onError: code => {
      if (!session || session.token !== token) return;
      session.voice = false;
      setMic('warn', 'ボタンで答えてください');
      toast(VOICE_ERRORS[code] || ('音声認識のエラー（' + code + '）。ボタンで答えてください'), 5000);
    },
  });
}

function baseRecord(q, letter, ok, input) {
  return {
    id: S.newAnswerId(), t: Date.now(), d: S.localDate(), m: session.recMode, l: session.mode === 'hear' ? 'none' : session.layout,
    c: q.clef, n: T.toId(q.note), a: letter, ok, ms: Math.round(performance.now() - session.startT), i: input,
    lv: session.weak ? 'weak' : session.cfg.level,
  };
}

function playCurrent(opts) {
  if (!session || !session.q) return Promise.resolve(null);
  const el = $('#listen');
  el.classList.add('playing');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('playing'), 1800);
  return piano.play(T.midiOf(session.q.note), opts);
}

const TIPS = {
  'treble:G4': 'ト音記号の渦巻きが巻きつく線がソ',
  'bass:F3': 'ヘ音記号の2つの点ではさむ線がファ',
  'treble:C4': '中央のド（ト音記号の下第1線）',
  'bass:C4': '中央のド（ヘ音記号の上第1線）',
};

function answer(letter, input, extra = {}) {
  if (!session || session.locked || !session.q) return;
  session.locked = true;
  voice.stop();
  const q = session.q;
  const ok = letter === q.note.letter;
  const rec = baseRecord(q, letter, ok, input);
  if (input === 'voice') { rec.v = 'ok'; rec.heard = String(extra.heard || '').slice(0, 40); }
  if (session.voice) setMic('', input === 'voice' ? `「${extra.heard}」` : '…');
  if (session.replays) rec.rp = session.replays;
  if (session.mode !== 'see' || settings.playAfter) playCurrent({ dur: 1.1 }).catch(() => {});
  $('#btnReplay').classList.remove('hidden');
  answers.push(rec);
  session.answers.push(rec);
  S.saveAnswers(answers);

  const keyEl = $(`.wkey[data-letter="${letter}"]`);
  const right = T.nameOf(q.note.letter, settings.nameStyle);
  let where;
  if (q.clef === 'ear') {
    where = T.isMiddleC(q.note) ? '中央のド' : `${T.toId(q.note)}（中央のドから${T.midiOf(q.note) > 60 ? '上' : '下'}）`;
  } else {
    const step = T.staffStep(q.note, q.clef);
    where = (session.layout === 'grand' ? (q.clef === 'treble' ? '上段・' : '下段・') : '') + T.positionLabel(step);
  }
  const tip = TIPS[q.clef + ':' + T.toId(q.note)];
  if (ok) {
    session.combo++;
    keyEl && keyEl.classList.add('ok');
    $('#sheet').classList.add('ok');
    if (session.mode !== 'hear') drawCurrent(cssVar('--ok'));
    $('#feedback').innerHTML = `<span class="ans ok">${right}</span><small>${where}${tip ? '｜' + tip : ''}</small>`;
    $('#comboText').textContent = session.combo >= 3 ? `${session.combo}連続` : '';
    session.timer = setTimeout(nextQuestion, session.mode === 'hear' ? 900 : (tip ? 750 : 450));
  } else {
    session.combo = 0;
    $('#comboText').textContent = '';
    keyEl && keyEl.classList.add('ng');
    const rk = $(`.wkey[data-letter="${q.note.letter}"]`);
    rk && rk.classList.add('hint');
    $('#sheet').classList.add('ng');
    if (session.mode !== 'hear') drawCurrent(cssVar('--ng'));
    $('#feedback').innerHTML = `<span class="ng">正解は <span class="ans">${right}</span>（${T.toId(q.note)}）</span><small>${where}${tip ? '｜' + tip : ''}</small>`;
    if (session.cfg.stopOnMiss) {
      $('#btnNext').classList.remove('hidden');
      $('#btnNext').focus({ preventScroll: true });
    } else {
      session.timer = setTimeout(nextQuestion, session.mode === 'hear' ? 1900 : 1500);
    }
  }
}
$('#btnNext').addEventListener('click', () => nextQuestion());
$('#btnReplay').addEventListener('click', () => {
  piano.unlock();
  if (session && !session.locked) session.replays++;
  playCurrent().catch(err => toast(err.message));
});
$('#btnRef').addEventListener('click', () => { piano.unlock(); piano.play(60, { dur: 1.2 }).catch(err => toast(err.message)); });

function finishSession() {
  clearTimeout(session.timer);
  voice.stop();
  const s = Q.summarize(session.answers);
  $('#resRate').textContent = Math.round(s.rate * 100);
  $('#resCorrect').textContent = `${s.correct}/${s.answered}`;
  $('#resTime').textContent = fmtSec(s.avgMs);
  $('#resCombo').textContent = s.bestCombo;
  let msg;
  if (s.rate >= 0.95 && s.avgMs && s.avgMs < 1800) msg = 'すばらしい初見力。音域を広げてみる？';
  else if (s.rate >= 0.9) msg = 'ほとんど迷わず読めています。この調子で。';
  else if (s.rate >= 0.7) msg = 'いい感じ。まちがえた音だけ、もう一周しておこう。';
  else msg = '最初はみんなここから。毎日少しずつで、ちゃんと読めるようになります。';
  const today = S.countByDay(answers).get(S.localDate()) || 0;
  if (today >= settings.dailyGoal && today - s.total < settings.dailyGoal) msg += ' 今日の目標、達成です！';
  $('#resMsg').textContent = msg;
  const seen = new Set();
  const misses = s.mistakes.filter(a => !seen.has(a.c + a.n) && seen.add(a.c + a.n));
  $('#resMistakes').innerHTML = misses.map(a => {
    const n = T.parseNote(a.n);
    return `<span class="miss">${CLEF_SHORT[a.c] || ''}・${T.nameOf(n.letter, settings.nameStyle)}${n.octave}</span>`;
  }).join('');
  $('#btnRetryMiss').hidden = !misses.length;
  session.lastMisses = misses.map(a => ({ clef: a.c, note: T.parseNote(a.n), key: a.c + ':' + a.n }));
  session.locked = true;
  show('result');
  renderHome();
}

$('#btnQuit').addEventListener('click', () => {
  if (!session) return show('home');
  clearTimeout(session.timer);
  voice.stop();
  if (answeredCount()) finishSession();
  else { session = null; renderHome(); show('home'); }
});
$('#btnAgain').addEventListener('click', () => startSession());
$('#btnHome').addEventListener('click', () => { renderHome(); show('home'); });
$('#btnRetryMiss').addEventListener('click', () => {
  const misses = session && session.lastMisses;
  if (!misses || !misses.length) return;
  // まちがえた音だけで出題。1音しかないときは直前と同じ音を避けられないので、近くの音を混ぜる
  let pool = misses;
  if (pool.length === 1) {
    const m = pool[0];
    const i = T.diatonicIndex(m.note);
    pool = [m, ...[-1, 1].map(d => { const n = T.fromDiatonicIndex(i + d); return { clef: m.clef, note: n, key: m.clef + ':' + T.toId(n) }; })];
  }
  const ear = pool.every(p => p.clef === 'ear');
  const grand = pool.some(p => p.clef === 'treble') && pool.some(p => p.clef === 'bass');
  startSession({
    pool, score: ear ? settings.score : grand ? 'grand' : pool[0].clef,
    mode: ear ? 'hear' : (session.mode === 'hear' ? 'see' : session.recMode),
    count: Math.min(10, Math.max(5, pool.length * 2)), weak: true,
  });
});

/* ---------------- キーボード操作（PC） ---------------- */
const LETTER_KEYS = { c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, b: 6 };
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const playing = $('#play').classList.contains('on');
  if (e.key === 'Escape') {
    if (!$$('.sheet-overlay').every(o => o.hidden)) { closeSheets(); return; }
    if (playing) $('#btnQuit').click();
    return;
  }
  if (!playing) return;
  if ((e.key === 'Enter' || e.key === ' ') && !$('#btnNext').classList.contains('hidden')) { e.preventDefault(); nextQuestion(); return; }
  if (e.key === 'r' || e.key === 'R') { $('#btnReplay').click(); return; }
  let letter = null;
  if (/^[1-7]$/.test(e.key)) letter = +e.key - 1;
  else if (LETTER_KEYS[e.key.toLowerCase()] !== undefined) letter = LETTER_KEYS[e.key.toLowerCase()];
  if (letter === null) return;
  e.preventDefault();
  const k = $(`.wkey[data-letter="${letter}"]`);
  if (k) { k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 120); }
  answer(letter, 'key');
});

/* ---------------- 起動 ---------------- */
applyTheme();
buildKeys();
renderHome();
waitVexFlow().catch(() => {});
