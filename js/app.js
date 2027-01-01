/* Piano Note Trainer — 画面とアプリの流れ */
import * as T from './theory.js?v=202701010015';
import * as Q from './quiz.js?v=202701010015';
import * as S from './store.js?v=202701010015';
import { renderQuestion, viewFor } from './staff.js?v=202701010015';
import { VoiceAnswer, speechSupported } from './speech.js?v=202701010015';
import * as ST from './stats.js?v=202701010015';
import { DriveSync, trimRead } from './sync.js?v=202701010015';
import { MidiInput, midiSupported, judgeKey, letterOfMidi, octaveOfMidi } from './midi.js?v=202701010015';
import * as G from './gachan.js?v=202701010015';
import * as SH from './shop.js?v=202701010015';
import { createTrophies } from './trophy-app.js?v=202701010015';
import { createRecitals } from './recital-app.js?v=202701010015';
import { createParty } from './party-app.js?v=202701010015';
import { createOmikuji } from './omikuji-app.js?v=202701010015';
import * as GD from './garden.js?v=202701010015';
import { createGuests } from './guests-app.js?v=202701010015';
import * as RM from './room.js?v=202701010015';
import { createGachanUi, thumb, fitThumbs } from './gachan-ui.js?v=202701010015';
import * as FX from './sparkle.js?v=202701010015';
import * as PF from './profile.js?v=202701010015';
import * as LT from './letter.js?v=202701010015';
import * as QU from './quest.js?v=202701010015';
import { LINES, songOf } from './gachan-lines.js?v=202701010015';
import * as K from './keyboard.js?v=202701010015';
import { PianoMic, micSupported } from './mic.js?v=202701010015';
import { Piano } from './audio.js?v=202701010015';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

let settings = S.loadSettings();
/* 電子ピアノ（USB）で答える機能はいったん選べないようにする（対応した鍵盤がないため）。戻すときは true に */
const SHOW_MIDI = false;
const fixInput = () => { if (!SHOW_MIDI && settings.input === 'midi') settings.input = 'tap'; };
fixInput();
let answers = S.loadAnswers();
let session = null;
const piano = new Piano();
const voice = new VoiceAnswer();
const midi = new MidiInput();

/* ---------- Google ドライブ同期 ---------- */
const SYNC_LABELS = {
  off: '未接続', need: '再接続', ok: '同期済み', dirty: '未同期', busy: '同期中', bad: 'エラー',
};
const drive = new DriveSync({
  getData: () => ({ settings, answers }),
  setData: ({ settings: s2, answers: a2, added }) => {
    const themeChanged = s2.theme !== settings.theme;
    settings = s2;
    answers = a2;
    try { localStorage.setItem('pnt_settings_v1', JSON.stringify(settings)); } catch (e) {}
    S.saveAnswers(answers);
    piano.setVolume(settings.volume);
    if (themeChanged) applyTheme();
    if (added > 0) toast(`ドライブから記録を${added}件読み込みました`);
    if (!session || screen === 'home') renderHome(); else homeStale = true;
  },
  onState: (state, msg) => {
    renderSyncChip(state);
    if (state === 'ok' && !syncSettled) { syncSettled = true; tryDeliverDaily(); }
    if (msg && state === 'bad') toast(msg, 6000);
    renderDriveBox();
  },
  onBooted: () => homeNews(),
});
function renderSyncChip(state = drive.state) {
  const c = $('#syncChip');
  if (!c) return;
  $('#syncText').textContent = SYNC_LABELS[state] || '未接続';
  c.dataset.state = state;
  c.setAttribute('aria-label', `Google ドライブ：${SYNC_LABELS[state] || '未接続'}`);
}
function renderDriveBox() {
  const st = $('#driveStatus');
  if (!st) return;
  const t = drive.lastSync ? new Date(drive.lastSync) : null;
  const when = t ? `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` : '';
  const texts = {
    off: 'まだつないでいません。',
    need: 'つなぎ直しが必要です。右上の「再接続」を押してください（記録はこの端末に残っています）。',
    ok: `同期済み${when ? '（' + when + '）' : ''}。`,
    dirty: '同期を待っています…',
    busy: '同期しています…',
    bad: 'うまく同期できませんでした。もう一度押してみてください。',
  };
  st.textContent = drive.available ? (texts[drive.state] || '') : 'ログイン用の部品を読み込めませんでした。通信を確認して再読み込みしてください。';
  $('#btnDrive').textContent = drive.linked ? '今すぐ同期' : 'Google ドライブと同期';
  $('#btnDriveOff').hidden = !drive.linked;
}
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

/* ---------- 画面の切りかえ ----------
 * 画面は index.html の main.screen。1つだけが出ていて、下のメニューは練習中のほかはいつも見えている。
 * 上に重なる窓（.sheet-overlay）は、ログインボーナスとトロフィーのお知らせだけ。
 * 端末の「戻る」：ホームのほかの画面にいるあいだ、履歴を1つだけ足しておき、戻ったら goBack と同じ動きをする */
const MENU_OF = { setupOverlay: 'btnSetup', trophyOverlay: 'btnTrophy', statsOverlay: 'btnStats', settingsOverlay: 'btnSettings' };   // ほかの画面は「ホーム」が光る
const isPage = id => $('#' + id).classList.contains('page');
let screen = 'home', cameFrom = 'home', homeY = 0, homeStale = false;
function show(id, { menu = MENU_OF[id] || 'btnGoHome' } = {}) {
  const prev = screen;
  if (id !== prev) {
    if (prev === 'home') homeY = window.scrollY || 0;
    if (prev === 'gcStatusOverlay') { const m = gcUi.leave(); if (m) toast(m); }
    // もどる先：結果の画面や、メニューの画面（成績など）から開いた時は、そこへ。ほかはホームへ
    if (prev === 'rcStage') recitals.stop();
    if (prev === 'bdStage') party.stop();
    if (prev === 'omStage') omikuji.stop();
    if (id === 'certOverlay') cameFrom = 'recitalOverlay';
    else if (isPage(id)) cameFrom = prev === 'result' || (MENU_OF[prev] && !MENU_OF[id]) ? prev : 'home';
  }
  screen = id;
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  $('#menu').hidden = id === 'play' || id === 'rcStage' || id === 'bdStage' || id === 'omStage';   // 練習中と、発表会のステージだけは、押しまちがいで止まらないように出さない
  $$('#menu .menu-item').forEach(b => (b.id === menu ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  const back = $(`#${id} [data-back]`);
  if (back) back.hidden = !!MENU_OF[id] && cameFrom === 'home';
  if (prev === 'certOverlay' && id !== prev) recitals.stop();
  window.scrollTo(0, id === 'home' && isPage(prev) ? homeY : 0);
  if (id === prev) return;
  markHistory();
  if (isPage(id)) { const t = $(`#${id} h2`); if (t) t.focus({ preventScroll: true }); }
  if (id === 'home') arriveHome();
}
/* ホームにもどった時：ほかの画面にいるあいだに待たせていた物（同期の分・ボーナス・手紙・トロフィー）を出す */
function arriveHome() {
  if (homeStale) { homeStale = false; renderHome(); return; }
  homeNews();
}
/* ホームのお知らせを、1つずつ順に：ログインボーナス → お祝いの日の招待状・お正月のおみくじ → 手紙・トロフィー・お客さん */
const showTurn = () => party.turn() || omikuji.turn();
function homeNews() { if (!tryBonus() && !party.check() && !omikuji.check()) { tryDeliverDaily(); checkTrophies(); } }
function goBack() { if (isPage(screen)) show(cameFrom); }

const inHistory = () => { try { return !!(history.state && history.state.pntAway); } catch { return false; } };
let away = inHistory(), popping = 0;
function markHistory() {
  if (popping) return;   // もどっているとちゅう。終わってから popstate で合わせる
  const want = screen !== 'home';
  try {
    if (want && !away) { history.pushState({ pntAway: 1 }, ''); away = true; }
    else if (!want && away) { popping = setTimeout(settleHistory, 600); history.back(); }
  } catch { /* 履歴を使えない環境 */ }
}
function settleHistory() { clearTimeout(popping); popping = 0; away = inHistory(); markHistory(); }
window.addEventListener('popstate', () => {
  if (popping) return settleHistory();
  const was = away;
  away = inHistory();
  if (!was || away) return;
  // 端末の「戻る」が押された
  if (openSheets().some(canClose)) closeSheets();
  else if (screen === 'play') $('#btnQuit').click();
  else show(isPage(screen) ? cameFrom : 'home');
  markHistory();   // まだホームでなければ、次の「戻る」のために足し直す
});

function openSheets() { return $$('.sheet-overlay').filter(o => !o.hidden); }
/* ログインボーナスの窓だけは、「受け取る」でしか閉じない（外側のタップ・Esc・端末の「戻る」では閉じない） */
const canClose = o => o.id !== 'bonusOverlay' && o.id !== 'bdInvite' && o.id !== 'omInvite';   // お祝いの招待状とお正月のごあいさつも、「あとで」でとじる
function closeSheets() { openSheets().filter(canClose).forEach(o => (o.hidden = true)); }
$$('.sheet-overlay').forEach(o => {
  o.addEventListener('click', e => { if (canClose(o) && (e.target === o || e.target.closest('[data-close]'))) o.hidden = true; });
});
document.addEventListener('click', e => { if (e.target.closest('[data-back]')) goBack(); });
$('#btnGoHome').addEventListener('click', () => show('home'));

function recoSig(x) { return [x.mode, x.level === 'advanced' ? 'grand' : x.score, x.level, x.accidentals || 'none', x.keySig || 0].join('|'); }
function persistSettings() {
  const sig = recoSig(settings);
  if (settings.recoSig === undefined) settings.recoSig = sig;
  else if (settings.recoSig !== sig) { settings.recoSig = sig; settings.recoSince = Date.now(); }
  S.saveSettings(settings);
  if (typeof drive !== 'undefined') drive.schedule();
}

const CLEF_SHORT = { treble: 'ト', bass: 'ヘ', ear: '耳' };
function fmtSec(ms) { return ms == null ? '-' : (ms / 1000).toFixed(1) + '秒'; }

const LEVEL_NAMES = { beginner: '初級', intermediate: '中級', advanced: '上級', expert: '発展', custom: '音域指定' };
const MODE_NAMES = { see: '', hear: '音を聴いて', both: '楽譜と音', voice: '声で答える' };
const SCORE_NAMES = { treble: 'ト音記号', bass: 'ヘ音記号', grand: '大譜表' };

/* メロディ・和音は1問に何音もあるので、問題数を少なめにする（メロディ：4分の1、和音：2分の1） */
function questionCount(c) {
  if (!c.count) return 0;
  if (c.qtype === 'melody') return Math.max(2, Math.ceil(c.count / 4));
  if (c.qtype === 'chord') return Math.max(3, Math.ceil(c.count / 2));
  return c.count;
}
function presetText() {
  const score = settings.level === 'advanced' ? 'grand' : settings.score;
  const cnt = !settings.count ? 'エンドレス' : settings.qtype === 'melody' ? questionCount(settings) + '曲' : settings.qtype === 'chord' ? questionCount(settings) + '問' : settings.count + '問';
  let mode = MODE_NAMES[settings.mode] ? MODE_NAMES[settings.mode] + '・' : '';
  if (settings.mode !== 'voice' && settings.input === 'voice') mode += '声で・';
  if (settings.mode !== 'voice' && settings.input === 'midi') mode += '鍵盤で・';
  if (settings.mode !== 'voice' && settings.input === 'mic') mode += 'ピアノの音で・';
  let extra = '';
  if ((settings.accidentals || 'none') !== 'none') extra += '・♯♭';
  if (settings.keySig && settings.mode !== 'hear') extra += '・調号';
  const qt = settings.qtype || 'single';
  if (qt === 'single' && settings.dual && settings.mode !== 'hear' && (settings.score === 'grand' || settings.level === 'advanced')) extra += '・上下同時';
  if (qt === 'single' && settings.wide) extra += '・とぶ音多め';
  if (qt === 'melody') mode = 'メロディ・' + mode;
  if (qt === 'chord') mode = '和音・' + mode;
  if (settings.mode === 'hear') return `${mode}${LEVEL_NAMES[settings.level]}${extra}・${cnt}`;
  return `${mode}${SCORE_NAMES[score]}・${LEVEL_NAMES[settings.level]}${extra}・${cnt}`;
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
  else txt = `<b class="num">${st.days}</b>日つづいています。今日弾けば${st.days + 1}日目。`;
  $('#streakText').innerHTML = txt;

  $('#presetText').textContent = presetText();
  $$('.quick .chip').forEach(b => b.classList.toggle('on', b.dataset.score === (settings.level === 'advanced' ? 'grand' : settings.score)));
  $('#whisper').textContent = whisper();
  const best = ST.taBests(answers).get(ST.configKey(sessionConfig()));
  $('#taBest').textContent = best ? `自己ベスト ${best.correct}問` : 'いまの設定で何問読める？';
  renderReco($('#recoHome'), true);
  recitals.renderHome();
  if (screen === 'guestOverlay') guests.refresh();
  if (screen === 'recitalOverlay') recitals.render();   // 同期で、ほかの端末の賞状がとどいた時
  renderGachan();
}

/* ---------------- がちゃん ---------------- */
const K_GC_RECENT = 'pnt_gc_recent_v1';
function gcRecent() { try { return JSON.parse(localStorage.getItem(K_GC_RECENT)) || []; } catch { return []; } }
function gcRemember(line) {
  if (!line) return;
  const r = gcRecent().filter(t => t !== line.raw);
  r.push(line.raw);
  localStorage.setItem(K_GC_RECENT, JSON.stringify(r.slice(-120)));
}
let gcBubbleTimer = null;
function gcSay(line, ms = 9000) {
  if (!line) return;
  gcRemember(line);
  guests.quiet();
  const b = $('#gcBubble');
  b.textContent = line.text;
  b.classList.add('show');
  clearTimeout(gcBubbleTimer);
  gcBubbleTimer = setTimeout(() => b.classList.remove('show'), ms);
}
let gcSceneKey = '';
/* タイムアタックはいったん隠す（記録は残す）。戻すときは true にして、index.html の #btnTA の hidden を外す */
const SHOW_TA = false;
const gcExp = list => G.expOf(list, { questDays: QU.questDays(list).length });
/* 開発者モード：レベル・そうび・庭・飾り・特徴・スキルを全部解放して「見るだけ」。
 * 練習の記録・本当のレベル・ドライブのデータは変えない。この端末だけの設定（ドライブには同期しない）。
 * 入口（設定の「開発者モード」）は、合言葉つきのリンクを開いた端末にだけ出る。
 * コードに書いてあるのは合言葉の SHA-256 だけで、合言葉そのものは書かない。 */
const DEV_KEY = 'pnt-dev-all', DEV_UNLOCK = 'pnt-dev-unlocked';
const DEV_HASH = 'ec6272f740ccf9f8a16b10e2aa4095f523c820f4ab1f6ba18fa5249fc8ad4c8a';
function devUnlocked() { try { return localStorage.getItem(DEV_UNLOCK) === DEV_HASH; } catch { return false; } }
function devMode() { try { return devUnlocked() && localStorage.getItem(DEV_KEY) === '1'; } catch { return false; } }
/* リンクの #dev=合言葉 を確かめて、この端末で開発者モードを使えるようにする。#dev=lock で消す。どちらもアドレスから合言葉を消す */
async function devFromLink() {
  const m = /(?:^#|&)dev=([^&]+)/.exec(location.hash || '');
  if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 古い環境 */ }
  if (m[1] === 'lock') { devForget(); toast('この端末から開発者モードを消しました'); return; }
  let hex = '';
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(decodeURIComponent(m[1])));
    hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch { return; }
  if (hex !== DEV_HASH) return;
  try { localStorage.setItem(DEV_UNLOCK, DEV_HASH); } catch { return; }
  renderSettingsDev();
  toast('この端末で開発者モードを使えるようにしました（設定のいちばん下）');
}
function devForget() {
  try { localStorage.setItem(DEV_UNLOCK, ''); localStorage.setItem(DEV_KEY, '0'); } catch { /* 保存できない環境 */ }
  renderSettingsDev();
  gcSceneKey = '';
  renderGachan();
}
function renderSettingsDev() {
  const f = $('#devField');
  if (!f) return;
  f.hidden = !devUnlocked();
  $('#chkDev').checked = devMode();
}
function setDevMode(on) {
  try { localStorage.setItem(DEV_KEY, on ? '1' : '0'); } catch { /* 保存できない環境 */ }
  gcSceneKey = '';
  renderGachan();
  renderGcStatus();
}
function realLevel() { return G.levelOf(gcExp(answers)); }
function gcLevel() { return devMode() ? G.levelOf(1e9) : realLevel(); }
function questInfo() {
  const day = S.localDate();
  const p = QU.questProgress(day, answers);
  return { ...p, streak: QU.questStreak(answers, day) };
}
function renderQuest(qi) {
  const el = $('#gcQuest');
  if (!el) return;
  el.classList.toggle('done', qi.complete);
  $('#gcqText').textContent = qi.quest.text;
  $('#gcqNum').textContent = `${qi.done}/${qi.target}`;
  $('#gcqBar').style.width = `${Math.round((100 * qi.done) / qi.target)}%`;
  const parts = [];
  if (qi.streak.current) parts.push(`${qi.streak.current}日続いています`);
  if (qi.streak.best > qi.streak.current) parts.push(`最長 ${qi.streak.best}日`);
  parts.push(qi.complete ? `きょうのおつかい完了（♪${SH.PAY.quest}）` : `できたら ♪${SH.PAY.quest}`);
  $('#gcqMeta').textContent = parts.join('・');
}
/* 庭（または家の中）の絵と、音符の残り。中身が変わったときだけ描き直す */
let inRoom = '', roomMove = 0, roomSaid = '';   // inRoom=いまいる部屋（'' なら庭）
function roomNow() { return RM.roomOf(settings, ownedNow()); }
const pctOf = ([x, y, w, h], top, H) => `left:${GD.pct(x, 1200)};top:${GD.pct(y - top, H)};width:${GD.pct(w, 1200)};height:${GD.pct(h, H)}`;
function sceneHtml(room) {
  const now = new Date(), hour = now.getHours(), base = { wear: wearNow(), home: homeNow(), hour, month: now.getMonth() + 1, face: hour >= 22 || hour < 5 ? 'sleep' : 'smile' };
  if (!room) return GD.gardenHtml({ ...base, garden: gardenNow() });
  const items = roomNow(), html = RM.roomHtml({ ...base, room, items });
  return html.includes('rm-inbed') ? RM.roomHtml({ ...base, room, items, face: 'sleep' }) : html;
}
function renderScene() {
  const home = homeNow(), rooms = RM.roomsFor(home);
  if (inRoom && !rooms.some(r => r.id === inRoom)) inRoom = 'main';
  const html = sceneHtml(inRoom), key = `${home}|${inRoom}|${html}`;   // 家が大きくなると、絵が同じ部屋でも、行ける部屋がふえる
  if (key !== gcSceneKey) {
    if (gardenRun) gardenRun.stop();
    $('#gcScene').innerHTML = inRoom ? html.replace(/decoding="async"/g, 'decoding="sync"') : html;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const asleep = !!$('#gcScene .rm-inbed');
    gardenRun = GD.startGarden($('#gcScene .gd'), { reduced, night: asleep || new Date().getHours() >= 22 || new Date().getHours() < 5, walk: !asleep, range: () => guests.range() });
    gcSceneKey = key;
    // 家（庭）と、青い扉（部屋）をおす所。がちゃんをさわる所とは別のボタン
    const b = $('#btnHouse');
    b.style.cssText = inRoom ? pctOf(RM.DOOR, 0, 900) : pctOf(GD.homeRect(home), 100, 800);
    b.classList.toggle('in', !!inRoom);
    b.setAttribute('aria-label', inRoom ? '扉から庭に出る' : 'おうちの中に入る');
    b.firstElementChild.textContent = inRoom ? '庭へ出る' : '中に入る';
    const nav = $('#gcRooms');
    nav.hidden = !inRoom;
    for (const b of document.querySelectorAll('.gc-side')) {
      const to = besideRoom(+b.dataset.side);
      b.hidden = !to;
      if (to) b.setAttribute('aria-label', `となりの部屋へ：${RM.ROOMS.find(r => r.id === to).name}`);
    }
    nav.innerHTML = [['', '🌷 庭'], ...rooms.map(r => [r.id, r.name])].map(([id, n]) => `<button data-room="${id}" aria-pressed="${id === inRoom}">${n}</button>`).join('');
  }
  guests.paint();
  $('#gcNotesNum').textContent = fmtNotes(notesNow());
}
function renderGachan() {
  const lv = gcLevel();
  const now = new Date();
  const qi = questInfo();
  renderQuest(qi);
  renderScene();
  const bal = notesNow();
  // つぎに交換できそうな品
  const own = ownedNow();
  const next = SH.shopItems(S.localDate()).filter(i => !own.has(i.id)).sort((a, b) => a.price - b.price);
  const can = next.filter(i => i.price <= bal);
  $('#gcNext').textContent = devMode() ? `Lv ${lv.level}・開発者モード（全部の品を試せます）`
    : can.length ? `♪${fmtNotes(bal)}で「${can[can.length - 1].name}」と交換できるよ`
    : next.length ? `あと♪${next[0].price - bal}で「${next[0].name}」と交換できるよ（正解1問で♪${SH.PAY.ok}）`
    : 'おみせの品は全部そろいました';
  const seen = devMode() ? lv.level : settings.gachanSeen || 0;
  const days = S.countByDay(answers);
  const lastDay = [...days.keys()].filter(d => d !== S.localDate()).sort().pop();
  const daysSince = lastDay ? Math.round((new Date(S.localDate() + 'T12:00:00') - new Date(lastDay + 'T12:00:00')) / 86400000) : 0;
  const line = G.homeLine(LINES, {
    level: lv.level, seenLevel: seen || lv.level, now, total: answers.length, daysSince, st: lineState(),
    streak: S.streak(answers), today: days.get(S.localDate()) || 0, goal: settings.dailyGoal || 30,
    firstDay: [...days.keys()].sort()[0], quest: qi.quest.text, questDone: qi.complete,
  }, { recent: gcRecent() });
  gcSay(line, line && line.levelUp ? 14000 : 9000);
  if (line && line.levelUp) gcJump();
  if (!devMode() && seen !== lv.level) { settings.gachanSeen = lv.level; persistSettings(); }
  renderLetterBtn();
  party.renderHome(); omikuji.renderHome();
  homeNews();
}

/* ---------- ログインボーナス：その日はじめて開いたとき（ホームで）。来た日の合計で7日ごとにスタンプ ----------
 * 「受け取る」を押すまで窓は閉じず、押した時にはじめて受け取った日（settings.vis）として記録する。
 * 押さないまま閉じたり、ページが開き直ったりしても、まだの日は K_BONUS に残っていて、次に開いた時にまた出る（日付がかわっていれば、古い日から順に）。
 * 音符は通帳の「来た日」の行なので、2台で受け取っても1回分。手紙・トロフィー・お客さんのお知らせは、受け取ったあとに出る */
const K_BONUS = 'pnt_bonus_wait_v1';
let bonus = null, bonusAt = 0;   // いま窓に出している分と、出した時刻
/* まだ受け取っていない日（古い順）。きょうの分もここで足す */
function bonusDays() {
  let days = [];
  try { days = JSON.parse(localStorage.getItem(K_BONUS)) || []; } catch { /* こわれていたら、きょうの分だけ */ }
  const today = S.localDate(), got = settings.vis || [];
  return [...new Set([...(Array.isArray(days) ? days : []), today])].filter(d => /^\d{4}-\d\d-\d\d$/.test(d) && d <= today && !got.includes(d)).sort();
}
function keepBonusDays(days) { try { localStorage.setItem(K_BONUS, JSON.stringify(days)); } catch { /* 保存できない環境 */ } }
/* ログインボーナスの番か（出ている・これから出る）。番のあいだ、ほかのお知らせは待つ */
function bonusTurn() { return !!bonus || (!devMode() && $('#home').classList.contains('on') && bonusDays().length > 0); }
function tryBonus() {
  if (!bonus && (devMode() || !$('#home').classList.contains('on'))) return false;
  const days = bonusDays();
  if (!devMode()) keepBonusDays(days);
  if (bonus && !days.includes(bonus.day)) return true;   // 出しているあいだに、ほかの端末で受け取った分がとどいた。窓は押すまで残す
  if (!days.length) return false;
  if (!bonus && drive.booting) return true;   // 起動時の同期が終わるのを待って出す（onBooted）
  const r = SH.visitOf(settings, bonus ? bonus.day : days[0]);
  if (bonus && JSON.stringify(bonus) === JSON.stringify(r)) return true;
  const opening = !bonus, late = r.day !== S.localDate();
  bonus = r;
  $('#bonusFig').innerHTML = GD.figureHtml({ wear: wearNow(), face: 'surprise', cls: 'bn-gachan' });
  $('#bonusHello').textContent = r.count === 1 ? 'はじめまして！がちゃんの庭へようこそ' : late ? `${+r.day.slice(5, 7)}月${+r.day.slice(8)}日の分を、とっておいたよ` : 'おかえり！今日も来てくれたね';
  $('#bonusNum').textContent = `+${r.notes}`;
  const plus = r.notes - SH.PAY.visit;
  $('#bonusWhy').hidden = !plus;
  $('#bonusWhy').textContent = plus ? `来た日の♪${SH.PAY.visit}と、スタンプ7こそろった♪${plus}` : '';
  $('#bonusStamps').innerHTML = Array.from({ length: 7 }, (_, i) => `<li class="${i < r.stamp ? 'on' : ''}${i === r.stamp - 1 ? ' now' : ''}">${i === 6 ? `+${SH.PAY.stamp7}` : i + 1}</li>`).join('');
  $('#bonusNote').textContent = `がちゃんの庭に来たのは、ぜんぶで${r.count}日。お休みしても、スタンプは消えないよ。`;
  $('#bonusGifts').innerHTML = r.gifts.map(id => `<div class="bn-gift">${thumb(SH.ITEM[id])}<span>${SH.SEASONS[SH.ITEM[id].season][0]}のプレゼント！<br>「${SH.ITEM[id].name}」</span></div>`).join('');
  $('#bonusOverlay').hidden = false;
  fitThumbs($('#bonusGifts'));
  if (opening) { bonusAt = performance.now(); setTimeout(() => $('#btnBonusOk').focus({ preventScroll: true }), 50); }
  return true;
}
$('#btnBonusOk').addEventListener('click', () => {
  // 窓が出たしゅんかんに、下のボタンをおそうとしていた指が当たっても、受け取ったことにしない
  if (!bonus || performance.now() - bonusAt < 500) return;
  const r = SH.visit(settings, bonus.day);   // ほかの端末でもう受け取っていれば null（二重にならない）
  bonus = null;
  if (r) {
    // 季節のおくり物の服は、あいていればすぐ身につける（庭の物は、もようがえをしていなければ自動で並ぶ）
    const w = wearNow();
    let changed = false;
    for (const id of r.gifts) { const it = SH.ITEM[id]; if (SH.isWear(it) && !w[it.kind]) { w[it.kind] = id; changed = true; } }
    if (changed) settings.wear = w;
    persistSettings();
  }
  keepBonusDays(bonusDays());
  $('#bonusOverlay').hidden = true;
  gcSceneKey = '';
  renderGachan();   // まだの日があれば次の分を、なければ手紙やトロフィーのお知らせを出す
  if (gardenRun) gardenRun.jump();
});
/* ---------- がちゃんのおたより（毎朝の手紙と、週刊おたより） ----------
 * 毎朝の手紙：その日はじめてアプリを開いたとき、きのうのことを書いた手紙が1通とどく（ホームの上に小さく知らせる）。
 * 週刊おたより：月曜に前の週（月〜日）の手紙。月曜は毎朝の手紙といっしょにして1通にする。
 * 中身は練習の記録からその場で計算する。読んだ手紙だけを settings.letterRead に、届けた日を settings.dailyLetterDay に覚える。
 * ドライブにつないでいて同期がまだ終わっていないときは、空いた日のことは書かない（ほかの端末で練習したかもしれないので）。
 * 開発者モードでは見本の記録で手紙を作り、読んだ印も届けた日も書かない */
let syncSettled = false;   // この画面を開いてから、ドライブとの同期が一度終わったか
function letterSource() { return devMode() ? LT.sampleAnswers(S.localDate()) : answers; }
function letterRead() { return new Set(settings.letterRead || []); }
function markRead(keys) {
  if (devMode()) return;
  const read = letterRead();
  const add = keys.filter(k => !read.has(k));
  if (!add.length) return;
  settings.letterRead = trimRead([...add, ...(settings.letterRead || [])]);
  persistSettings();
}
const dayKey = d => 'd:' + d;
function syncUncertain() { return !devMode() && drive.linked && !syncSettled; }
/* 読める手紙の一覧（新しい順）：{ key, label, kind:'day'|'week'|'sample', day|week|sample } */
function letterItems() {
  const today = S.localDate();
  if (devMode()) {
    return [
      ...LT.DAILY_SAMPLES.map(([k, t]) => ({ key: 'x:' + k, label: `見本：${t}`, kind: 'sample', sample: k })),
      ...LT.letterWeeks(letterSource(), today).map(w => ({ key: w, label: `見本：${LT.weekLabel(w)}`, kind: 'week', week: w })),
    ];
  }
  const days = LT.dailyDays(answers, today).map(d => ({ key: dayKey(d), label: d === today ? 'けさの手紙' : `${+d.slice(5, 7)}月${+d.slice(8)}日の手紙`, kind: 'day', day: d }));
  const weeks = LT.letterWeeks(answers, today).map(w => ({ key: w, label: `${LT.weekLabel(w)}のおたより`, kind: 'week', week: w }));
  return [...days, ...weeks];
}
function renderLetterBtn() {
  const items = letterItems();
  const b = $('#btnGcLetter');
  b.hidden = !items.length;
  const read = letterRead();
  const isNew = !devMode() && items.some(it => (it.key === dayKey(S.localDate()) || it.key === items.find(x => x.kind === 'week')?.key) && !read.has(it.key));
  b.classList.toggle('new', isNew);
  b.setAttribute('aria-label', isNew ? 'がちゃんからのおたより（新しい手紙がとどいています）' : 'がちゃんからのおたより');
}
function letterBlock(blk) {
  if (typeof blk === 'string') { const p = document.createElement('p'); p.textContent = blk; if (blk.startsWith('P.S. ')) p.className = 'lt-ps'; return p; }
  const box = document.createElement('div');
  box.className = `lt-box lt-${blk.kind}`;
  const h = document.createElement('div'); h.className = 'lt-box-title'; h.textContent = blk.title; box.appendChild(h);
  const ul = document.createElement('ul');
  for (const it of blk.items) {
    const li = document.createElement('li');
    const n = document.createElement('span'); n.textContent = it.name;
    const v = document.createElement('b'); v.textContent = it.value;
    li.append(n, v); ul.appendChild(li);
  }
  box.appendChild(ul);
  const note = document.createElement('p'); note.textContent = blk.note; box.appendChild(note);
  return box;
}
function weekNums(d) {
  return `<div class="lt-nums"><div><b class="num">${d.days}</b><span>日</span><small>練習した日</small></div><div><b class="num">${d.total}</b><span>問</span><small>読んだ問題</small></div><div><b class="num">${d.total ? d.rate : '-'}</b><span>${d.total ? '％' : ''}</span><small>正解率</small></div></div>`;
}
function dayNums(d) {
  if (d.kind === 'did') return `<div class="lt-nums"><div><b class="num">${d.total}</b><span>問</span><small>きのう読んだ問題</small></div><div><b class="num">${d.total >= 10 ? d.rate : '-'}</b><span>${d.total >= 10 ? '％' : ''}</span><small>正解率</small></div><div><b class="num">${d.streak}</b><span>日</span><small>つづいた日</small></div></div>`;
  return '';
}
function openLetter(key) {
  const items = letterItems();
  if (!items.length) return;
  const it = items.find(x => x.key === key) || items[0];
  const today = S.localDate();
  const body = $('#letterBody');
  body.innerHTML = `<header class="lt-head"><span class="lt-stamp">${GD.figureHtml({ wear: wearNow(), cls: 'gc-mini', faces: ['smile'] })}</span>
    <div class="lt-head-txt"><div class="lt-week"></div><div class="lt-to"></div></div></header><div class="lt-main"></div><p class="lt-sign">がちゃんより</p>`;
  body.querySelector('.lt-to').textContent = LT.toLine(settings.letterName);   // 名前は文字として入れる
  const main = body.querySelector('.lt-main');
  const addText = (blocks, nums) => {
    if (nums) main.insertAdjacentHTML('beforeend', nums);
    const tx = document.createElement('div'); tx.className = 'lt-text';
    for (const blk of blocks) tx.appendChild(letterBlock(blk));
    main.appendChild(tx);
  };
  const addWeek = (w, withTitle) => {
    const d = LT.letterData(letterSource(), w);
    if (withTitle) { const h = document.createElement('div'); h.className = 'lt-sub'; h.textContent = `先週（${LT.weekLabel(w)}）のおたより`; main.appendChild(h); }
    // 月曜に朝の手紙といっしょに出すときは、追伸を1つにする
    addText(LT.letterText(d, settings.nameStyle).filter(b => !(withTitle && typeof b === 'string' && b.startsWith('P.S. '))), weekNums(d));
  };
  const read = [it.key];
  let title = it.label;
  if (it.kind === 'week') {
    title = it.label;
    addWeek(it.week, false);
  } else {
    const day = it.kind === 'sample' ? today : it.day;
    const src = it.kind === 'sample' ? LT.sampleDaily(it.sample, today) : answers;
    const d = LT.dailyData(src, day);
    const uncertain = it.kind === 'day' && day === today && syncUncertain();
    addText(LT.dailyText(d, { style: settings.nameStyle, uncertain }), uncertain ? '' : dayNums(d));
    if (it.kind === 'day') {
      title = `${+day.slice(5, 7)}月${+day.slice(8)}日の朝の手紙`;
      // 月曜は、先週のおたよりもこの手紙にいっしょに入れる
      const w = LT.addDays(day, -7);
      if (d.monday && LT.letterWeeks(answers, LT.addDays(day, 1)).includes(w)) { addWeek(w, true); read.push(w); }
    }
  }
  body.querySelector('.lt-week').textContent = title + (devMode() ? '（開発者モードの見本）' : '');
  markRead(read);
  const rd = letterRead();
  $('#letterList').innerHTML = items.map(x => `<button class="chip${x.key === it.key ? ' on' : ''}${!devMode() && !rd.has(x.key) && (x.kind !== 'day' || x.key === dayKey(S.localDate())) ? ' unread' : ''}" data-key="${x.key}">${x.label}</button>`).join('');
  show('letterOverlay');
  hideArrive();
  renderLetterBtn();
}
$('#btnGcLetter').addEventListener('click', () => openLetter(devMode() ? undefined : dayKey(S.localDate())));
$('#letterList').addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) openLetter(b.dataset.key); });

/* その日はじめて開いたときの「手紙がとどいたよ」。ホームの上に小さく出すだけで、練習のじゃまはしない。同じ日に2回は出さない */
let arriveShown = false, arriveTimer = 0;
function hideArrive() { $('#letterArrive').hidden = true; }
function tryDeliverDaily(force = false) {
  const today = S.localDate();
  if (arriveShown || !$('#home').classList.contains('on') || bonusTurn() || showTurn()) return;
  if (!devMode() && settings.dailyLetterDay === today) return;
  // ドライブにつないでいるときは、同期が終わるまで少し待つ（最長8秒）。待ちきれなければ、空いた日のことを書かない手紙にする
  if (!force && syncUncertain()) {
    clearTimeout(arriveTimer);
    arriveTimer = setTimeout(() => tryDeliverDaily(true), 8000);
    return;
  }
  clearTimeout(arriveTimer);
  arriveShown = true;
  const monday = LT.weekStart(today) === today && LT.letterWeeks(answers, LT.addDays(today, 1)).includes(LT.addDays(today, -7));
  $('#letterArriveText').textContent = devMode() ? 'がちゃんから手紙がとどいたよ（開発者モードの見本）'
    : monday ? 'がちゃんから、けさの手紙と先週のおたよりがとどいたよ' : 'がちゃんから、けさの手紙がとどいたよ';
  $('#letterArrive').hidden = false;
  if (!devMode()) { settings.dailyLetterDay = today; persistSettings(); }
  renderLetterBtn();
}
$('#btnArriveRead').addEventListener('click', () => openLetter(devMode() ? undefined : dayKey(S.localDate())));
$('#btnArriveClose').addEventListener('click', hideArrive);

/* ---------- がちゃんのステータス画面（ステータス・見た目・そうび・庭・持ち物） ---------- */
/* ---------- 音符・持ち物（shop.js・notes.js） ---------- */
let legacyCache = { n: -1, v: [] };
/* 新しい仕組みにする前（SWITCH_DAY より前）の記録で、レベルとおつかいで手に入れていた物 */
function legacyItems() {
  if (legacyCache.n === answers.length) return legacyCache.v;
  const old = answers.filter(a => a.d && a.d < SH.SWITCH_DAY);
  const lv = old.length ? G.levelOf(gcExp(old)).level : 1;
  const qb = old.length ? QU.questStreak(old, SH.SWITCH_DAY).best : 0;
  legacyCache = { n: answers.length, v: SH.legacyOwned(lv, qb) };
  return legacyCache.v;
}
function ownedNow() { return SH.ownedSet(settings, { legacy: legacyItems(), dev: devMode() }); }
/* この記録でもらえる音符（結果画面の「♪+いくつ」用） */
function notesOf(list) { return SH.notesEarned(list, settings.vis || [], QU.questDays(list).length, G.levelOf(gcExp(list)).level); }
/* 通帳にまだ書いていない分（練習・来た日・レベルなど）を書いて、残りを返す */
function notesNow() {
  if (devMode()) return Infinity;
  const legacy = legacyItems();
  if (SH.settleNotes(settings, answers, { legacy, level: realLevel().level, day: S.localDate(), questDone: (d, list) => QU.questProgress(d, list).complete })) S.keepSettings(settings);
  return SH.notesNow(settings, legacy);
}
/* 前の「そうび」（gachanLook.equip）から、身につけている物を引きつぐ。きせかえで一度でも変えたら、そちらが勝つ */
const OLD_EQUIP = { head: 'H', ears: 'H', neck: 'N', chest: 'B', back: 'C', face: 'E' };
function wearNow() {
  if (settings.wear == null) {
    const eq = (settings.gachanLook || {}).equip || {}, w = {};
    for (const [slot, k] of Object.entries(OLD_EQUIP)) if (eq[slot] && SH.ITEM[eq[slot]] && SH.ITEM[eq[slot]].kind === k && !w[k]) w[k] = eq[slot];
    return SH.wearOf({ wear: w }, ownedNow());
  }
  return SH.wearOf(settings, ownedNow());
}
/* 家の段階（1〜5） */
function homeNow() { return SH.homeStage(settings, { legacy: legacyItems(), dev: devMode() }); }
function gardenNow() { return SH.gardenOf(settings, ownedNow()); }
/* 台詞の決まり（池がある時だけ池の話、など）に使う、いまの庭のようす */
function lineState() {
  const g = Object.values(gardenNow());
  return { garden: g.map(id => (id === 'lamp' ? 'lamps' : id)), hut: homeNow() >= 3 ? 'house' : 'kennel', acc: Object.values(wearNow()) };
}
/* ---------- 実績とトロフィー（trophy-app.js） ---------- */
const trophies = createTrophies({
  settings: () => settings, answers: () => answers, day: () => S.localDate(), dev: devMode, show: () => show('trophyOverlay'),
  save: () => { S.keepSettings(settings); drive.schedule(); },
  counts: () => {
    const own = [...SH.ownedSet(settings, { legacy: legacyItems() })].map(id => SH.ITEM[id]).filter(Boolean), today = S.localDate(), qs = QU.questStreak(answers, today);
    return { vis: settings.vis || [], letters: (settings.letterRead || []).filter(k => /^\d{4}-/.test(k)).length, wear: own.filter(SH.isWear).length, garden: own.filter(i => !SH.isWear(i) && !SH.isRoom(i) && i.kind !== 'house').length,
      gifts: SH.giftsOwned(settings.vis || []).length, bought: Object.keys(settings.own || {}).length, level: realLevel().level, questDays: qs.total, questBest: qs.best };
  },
  figure: face => GD.figureHtml({ wear: wearNow(), face, faces: [face] }),
  onHome: () => $('#home').classList.contains('on') || $('#result').classList.contains('on'),
  wait: () => bonusTurn() || showTurn() || drive.state === 'busy' || (syncUncertain() && performance.now() < 8000),   // ほかの端末の分がとどくのを、少しだけ待つ
  party: () => FX.confetti({ n: 28 }),
  onNotes: () => { if ($('#home').classList.contains('on')) renderGachan(); },
});
/* ---------- 発表会（recital-app.js） ---------- */
const recitals = createRecitals({
  settings: () => settings, answers: () => answers, day: () => S.localDate(), dev: devMode, style: () => settings.nameStyle,
  name: () => LT.cleanName(settings.letterName), wear: wearNow, figure: o => GD.figureHtml(o), show: id => show(id), piano,
  save: () => { S.keepSettings(settings); drive.schedule(); },
  choose: (what, fn) => chooseInput(what, fn), start: startRecital,
  fallback: () => Q.buildPool({ score: settings.score, level: settings.level === 'custom' ? 'beginner' : settings.level, custom: settings.custom }),
  party: () => FX.confetti({ n: 36 }), done: () => { renderHome(); notesNow(); drive.schedule(); },
  reduced: () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
});
function startRecital(program, run) {
  return startSession({ program, rc: run, pool: program.pool, count: program.questions.length, score: program.score, level: 'custom', mode: settings.mode === 'voice' ? 'voice' : 'see', qtype: 'single', keySig: 0, accidentals: 'none', dual: false, wide: false, stopOnMiss: false });
}
let trophyTimer = null;
function checkTrophies(ms = 400) { clearTimeout(trophyTimer); trophyTimer = setTimeout(() => { if (trophies.waiting()) return checkTrophies(1500); notesNow(); guests.check(); trophies.check(); }, ms); }
/* ---------- お祝いの日の舞台（party-app.js）・お正月のおみくじの舞台（omikuji-app.js） ---------- */
const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const stageDeps = {
  day: () => S.localDate(), dev: devMode, name: () => LT.cleanName(settings.letterName), show: id => show(id), on: () => screen, piano, volume: () => settings.volume,
  saveName: v => { const n = LT.cleanName(v); if (n && !devMode()) { settings.letterName = n; persistSettings(); } return n; },   // 開発者モードでは、設定に書かない
  ready: () => !bonusTurn() && !drive.booting && !openSheets().length, closed: () => homeNews(), reduced: reducedMotion,
};
const party = createParty({ ...stageDeps, figure: () => GD.figureHtml({ wear: { T: 'stage' }, faces: ['smile', 'happy', 'surprise'] }) });
const OM_FACES = ['smile', 'normal', 'happy', 'surprise', 'sad'];
const omikuji = createOmikuji({ ...stageDeps, figures: () => [{ H: 'kadomatsu-pin', G: 'sensu' }, { H: 'kadomatsu-pin', C: 'royalcape', G: 'starwand' }].map(wear => GD.figureHtml({ wear, faces: OM_FACES })) });
/* 開いたまま日付がかわった時：もどってきたら、きょうのホームにする */
let shownDay = S.localDate();
document.addEventListener('visibilitychange', () => { if (document.hidden || shownDay === S.localDate()) return; shownDay = S.localDate(); if (screen === 'home') renderHome(); });
/* ---------- 庭のお客さんと図鑑（guests-app.js） ---------- */
const TONE = { ド: 60, レ: 62, ミ: 64, ファ: 65, ソ: 67, ラ: 69, シ: 71 };
const guests = createGuests({
  settings: () => settings, answers: () => answers, day: () => S.localDate(), dev: devMode, show: () => show('guestOverlay'),
  save: () => { S.keepSettings(settings); drive.schedule(); },
  garden: gardenNow, home: homeNow, streakAt: d => S.streak(answers, d).days, inRoom: () => !!inRoom,
  onHome: () => $('#home').classList.contains('on'), wait: () => trophies.waiting(),
  figure: () => GD.figureHtml({ wear: wearNow(), face: 'happy', faces: ['happy'] }),
  tone: n => { piano.unlock(); piano.play(TONE[n]).catch(err => toast(err.message)); },
  hush: () => $('#gcBubble').classList.remove('show'),
  arrived: names => { gcSay({ text: `あっ、${names}が遊びに来てくれたよ！`, raw: '' }); gcJump(); },
  party: () => FX.confetti({ n: 24 }), onNotes: () => { $('#gcNotesNum').textContent = fmtNotes(notesNow()); },
});
const fmtNotes = n => (n === Infinity ? '∞' : String(n));

/* ---------- 庭の画面 ---------- */
let gardenRun = null;
function gsStatusHtml() {
  const lv = gcLevel();
  const st = PF.statsOf(lv.level, answers);
  const traits = PF.traitsAt(lv.level), next = PF.nextTrait(lv.level);
  const skills = PF.skillsOf(answers).map(s => (devMode() ? { ...s, got: true } : s));
  const row = d => `<div class="gs-stat"><span>${d.name}</span><span class="bar" title="${d.desc}"><i style="width:${Math.min(100, st[d.id] / 3)}%"></i></span><b class="num">${st[d.id]}</b></div>`;
  return `<div class="gs-top">${GD.figureHtml({ wear: wearNow(), cls: 'gs-mid-fig' })}
      <div><span class="gs-title">${PF.titleOf(lv.level)}</span><h3>がちゃん <span class="num">Lv ${lv.level}</span></h3>
      <div class="gc-bar"><i style="width:${lv.need ? Math.round((100 * lv.into) / lv.need) : 100}%"></i></div>
      <p class="gs-exp num">経験値 ${lv.exp}${lv.need ? `・次まで ${lv.need - lv.into}` : '・最大'}</p>
      <p class="gs-exp">レベルが上がるたびに ♪${SH.PAY.level}</p></div></div>
    <div class="gs-stats">${PF.STAT_DEFS.map(row).join('')}</div>
    <div class="field"><div class="label">特徴・特技（${traits.length}）</div>
      <ul class="gs-list">${traits.map(t => `<li><span class="gs-k">${t.kind}</span>${t.name}<small>${t.desc}</small></li>`).join('')}
      ${next ? `<li class="locked"><span class="gs-k">Lv ${next.lv}</span>？？？<small>レベルが上がると増えます</small></li>` : ''}</ul></div>
    <div class="field"><div class="label">練習で覚えたスキル（${skills.filter(s => s.got).length}/${skills.length}）</div>
      <ul class="gs-list">${skills.map(s => `<li class="${s.got ? '' : 'locked'}"><span class="gs-k">${s.got ? 'できる' : 'まだ'}</span>${s.name}<small>${s.desc}</small></li>`).join('')}</ul></div>`;
}
/* おみせ・きせかえ・もようがえの画面は gachan-ui.js。ここは記録とのつなぎだけ */
const gcUi = createGachanUi({
  settings: () => settings, own: ownedNow, notes: notesNow, wear: wearNow, home: homeNow, day: () => S.localDate(), dev: devMode,
  where: () => inRoom,   // いまいる部屋（'' なら庭）。もようがえは、ここから始める
  save() { persistSettings(); renderScene(); },
  toast, status: gsStatusHtml,
  close: goBack,
  bought(it) {
    const home = it.id.startsWith('home-');
    toast(home ? `おうちが「${it.name}」になりました` : `「${it.name}」と交換しました`);
    renderGachan();
    gcSay({ text: home ? 'わあ、おうちが大きくなった！ありがとう！' : `「${it.name}」、ありがとう！大事にするね。`, raw: '' });
    if (gardenRun) gardenRun.show('surprise', 1500);
    FX.confetti({ n: home ? 40 : 20 });
  },
});
function renderGcStatus() { gcUi.render(); }
function openGcStatus(tab = 'shop') {
  show('gcStatusOverlay');
  gcUi.open(tab);
}
$('#btnDevForget').addEventListener('click', () => { devForget(); toast('この端末から開発者モードを消しました'); });
$('#chkDev').addEventListener('change', e => { setDevMode(e.target.checked); toast(e.target.checked ? '開発者モード：全部の品を試せます（記録は変わりません）' : '開発者モードを切りました'); });
$('#btnGcStatus').addEventListener('click', e => { e.stopPropagation(); openGcStatus('status'); });
$('#btnShop').addEventListener('click', e => { e.stopPropagation(); openGcStatus('shop'); });
$('#btnWear').addEventListener('click', e => { e.stopPropagation(); openGcStatus('wear'); });
$('#btnGarden').addEventListener('click', e => { e.stopPropagation(); openGcStatus('garden'); });
function gcJump() { if (gardenRun) gardenRun.jump(); }
/* 家の中に入る・部屋をうつる・庭に出る。絵がそろってから切りかえる（room が '' なら庭） */
async function goRoom(room) {
  if (room === inRoom) return;
  const my = ++roomMove, box = $('.gc-stage-box');
  if (room) { box.classList.add('wait'); await RM.preload(sceneHtml(room)); if (my !== roomMove) return; }
  box.classList.remove('wait', 'enter');
  inRoom = room;
  renderScene();
  void box.offsetWidth; box.classList.add('enter');
  sayRoom(room ? '' : 'お外は気持ちいいね！');
  readyBeside();
}
/* ---------- となりの部屋へスライド ----------
 * 部屋の絵を左右にスライドするか、はしの矢印をおす。指について動き、となりの部屋が見えてくる。
 * はしの部屋では少し動いてもどるだけで、庭には出ない（外へは青い扉から）。たての動きは、ページのスクロールのまま（css の touch-action） */
function besideRoom(dir, from = inRoom) {
  const l = RM.roomsFor(homeNow()).map(r => r.id), i = l.indexOf(from);
  return i < 0 ? '' : l[i + dir] || '';
}
const readyBeside = () => { if (inRoom) for (const d of [-1, 1]) { const to = besideRoom(d); if (to) RM.preload(sceneHtml(to)); } };
function sideRoom(room, dir) {
  const wrap = $('#gcScene'), old = wrap.querySelector('.rm-side');
  if (old && old.dataset.room === room) return;
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'rm-side'; el.dataset.room = room; el.style.left = `${dir * 100}%`;
  el.innerHTML = sceneHtml(room).replace(/decoding="async"/g, 'decoding="sync"');
  wrap.append(el);
}
let sliding = false;
/* to：行く部屋（'' なら、もとの部屋にもどる）、dir：1=右の部屋（絵は左へ動く） */
function slideEnd(to, dir) {
  const wrap = $('#gcScene'), my = ++roomMove;
  const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  sliding = true;
  wrap.classList.add('slide');
  wrap.style.setProperty('--dx', to ? `${-dir * 100}%` : '0px');
  setTimeout(() => {
    sliding = false;
    wrap.classList.remove('slide');
    wrap.style.removeProperty('--dx');
    const s = wrap.querySelector('.rm-side');
    if (s) s.remove();
    if (!to || my !== roomMove) return;
    inRoom = to; renderScene(); sayRoom(); readyBeside();
  }, reduced ? 0 : 260);
}
async function slideTo(to) {
  if (sliding || !to || to === inRoom) return;
  const ids = RM.ROOMS.map(r => r.id), dir = ids.indexOf(to) > ids.indexOf(inRoom) ? 1 : -1, from = inRoom;
  $('.gc-stage-box').classList.remove('enter');
  await RM.preload(sceneHtml(to), 1500);
  if (sliding || inRoom !== from) return;
  sideRoom(to, dir);
  void $('#gcScene').offsetWidth;
  slideEnd(to, dir);
}
for (const b of document.querySelectorAll('.gc-side')) b.addEventListener('click', () => slideTo(besideRoom(+b.dataset.side)));
{
  const box = $('.gc-stage-box');
  let g = null, moved = false;
  box.addEventListener('pointerdown', e => { moved = false; g = inRoom && !sliding && e.isPrimary && !e.button && !e.target.closest('.gc-side') ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), on: false, dx: 0 } : null; });
  box.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { g = null; return; }
      if (Math.abs(dx) < 10) return;
      g.on = moved = true;
      box.classList.remove('enter');
      try { box.setPointerCapture(g.id); } catch (err) { /* つかめなくても動く */ }
    }
    const dir = dx < 0 ? 1 : -1, to = besideRoom(dir);
    if (to) sideRoom(to, dir);
    g.dx = dx; g.dir = dir; g.to = to;
    $('#gcScene').style.setProperty('--dx', `${to ? dx : dx * 0.18}px`);
  });
  const end = e => {
    if (!g || e.pointerId !== g.id) return;
    const w = box.clientWidth, fast = Math.abs(g.dx) > 24 && Math.abs(g.dx) / (performance.now() - g.t) > 0.45;
    if (g.on) slideEnd(e.type === 'pointerup' && g.to && (Math.abs(g.dx) > w * 0.28 || fast) ? g.to : '', g.dir);
    g = null;
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  // スライドしたあとの指ばなしで、扉やがちゃんを押したことにしない
  box.addEventListener('click', e => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true);
}
function sayRoom(text = '') {
  roomSaid = text || RM.roomLine(inRoom, roomNow(), { night: RM.isBedtime(new Date().getHours()), last: roomSaid });
  gcSay({ text: roomSaid, raw: '' });
}
$('#btnHouse').addEventListener('click', () => goRoom(inRoom ? '' : 'main'));
$('#gcRooms').addEventListener('click', e => { const b = e.target.closest('button[data-room]'); if (b) (inRoom && b.dataset.room ? slideTo : goRoom)(b.dataset.room); });
$('#gcStage').addEventListener('click', () => {
  // 部屋の中では、部屋や家具の話もする
  if (inRoom && ($('#gcScene .rm-inbed') || Math.random() < 0.6)) { sayRoom(); return gcJump(); }
  gcSay(G.tapLine(LINES, gcLevel().level, { recent: gcRecent(), now: new Date(), st: lineState() }));
  gcJump();
});
/* 練習中のがちゃん：✕ の横にいて、正解で跳ねてにっこり、まちがいでしょんぼり。ひとことは進み具合の帯の上に出す。
 * 絵は練習を始めるときに1回だけ作り、表情は CSS のクラスで切り替える（次の問題を待たせない） */
const BUDDY_OK = ['いいね！', 'ガオ！', 'せいかい！', 'その調子！', 'ばっちり！', 'やったー！', 'ガオガオ！'];
const BUDDY_NG = ['おしい！', 'どんまい！', 'つぎ、いこ！', 'だいじょうぶ！', 'ゆっくりでいいよ'];
const BUDDY_STAGE = ['だいじょうぶ、つづけて！', 'そのまま、つぎの音へ！', 'いい音だよ！', 'ゆっくりでいいよ'];
let buddyT = 0, bubbleT = 0;
/* IMP.の曲名が入ったひとことは、同じ曲が続かないようにする */
let lastSong = null;
function songLine(cat, vars = {}) {
  const pool = (LINES[cat] || []).filter(t => !lastSong || songOf(t) !== lastSong);
  const l = G.pickLine({ [cat]: pool }, cat, G.stateAt(1), { recent: gcRecent(), vars });
  if (!l) return null;
  gcRemember(l);
  const sg = songOf(l.raw);
  if (sg) lastSong = sg;
  return l.text;
}
function buddyInit() {
  $('#gcBuddyFig').innerHTML = GD.figureHtml({ wear: wearNow(), cls: 'gc-buddy-gf', faces: ['smile', 'happy', 'sad'] });
  $('#gcBuddy').className = 'gc-buddy';
  clearTimeout(buddyT); clearTimeout(bubbleT);
  $('#gcPBubble').hidden = true;
}
function buddyReact(ok, text) {
  const b = $('#gcBuddy');
  clearTimeout(buddyT);
  b.classList.remove('is-happy', 'is-sad');
  void b.offsetWidth;   // 続けて正解しても、もう一度跳ねるように
  b.classList.add(ok ? 'is-happy' : 'is-sad');
  const f = b.querySelector('.gf');
  const face = x => { if (f) f.className = f.className.replace(/\bf-\w+/, 'f-' + x); };
  face(ok ? 'happy' : 'sad');
  buddyT = setTimeout(() => { b.classList.remove('is-happy', 'is-sad'); face('smile'); }, ok ? 1000 : 1500);
  if (text) buddySay(text);
}
function buddySay(text) {
  const s = $('#gcPBubble');
  clearTimeout(bubbleT);
  s.innerHTML = '<span></span>';
  s.firstChild.textContent = text;
  s.hidden = false;
  s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop');
  bubbleT = setTimeout(() => { s.hidden = true; }, Math.min(4200, 1500 + text.length * 70));
}
const pick = list => list[Math.floor(Math.random() * list.length)];

/* ---------------- 難易度のおすすめ（提案だけ） ---------------- */
const K_RECO = 'pnt_reco_dismiss_v1';
function recoDismissed() { try { return JSON.parse(localStorage.getItem(K_RECO)) || {}; } catch { return {}; } }
function currentReco() {
  if (settings.level === 'custom') return null;
  const r = ST.recommend(answers, settings);
  if (!r) return null;
  const until = recoDismissed()[r.id];
  return until && until > Date.now() ? null : r;
}
function renderReco(el, card) {
  const r = currentReco();
  el.hidden = !r;
  if (!r) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="reco-head">おすすめ</div><p></p>
    <div class="reco-actions"><button class="btn-primary" data-act="yes"></button><button class="btn-ghost" data-act="later">あとで</button></div>`;
  el.querySelector('p').textContent = r.text;
  el.querySelector('[data-act="yes"]').textContent = r.label;
  el.querySelector('[data-act="later"]').onclick = () => {
    const d = recoDismissed();
    d[r.id] = Date.now() + 3 * 86400000;
    localStorage.setItem(K_RECO, JSON.stringify(d));
    renderHome();
    if (!card) el.hidden = true;
  };
  el.querySelector('[data-act="yes"]').onclick = () => {
    if (!r.apply) { show('home'); startWeak(); return; }
    Object.assign(settings, r.apply);
    persistSettings();
    renderHome();
    if (!card) { el.hidden = true; show('home'); }
    toast(`次から「${presetText()}」で練習します`, 3500);
  };
}

$$('.quick .chip').forEach(b => b.addEventListener('click', () => {
  settings.score = b.dataset.score;
  if (settings.level === 'advanced' && settings.score !== 'grand') settings.level = 'intermediate';
  persistSettings();
  renderHome();
}));
/* はじめる前に答え方をえらぶ（前回の方法に印。押したらそのまま始まる） */
let pickThen = null;
function currentInput() { fixInput(); return settings.mode === 'voice' ? 'voice' : settings.input || 'tap'; }
/* 練習を始める前の画面：難易度・問題の形・答え方を1つの画面で選んでから「はじめる」。
 * 前回の選び方が最初から選ばれている。full=false（苦手克服など）は答え方だけ */
let pickSel = null, pickFull = true, pickWhat = '';
const stripInputPrefix = t => t.replace(/(声で答える・|声で・|鍵盤で・|ピアノの音で・)/, '');
function paintStartSheet() {
  const lvl = settings.level, qt = settings.qtype || 'single';
  $$('#stLevel button').forEach(b => b.classList.toggle('on', b.dataset.v === lvl));
  $('#stCustom').hidden = lvl !== 'custom';
  $$('#stQType button').forEach(b => b.classList.toggle('on', b.dataset.v === qt));
  $('#stMelodyLen').hidden = qt !== 'melody';
  $$('#stMelodyLen button').forEach(b => b.classList.toggle('on', b.dataset.v === String(settings.melodyLen || 6)));
  $$('#inputPick button').forEach(b => b.classList.toggle('on', b.dataset.v === pickSel));
  $('#inputWhat').textContent = pickFull ? stripInputPrefix(presetText()) : pickWhat;
}
function chooseInput(what, fn, { full = false, menu } = {}) {
  pickThen = fn;
  pickFull = full;
  pickWhat = stripInputPrefix(what);
  pickSel = currentInput();
  $('#startOpts').hidden = !full;
  $('#inputTitle').textContent = full ? 'この内容で練習する' : menu === 'btnWeak' ? '苦手克服' : 'どうやって答える？';
  $('#pickMidi').hidden = !SHOW_MIDI || !midiSupported();
  $('#pickMic').hidden = !micSupported();
  const selBtn = $(`#inputPick button[data-v="${pickSel}"]`);
  if (!selBtn || selBtn.hidden) pickSel = 'tap';
  $$('#inputPick button').forEach(b => b.classList.toggle('last', b.dataset.v === currentInput()));
  paintStartSheet();
  show('inputOverlay', { menu });
  setTimeout(() => $('#btnGo').focus({ preventScroll: true }), 40);
}
function startSheetSeg(sel, apply) {
  $(sel).addEventListener('click', e => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    apply(b.dataset.v);
    persistSettings();
    paintStartSheet();
    renderHome();
  });
}
startSheetSeg('#stLevel', v => { settings.level = v; if (v === 'advanced') settings.score = 'grand'; });
startSheetSeg('#stQType', v => { settings.qtype = v; });
startSheetSeg('#stMelodyLen', v => { settings.melodyLen = +v; });
$('#inputPick').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]');
  if (!b) return;
  pickSel = b.dataset.v;
  paintStartSheet();
});
$('#btnGo').addEventListener('click', () => {
  if (!pickThen) return;
  const v = pickSel || 'tap';
  if (v === 'voice') settings.input = 'voice';
  else { settings.input = v; if (settings.mode === 'voice') settings.mode = 'see'; }
  persistSettings();
  renderHome();
  pickThen();   // タップの中で始める（音とマイクを使えるように）
});
$('#btnStart').addEventListener('click', () => chooseInput(presetText(), () => startSession(), { full: true }));
$('#btnTA').addEventListener('click', () => chooseInput('タイムアタック（1分）・' + presetText().replace(/・\d+問$|・エンドレス$/, ''), () => startTimeAttack()));
$('#btnSetup').addEventListener('click', () => { renderSetup(); show('setupOverlay'); });
$('#btnStats').addEventListener('click', () => { renderStats(); show('statsOverlay'); });
$('#btnSettings').addEventListener('click', () => { renderSettings(); show('settingsOverlay'); });
$('#btnAbout').addEventListener('click', () => show('aboutOverlay'));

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
const paintAcc = bindSeg('#segAcc', () => settings.accidentals || 'none', v => (settings.accidentals = v));
const paintKey = bindSeg('#segKey', () => settings.keySig || 0, v => (settings.keySig = +v));
const paintMicSens = bindSeg('#segMicSens', () => String(settings.micSens || 1), v => (settings.micSens = +v));
const paintQType = bindSeg('#segQType', () => settings.qtype || 'single', v => (settings.qtype = v));
const paintMelodyLen = bindSeg('#segMelodyLen', () => String(settings.melodyLen || 6), v => (settings.melodyLen = +v));
const paintKeys = bindSeg('#segKeys', () => settings.keyRange || 'full', v => (settings.keyRange = v));
const paintInput = bindSeg('#segInput', () => (settings.mode === 'voice' ? 'voice' : settings.input), v => {
  settings.input = v;
  if (settings.mode === 'voice' && v !== 'voice') settings.mode = 'see';
});

function afterSetupChange() {
  paintScore(); paintLevel(); paintMode(); paintInput();
  const inp = settings.mode === 'voice' ? 'voice' : settings.input;
  $('#chkDual').checked = !!settings.dual;
  $('#chkWide').checked = !!settings.wide;
  $('#dualRow').classList.toggle('dim', Q.layoutOf(settings) !== 'grand');
  $('#optMidi').hidden = !SHOW_MIDI || !midiSupported();
  $('#midiStrictRow').hidden = inp !== 'midi' && inp !== 'mic';
  $('#optMic').hidden = !micSupported();
  $('#micSensRow').hidden = inp !== 'mic';
  paintQType(); paintMelodyLen();
  const qt = settings.qtype || 'single';
  $('#melodyLenRow').hidden = qt !== 'melody';
  $('#qtypeHint').textContent = qt === 'melody' ? '4〜8音のメロディを左から順に読みます。曲の譜読みにいちばん近い練習です。'
    : qt === 'chord' ? 'ドミソのような和音を、1音ずつ横に並べた形（分散和音）で、左から順に読みます。上がったり下がったり、並べ方はいろいろ（上級からは転回形も）。'
    : '1つずつ音を読みます。';
  $('#dualRow').classList.toggle('dim', Q.layoutOf(settings) !== 'grand' || qt !== 'single');
  $('#wideRow').classList.toggle('dim', qt !== 'single');
  paintMicSens();
  $('#chkMidiStrict').checked = settings.midiStrict !== false;
  $('#voiceHint').textContent = inp === 'mic'
    ? 'スマホやPCをピアノの近くに置き、1音ずつ弾いて答えます。はじめにマイクの使用を許可してください。静かな部屋で使うのがおすすめです（テレビや話し声も拾います）。上下同時の問題は、上の段→下の段の順に1音ずつ弾きます。'
    : inp === 'midi'
    ? 'USB でつないだ電子ピアノの鍵盤を弾いて答えます。画面のボタンでも答えられます。'
    : speechSupported()
      ? (inp === 'voice' ? '「ド」「レ」と声に出して答えます。ボタンでも答えられます。' : '画面の鍵盤ボタン、または PC のキーボード（1〜7、C〜B）で答えます。')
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
  paintMode(); paintScore(); paintLevel(); paintCount(); paintInput(); paintAcc(); paintKey(); paintKeys();
  $('#chkDual').checked = !!settings.dual;
  fillRangeSelects();
  $('#chkStopMiss').checked = !!settings.stopOnMiss;
  afterSetupChange();
}
$('#chkStopMiss').addEventListener('change', e => { settings.stopOnMiss = e.target.checked; persistSettings(); });
$('#chkMidiStrict').addEventListener('change', e => { settings.midiStrict = e.target.checked; persistSettings(); });
$('#chkWide').addEventListener('change', e => { settings.wide = e.target.checked; persistSettings(); afterSetupChange(); });
$('#chkDual').addEventListener('change', e => { settings.dual = e.target.checked; if (e.target.checked && settings.score !== 'grand') settings.score = 'grand'; persistSettings(); afterSetupChange(); });
$('#btnSetupStart').addEventListener('click', () => startSession());

/* ---------------- 設定 ---------------- */
const paintName = bindSeg('#segName', () => settings.nameStyle, v => { settings.nameStyle = v; buildKeys(); });
const paintGoal = bindSeg('#segGoal', () => settings.dailyGoal, v => (settings.dailyGoal = +v));
// おたよりの宛名：入力を止めたら保存（同期もほかの設定と同じ）。前後の空白と改行は取りのぞく
let nameTimer = 0;
$('#inpLetterName').addEventListener('input', e => {
  clearTimeout(nameTimer);
  nameTimer = setTimeout(() => { settings.letterName = LT.cleanName(e.target.value); persistSettings(); }, 400);
});
$('#inpLetterName').addEventListener('change', e => { clearTimeout(nameTimer); settings.letterName = LT.cleanName(e.target.value); e.target.value = settings.letterName; persistSettings(); });
function renderSettings() {
  paintName(); paintGoal();
  $('#inpLetterName').value = settings.letterName || '';
  $('#rngVolume').value = settings.volume;
  $('#chkAutoPlay').checked = !!settings.autoPlay;
  $('#chkPlayAfter').checked = !!settings.playAfter;
  $$('#themePick button').forEach(b => b.classList.toggle('on', b.dataset.v === settings.theme));
  renderSettingsDev();
  renderDriveBox();
}
$('#btnDrive').addEventListener('click', async () => {
  try { const ok = await drive.sync(true); if (ok) toast('ドライブと同期しました'); } catch (e) { toast(e.message, 5000); }
});
$('#btnDriveOff').addEventListener('click', () => { drive.disconnect(); renderDriveBox(); toast('同期をやめました。ドライブのファイルはそのまま残っています'); });
// 右上の同期状況：つながっていれば今すぐ同期、つながっていなければ設定の同期のところを開く
$('#syncChip').addEventListener('click', () => {
  if (drive.linked && ['ok', 'dirty'].includes(drive.state)) { drive.sync(true).then(ok => { if (ok) toast('ドライブと同期しました'); }).catch(e => toast(e.message, 5000)); return; }
  if (drive.state === 'busy') { toast('同期しています…'); return; }
  if (drive.linked && (drive.state === 'need' || drive.state === 'bad')) { drive.connect().catch(e => toast(e.message, 5000)); return; }
  renderSettings(); show('settingsOverlay');
  setTimeout(() => { const b = $('#settingsOverlay .drive-box'); if (b && typeof b.scrollIntoView === 'function') b.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60);
});

/* ---------- ホーム画面に追加 ---------- */
let installEvt = null;
const isStandalone = () => (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
function renderInstallBtn() { $('#btnInstall').hidden = isStandalone(); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; renderInstallBtn(); });
window.addEventListener('appinstalled', () => { installEvt = null; $('#btnInstall').hidden = true; toast('ホーム画面に追加しました'); });
$('#btnInstall').addEventListener('click', async () => {
  if (installEvt) {
    installEvt.prompt();
    try { await installEvt.userChoice; } catch (e) {}
    installEvt = null;
    return;
  }
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const steps = ios
    ? ['画面の下（または上）にある<b>共有ボタン</b>（四角から矢印が出ているマーク）を押します。', '出てきたメニューを下にたどって、<b>「ホーム画面に追加」</b>を押します。', '右上の<b>「追加」</b>を押すと、ホーム画面にアイコンができます。']
    : ['ブラウザの右上の<b>メニュー</b>（︙のマーク）を押します。', '<b>「ホーム画面に追加」</b>か<b>「アプリをインストール」</b>を押します。', '確認が出たら<b>「追加」</b>（または「インストール」）を押します。'];
  $('#installSteps').innerHTML = steps.map(t => `<li>${t}</li>`).join('');
  show('installOverlay');
});
renderInstallBtn();
renderSyncChip();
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
    drive.schedule();
    renderHome();
  } catch (err) {
    toast(err.message, 4000);
  }
  e.target.value = '';
});

/* ---------------- 成績（簡易版。グラフは次の更新で） ---------------- */
function pct(x) { return x == null ? '-' : Math.round(100 * x) + '%'; }

/* 日別の練習量（棒）と正解率（線） */
function dailyChartSvg(days) {
  const W = 320, H = 130, L = 22, R = 24, T = 10, B = 22;
  const iw = W - L - R, ih = H - T - B;
  const maxC = Math.max(10, ...days.map(d => d.count));
  const bw = iw / days.length;
  let bars = '', pts = [], labels = '';
  days.forEach((d, i) => {
    const x = L + i * bw;
    const h = (d.count / maxC) * ih;
    if (d.count) bars += `<rect class="bar" x="${(x + bw * 0.18).toFixed(1)}" y="${(T + ih - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="2"><title>${d.day} ${d.count}問 正解率${pct(d.rate)}</title></rect>`;
    if (d.rate != null) pts.push([x + bw / 2, T + ih - d.rate * ih]);
    const dt = new Date(d.day + 'T12:00:00');
    if (i % 2 === (days.length - 1) % 2) {
      const dow = dt.getDay();
      const col = dow === 0 ? 'var(--sun)' : dow === 6 ? 'var(--sat)' : '';
      labels += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle"${col ? ` style="fill:${col}"` : ''}>${dt.getDate()}</text>`;
    }
  });
  const line = pts.length > 1 ? `<polyline class="line" points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>` : '';
  const dots = pts.map(p => `<circle class="dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6"/>`).join('');
  const grid = [0, 0.5, 1].map(f => `<line class="grid" x1="${L}" x2="${W - R}" y1="${T + ih - f * ih}" y2="${T + ih - f * ih}"/>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="日別の練習量と正解率">
    ${grid}${bars}${line}${dots}${labels}
    <text x="${L - 4}" y="${T + 4}" text-anchor="end">${maxC}</text><text x="${L - 4}" y="${T + ih + 3}" text-anchor="end">0</text>
    <text x="${W - R + 4}" y="${T + 4}">100%</text><text x="${W - R + 4}" y="${T + ih + 3}">0%</text>
  </svg>`;
}

/* 苦手マップ：鍵盤の上に、まちがえやすい音を色の濃さで出す（成績の画面で後から見返す） */
const PC_SPELL = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
const pcName = pc => { const [letter, acc] = PC_SPELL[pc]; return T.spelledName({ letter, acc, octave: 4 }, settings.nameStyle); };
let weakMapClef = null, weakMapSel = null;
function weakMapHtml() {
  const maps = ['treble', 'bass'].map(c => ST.weakMap(answers, c)).filter(m => m.count > 0);
  if (!maps.length) return '';
  if (!maps.some(m => m.clef === weakMapClef)) weakMapClef = (maps.find(m => m.worst.length) || maps[0]).clef;
  const map = maps.find(m => m.clef === weakMapClef);
  if (!map.keys.has(weakMapSel)) weakMapSel = map.worst.length ? map.worst[0].midi : null;
  const midis = [...map.keys.keys()];
  const [lo, hi] = K.keyRange(midis, 0);
  const { whites, blacks } = K.layoutKeys(lo, hi);
  const kw = 20, H = 74, bh = 46, bw = 13;
  const fillOf = (k, black) => {
    if (!k) return black ? 'var(--black-key)' : 'var(--key)';
    if (!k.ng) return `color-mix(in srgb, var(--ok) ${black ? 55 : 22}%, ${black ? 'var(--black-key)' : 'var(--key)'})`;
    const p = Math.round(30 + 70 * k.rate);
    return `color-mix(in srgb, var(--ng) ${p}%, ${black ? 'var(--black-key)' : 'var(--key)'})`;
  };
  let body = '';
  whites.forEach((m, i) => {
    const k = map.keys.get(m), sel = m === weakMapSel;
    body += `<rect class="wm-key" data-m="${m}" x="${i * kw + 0.5}" y="0" width="${kw - 1}" height="${H}" rx="2.5" style="fill:${fillOf(k)}" stroke="${sel ? 'var(--accent)' : 'var(--key-edge)'}" stroke-width="${sel ? 2.2 : 0.8}"/>`;
    if (m % 12 === 0) body += `<text x="${i * kw + kw / 2}" y="${H - 6}" text-anchor="middle" class="wm-c">${T.spelledName({ letter: 0, acc: 0, octave: 0 }, settings.nameStyle)}${Math.floor(m / 12) - 1}</text>`;
    if (k && k.ng) body += `<text x="${i * kw + kw / 2}" y="${H - 20}" text-anchor="middle" class="wm-pct${k.rate >= 0.5 ? ' hi' : ''}">${Math.round(k.rate * 100)}</text>`;
  });
  for (const b of blacks) {
    const k = map.keys.get(b.m), sel = b.m === weakMapSel;
    body += `<rect class="wm-key" data-m="${b.m}" x="${b.after * kw - bw / 2}" y="0" width="${bw}" height="${bh}" rx="2" style="fill:${fillOf(k, true)}" stroke="${sel ? 'var(--accent)' : 'none'}" stroke-width="${sel ? 2.2 : 0}"/>`;
  }
  const W = whites.length * kw;
  const sel = weakMapSel != null ? map.keys.get(weakMapSel) : null;
  let detail = '';
  if (sel) {
    const nm = T.spelledName(T.parseNote(sel.id), settings.nameStyle) + T.parseNote(sel.id).octave;
    detail = `<b>${map.clef === 'treble' ? 'ト音' : 'ヘ音'}・${nm}</b>：直近${sel.n}回で${sel.ng ? `<b class="ng">${sel.ng}回まちがい（${Math.round(sel.rate * 100)}%）</b>` : 'まちがいなし'}`
      + (sel.avgMs != null ? `・平均${fmtSec(sel.avgMs)}` : '')
      + (sel.confuse ? `<br>まちがえたときは「${pcName(sel.confuse.pc)}」と答えがち（${sel.confuse.count}回）` : '')
      + `<span class="hint">（これまで${sel.total}回出題）</span>`;
  } else detail = 'まちがえた音はまだありません。';
  const worst = map.worst.slice(0, 5).map(k => { const n = T.parseNote(k.id); return `<button class="chip wm-pick${k.midi === weakMapSel ? ' on' : ''}" data-m="${k.midi}">${T.spelledName(n, settings.nameStyle)}${n.octave} <span class="num">${Math.round(k.rate * 100)}%</span></button>`; }).join('');
  return `<div class="field wm" id="weakMap"><div class="label">苦手マップ（直近12回のまちがえやすさ。色が濃いほど苦手）</div>
    ${maps.length > 1 ? `<div class="seg wm-tabs">${maps.map(m => `<button data-clef="${m.clef}" class="${m.clef === weakMapClef ? 'on' : ''}">${m.clef === 'treble' ? 'ト音記号' : 'ヘ音記号'}</button>`).join('')}</div>` : ''}
    <div class="wm-scroll"><svg class="wm-svg" viewBox="0 0 ${W} ${H + 1}" style="width:${Math.max(W * 1.15, 280)}px" role="img" aria-label="苦手マップ">${body}</svg></div>
    <p class="wm-detail">${detail}</p>
    ${worst ? `<div class="wm-worst"><span class="label">まちがえやすい順</span>${worst}</div>` : ''}
    <div class="legend"><span><i style="background:color-mix(in srgb, var(--ng) 100%, var(--key))"></i>よくまちがえる</span><span><i style="background:color-mix(in srgb, var(--ng) 35%, var(--key))"></i>ときどき</span><span><i style="background:color-mix(in srgb, var(--ok) 22%, var(--key))"></i>まちがいなし</span></div>
  </div>`;
}
function rerenderWeakMap() {
  const el = $('#weakMap');
  if (!el) return;
  const sl = el.querySelector('.wm-scroll') ? el.querySelector('.wm-scroll').scrollLeft : 0;
  el.outerHTML = weakMapHtml();
  const sc = $('#weakMap .wm-scroll');
  if (sc) sc.scrollLeft = sl;
}
document.addEventListener('click', e => {
  const wm = e.target.closest && e.target.closest('#weakMap');
  if (!wm) return;
  const tab = e.target.closest('.wm-tabs button');
  if (tab) { weakMapClef = tab.dataset.clef; weakMapSel = null; rerenderWeakMap(); return; }
  const key = e.target.closest('[data-m]');
  if (key) { weakMapSel = +key.dataset.m; rerenderWeakMap(); }
});

/* 88鍵の習熟マップ（白鍵52本） */
function masterySvg(keys) {
  const kw = 6, W = keys.length * kw, H = 46;
  let x = 0, body = '';
  for (const k of keys) {
    let fill = 'var(--key)';
    if (k.mastered) fill = 'var(--accent)';
    else if (k.rate != null) {
      const hue = Math.round(k.rate * 130);      // 赤（苦手）→ 緑（得意）
      fill = `hsl(${hue} 65% 62%)`;
    }
    body += `<rect x="${x + 0.3}" y="0" width="${kw - 0.6}" height="${H}" rx="1.2" fill="${fill}" stroke="var(--key-edge)" stroke-width="0.5"><title>${k.id}${k.count ? ` ${k.count}回 正解率${pct(k.rate)}` : ' まだ出ていません'}</title></rect>`;
    if (k.id === 'C4') body += `<circle cx="${x + kw / 2}" cy="${H - 5}" r="1.6" fill="var(--ink)"/>`;
    x += kw;
  }
  return `<svg class="chart" viewBox="0 -2 ${W} ${H + 12}" role="img" aria-label="鍵盤ごとの習熟度">${body}
    <text x="${(keys.findIndex(k => k.id === 'C4') + 0.5) * kw}" y="${H + 9}" text-anchor="middle" style="font-size:6px">中央のド</text></svg>`;
}

function gachanStatsHtml() {
  const lv = gcLevel();
  return `<div class="field"><div class="label">がちゃん（Lv ${lv.level}・音符 ♪${fmtNotes(notesNow())}）</div>
    <p class="gc-profile">青い虎の男の子。6月29日生まれのかに座、千葉育ち。好きな色は青、得意なことは服のコーディネートと相談に乗ること。みんなのまとめ役。</p>
    <p class="hint">音符：正解 ♪${SH.PAY.ok}、まちがい ♪${SH.PAY.ng}（1日 ♪${SH.PAY.dayCap}まで）、${SH.PAY.practiceMin}問以上練習した日 ♪${SH.PAY.practiceDay}、ログインボーナス ♪${SH.PAY.visit}（7日目は ♪${SH.PAY.stamp7}）、おつかい達成 ♪${SH.PAY.quest}、レベルが上がるたび ♪${SH.PAY.level}。</p></div>`;
}

function taStatsHtml() {
  if (!SHOW_TA) return '';
  const bests = [...ST.taBests(answers).values()].sort((a, b) => b.correct - a.correct);
  if (!bests.length) return '';
  return `<div class="field"><div class="label">タイムアタックの自己ベスト（1分）</div>
    <table class="ta-table">${bests.map(b => `<tr><td>${taLabel(b.tk)}</td><td class="num"><b>${b.correct}問</b></td><td class="num">${b.runs}回挑戦・${b.d}</td></tr>`).join('')}</table></div>`;
}

function renderStats() {
  const o = ST.overall(answers);
  if (!o.total) {
    $('#statsBody').innerHTML = '<p class="hint">まだ記録がありません。まずは1回、練習してみましょう。</p>';
    return;
  }
  const per = c => pct(ST.overall(answers.filter(a => a.c === c)).rate);
  const keys = ST.keyMastery(answers);
  const lit = keys.filter(k => k.mastered).length;
  const weak = ST.weakRanking(answers);
  const nm = id => { const n = T.parseNote(id); return T.spelledName(n, settings.nameStyle) + n.octave; };
  const modes = ST.byMode(answers);
  $('#statsBody').innerHTML = `
    <div class="stat-grid">
      <div><span class="label">総回答</span><b class="num">${o.total}</b></div>
      <div><span class="label">正解率</span><b class="num">${pct(o.rate)}</b></div>
      <div><span class="label">平均</span><b class="num">${fmtSec(o.avgMs)}</b></div>
      <div><span class="label">ト音記号</span><b class="num">${per('treble')}</b></div>
      <div><span class="label">ヘ音記号</span><b class="num">${per('bass')}</b></div>
      <div><span class="label">音だけ</span><b class="num">${per('ear')}</b></div>
      <div><span class="label">連続日数</span><b class="num">${S.streak(answers).days}日</b></div>
      <div><span class="label">練習した日</span><b class="num">${S.countByDay(answers).size}日</b></div>
      <div><span class="label">声の聞き取り</span><b class="num">${pct(ST.voiceRate(answers))}</b></div>
    </div>
    ${weakMapHtml()}
    <div class="field"><div class="label">この2週間</div>
      ${dailyChartSvg(ST.daily(answers, 14))}
      <div class="legend"><span><i style="background:var(--accent2)"></i>問題数</span><span><i style="background:var(--accent)"></i>正解率</span></div>
    </div>
    <div class="field"><div class="label">鍵盤マップ（その音の正解率。安定して読めるようになると灯ります）</div>
      ${masterySvg(keys)}
      <p class="mastery-note">灯った鍵盤 <b class="num">${lit}</b> / 52</p>
    </div>
    <div class="field"><div class="label">モード別</div>
      <table class="mode-table"><tr><th>モード</th><th>回答</th><th>正解率</th><th>平均</th></tr>
      ${modes.map(m => `<tr><td>${m.label}</td><td class="num">${m.total}</td><td class="num">${pct(m.rate)}</td><td class="num">${fmtSec(m.avgMs)}</td></tr>`).join('')}
      </table>
    </div>
    ${taStatsHtml()}
    ${gachanStatsHtml()}
    <div class="field"><div class="label">苦手な音（3回以上出た音のまちがえ率）</div>
      <div class="weak-list">${weak.length ? weak.map(s => `
        <div class="weak-row"><span>${CLEF_SHORT[s.c] || ''}・${nm(s.n)}</span><span class="bar"><i style="width:${Math.round(100 * s.ng / s.tot)}%"></i></span><span class="num">${Math.round(100 * s.ng / s.tot)}%</span></div>`).join('') : '<p class="hint">まだ苦手な音はありません。</p>'}
      </div>
      ${weak.length ? '<button class="btn-primary block" id="btnWeak2" style="margin-top:12px">苦手な音を練習する</button>' : ''}
    </div>`;
  const b = $('#btnWeak2');
  if (b) b.onclick = () => startWeak();
}

/* 苦手克服モード：まちがいが多い・遅い音を中心に出題 */
function startWeak() {
  const ear = settings.mode === 'hear';
  let keys = ST.weakKeys(answers, { clefs: ear ? ['ear'] : ['treble', 'bass'] });
  // 苦手な音がまだ少ないときは、いまの設定の範囲から、あまり読んでいない音を足す（「苦手克服で10問」のおつかいが、いつでもできるように）
  const few = keys.length < 2;
  if (few) {
    const all = Q.buildPool(sessionConfig());
    keys = [...new Set([...keys, ...ST.rareKeys(answers, (ear ? earPool(all) : all).map(p => p.key))])];
  }
  const pool = keys.map(k => { const [clef, id] = k.split(':'); return { clef, note: T.parseNote(id), key: k }; });
  const grand = pool.some(p => p.clef === 'treble') && pool.some(p => p.clef === 'bass');
  chooseInput(few ? '苦手克服（苦手な音がまだ少ないので、あまり読んでいない音を20問）' : '苦手克服（まちがいが多い音を20問）', () => startSession({
    pool, weak: true, count: 20,
    score: ear ? settings.score : grand ? 'grand' : pool[0].clef,
    mode: ear ? 'hear' : (settings.mode === 'hear' ? 'see' : settings.mode),
  }), { menu: 'btnWeak' });
}
$('#btnWeak').addEventListener('click', () => startWeak());

/* ---------------- タイムアタック（1分で何問読めるか） ---------------- */
const TA_MS = 60000;
function startTimeAttack() {
  const cfg = sessionConfig();
  startSession({ ta: { id: 'ta' + Date.now().toString(36), tk: ST.configKey(cfg), end: 0 }, count: 0, stopOnMiss: false });
}
function taTick() {
  if (!session || !session.ta || !session.ta.end) return;
  const left = Math.max(0, session.ta.end - performance.now());
  $('#progText').textContent = `残り ${Math.ceil(left / 1000)}秒・${session.answers.filter(a => a.ok).length}問正解`;
  $('#progBar').style.width = `${(100 * left) / TA_MS}%`;
  $('#progBar').parentElement.classList.toggle('ta-low', left < 10000);
  if (left <= 0) { clearInterval(session.ta.iv); finishSession(); }
}
const TA_LABEL_MODE = { see: '楽譜', hear: '音だけ', both: '楽譜と音' };
const TA_LABEL_SCORE = { treble: 'ト音記号', bass: 'ヘ音記号', grand: '大譜表', ear: '' };
const TA_LABEL_ACC = { none: '', sf: '♯♭', sfn: '♯♭♮' };
function taLabel(tk) {
  const [m, sc, lv, acc, ks, du] = String(tk).split('|');
  return [TA_LABEL_MODE[m], TA_LABEL_SCORE[sc], LEVEL_NAMES[lv], TA_LABEL_ACC[acc], +ks ? `調号${ks}つまで` : '', du === '1' ? '上下同時' : '']
    .filter(Boolean).join('・');
}

/* ---------------- 回答ボタン（鍵盤） ---------------- */
const WHITE_PC = [0, 2, 4, 5, 7, 9, 11];
function useBlackKeys() {
  return (settings.accidentals || 'none') !== 'none' || (settings.keySig || 0) > 0;
}
/* 本物の位置の鍵盤：range = [最低音, 最高音]（MIDI番号） */
function buildFullKeys(black, [lo, hi]) {
  const wrap = $('#keys');
  const { whites, blacks } = K.layoutKeys(lo, hi);
  const n = whites.length;
  let html = `<div class="keys-inner" style="width:max(100%, ${n * K.MIN_KEY_PX}px)">`;
  for (const m of whites) {
    const l = letterOfMidi(m), oct = octaveOfMidi(m);
    const small = m === 60 ? '中央' : l === 0 ? `${T.nameOf(0, 'letter')}${oct}` : '';
    html += `<button class="wkey${m === 60 ? ' mid-c' : ''}" data-pc="${m % 12}" data-midi="${m}" data-letter="${l}" aria-label="${T.nameOf(l, settings.nameStyle)}${oct}">
      <b>${T.nameOf(l, settings.nameStyle)}</b><small>${small}</small></button>`;
  }
  const bw = (100 / n) * 0.62;
  for (const { m, after } of blacks) {
    const style = `left:calc(${(after * 100) / n}% - ${bw / 2}%);width:${bw}%`;
    if (black) {
      const [sh, fl] = T.blackKeyName(m % 12, settings.nameStyle).split('／');
      html += `<button class="bkey live" data-pc="${m % 12}" data-midi="${m}" style="${style}" aria-label="${sh}、${fl}"><span>${sh}</span><span>${fl}</span></button>`;
    } else {
      html += `<span class="bkey" style="${style}"></span>`;
    }
  }
  html += '</div>';
  wrap.className = 'keys full' + (black ? ' with-black' : '') + (n > 14 ? ' tight' : '');
  wrap.innerHTML = html;
}
/* 鍵盤の表示位置：指定した高さが真ん中に来るよう横スクロール */
function scrollKeysTo(midi, smooth = false) {
  const wrap = $('#keys');
  if (!wrap.classList.contains('full')) return;
  const el = wrap.querySelector(`[data-midi="${midi}"]`) || [...wrap.querySelectorAll('.wkey')].reduce((best, k) => (Math.abs(+k.dataset.midi - midi) < Math.abs(+best.dataset.midi - midi) ? k : best));
  if (!el) return;
  const left = el.offsetLeft + el.offsetWidth / 2 - wrap.clientWidth / 2;
  if (typeof wrap.scrollTo === 'function') wrap.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' });
  else wrap.scrollLeft = Math.max(0, left);
}
/* 問題ごとの表示位置：大譜表は上段・下段それぞれの音域の真ん中、それ以外は出題の音域の真ん中 */
function scrollKeysForPart(smooth) {
  if (!session || !session.keyRange) return;
  const part = cur();
  const mid = part && session.clefMid[part.clef] != null ? session.clefMid[part.clef] : session.clefMid.all;
  scrollKeysTo(mid, smooth);
}
function keyMidiEls(m) { return $$(`#keys [data-midi="${m}"]`); }

function buildKeys(black = session ? session.black : useBlackKeys(), range = session ? session.keyRange : null) {
  if (range) return buildFullKeys(black, range);
  const wrap = $('#keys');
  wrap.className = 'keys';
  const sub = settings.nameStyle === 'solfege' ? 'letter' : 'solfege';
  let html = '';
  for (let i = 0; i < 7; i++) {
    html += `<button class="wkey" data-pc="${WHITE_PC[i]}" data-letter="${i}" aria-label="${T.nameOf(i, settings.nameStyle)}">
      <b>${T.nameOf(i, settings.nameStyle)}</b><small>${T.nameOf(i, sub)}</small></button>`;
  }
  // 黒鍵（ド♯・レ♯・ファ♯・ソ♯・ラ♯）。♯・♭や調号を練習するときは押して答えられる
  for (const [after, pc] of [[1, 1], [2, 3], [4, 6], [5, 8], [6, 10]]) {
    const style = `left:calc(${(after * 100) / 7}% - 4.1%)`;
    if (black) {
      const [sh, fl] = T.blackKeyName(pc, settings.nameStyle).split('／');
      html += `<button class="bkey live" data-pc="${pc}" style="${style}" aria-label="${sh}、${fl}"><span>${sh}</span><span>${fl}</span></button>`;
    } else {
      html += `<span class="bkey" style="${style}"></span>`;
    }
  }
  wrap.classList.toggle('with-black', !!black);
  wrap.innerHTML = html;
}
function keyEls(pc) { return $$(`#keys [data-pc="${pc}"]`); }
function tapKey(b) {
  piano.unlock();
  if (b.dataset.midi && session && session.keyRange && cur()) {
    const m = +b.dataset.midi;
    const j = judgeKey(m, cur().note, true);
    answer(j.pc, 'tap', { pressed: m, ok: j.ok, octaveOff: j.octaveOff });
  } else {
    answer(+b.dataset.pc, 'tap');
  }
}
let touchKey = null;
$('#keys').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-pc]');
  if (!b || !b.matches('button')) return;
  if (b.dataset.midi && e.pointerType === 'touch') {
    // 横スクロールのための指の動きでは答えない
    touchKey = { b, x: e.clientX, y: e.clientY, id: e.pointerId };
    b.classList.add('press');
    return;
  }
  e.preventDefault();
  tapKey(b);
});
const endTouch = () => { if (touchKey) touchKey.b.classList.remove('press'); touchKey = null; };
$('#keys').addEventListener('pointermove', e => {
  if (touchKey && touchKey.id === e.pointerId && Math.hypot(e.clientX - touchKey.x, e.clientY - touchKey.y) > 10) endTouch();
});
$('#keys').addEventListener('pointercancel', endTouch);
$('#keys').addEventListener('scroll', endTouch, { passive: true });
$('#keys').addEventListener('pointerup', e => {
  if (!touchKey || touchKey.id !== e.pointerId) return;
  const b = touchKey.b;
  endTouch();
  tapKey(b);
});
// pointer イベントのない古い端末向け
$('#keys').addEventListener('click', e => {
  if (window.PointerEvent) return;
  const b = e.target.closest('button[data-pc]');
  if (b) answer(+b.dataset.pc, 'tap');
});

/* ---------------- 練習 ---------------- */
function sessionConfig(over = {}) {
  return Object.assign({
    score: settings.score, level: settings.level, custom: settings.custom,
    count: settings.count, mode: settings.mode, stopOnMiss: settings.stopOnMiss,
    accidentals: settings.accidentals || 'none', keySig: settings.keySig || 0, dual: !!settings.dual, wide: !!settings.wide,
    qtype: settings.qtype || 'single', melodyLen: settings.melodyLen || 6,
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
  // 上下同時は大譜表で、上段・下段の両方に候補があるときだけ。音だけのモードでは使わない
  if (cfg.qtype !== 'single') cfg.count = questionCount(cfg);
  cfg.dual = cfg.dual && cfg.qtype === 'single' && layout === 'grand' && mode !== 'hear' && pool.some(p => p.clef === 'treble') && pool.some(p => p.clef === 'bass');
  if (mode === 'hear') cfg.keySig = 0;  // 楽譜がないので調号はなし（♯・♭の音は出る）
  const ranges = mode === 'hear' ? null : (over.pool ? rangesOfPool(pool) : Q.stepRanges(cfg));
  let useVoice = cfg.mode === 'voice' || settings.input === 'voice';
  let useMic = cfg.mode !== 'voice' && settings.input === 'mic';
  if (useMic && !micSupported()) { useMic = false; toast('このブラウザはマイクに対応していないので、ボタンで答えてください', 4500); }
  fixInput();
  let useMidi = cfg.mode !== 'voice' && settings.input === 'midi';
  if (useMidi && !midiSupported()) {
    useMidi = false;
    toast('このブラウザは電子ピアノの接続に対応していないので、ボタンで答えてください（PC・Android の Chrome で使えます）', 5000);
  }
  if (useVoice && !speechSupported()) {
    useVoice = false;
    toast('このブラウザは音声認識に対応していないので、ボタンで答えてください', 4500);
  }
  voice.stop();
  voice.style = settings.nameStyle;
  const black = cfg.accidentals !== 'none' || cfg.keySig > 0 || pool.some(p => p.note.acc);
  session = {
    cfg, mode, recMode: cfg.mode === 'voice' ? 'voice' : mode, voice: useVoice, voiceFails: 0, midi: useMidi, mic: useMic, black,
    pool, layout, view: ranges ? viewFor(layout, ranges) : null,
    history: [], answers: [], done: 0, combo: 0, q: null, startT: 0, locked: true, timer: null,
    weak: !!over.weak, token: 0, replays: 0, ta: over.ta || null, rc: over.rc || null, program: over.program || null, over,
  };
  session.keyRange = settings.keyRange !== 'octave' ? K.rangeOfPool(pool) : null;
  const avg = list => (list.length ? Math.round(list.reduce((s, p) => s + T.midiOf(p.note), 0) / list.length) : null);
  session.clefMid = { all: avg(pool), treble: avg(pool.filter(p => p.clef === 'treble')), bass: avg(pool.filter(p => p.clef === 'bass')) };
  buildKeys(black, session.keyRange);
  show('play');
  $('#rcStrip').hidden = !session.rc;
  buddyInit();
  $('#staff').classList.toggle('hidden', mode === 'hear');
  $('#listen').classList.toggle('hidden', mode !== 'hear');
  $('#btnRef').classList.toggle('hidden', mode !== 'hear');
  $('#mic').classList.toggle('hidden', !useVoice);
  setMic('', '準備中…');
  $('#midiInd').classList.toggle('hidden', !useMidi);
  $('#progBar').parentElement.classList.remove('ta-low');
  if (useMidi) connectMidi();
  $('#pianoInd').classList.toggle('hidden', !useMic);
  if (useMic) connectMic(pool); else { pianoMic.stop(); piano.recording = false; }
  $('#staff').innerHTML = '<div class="loading">楽譜を準備しています…</div>';
  const waits = [];
  if (mode !== 'hear') waits.push(waitVexFlow());
  if (mode !== 'see' || (settings.playAfter && !useMidi)) {
    const ms = new Set();
    for (const p of pool) for (const d of black ? [-1, 0, 1] : [0]) ms.add(T.midiOf(p.note) + d);
    waits.push(piano.preload([...ms]));
  }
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

/* いま答える音（上下同時のときは上段→下段の順） */
function cur() {
  return session && session.q ? session.q.parts[session.q.idx] : null;
}

const NOTE_OK = '#23955a', NOTE_NG = '#d6363c', NOTE_NOW = '#2b6fe0';
function drawCurrent() {
  const q = session.q;
  const ink = cssVar('--paper-ink') || '#222';
  const pending = 'color-mix(in srgb, ' + ink + ' 35%, transparent)';
  // 譜面の紙はどのテーマでも明るいので、色はテーマによらず固定：正解＝緑、まちがい＝赤、いま答える音＝青（うしろに丸）
  const seq = q.type === 'melody' || q.arp;
  const notes = q.parts.map((p, i) => ({
    clef: p.clef, note: p.note, shown: p.shown, dur: p.dur,
    color: p.result === true ? NOTE_OK : p.result === false ? NOTE_NG
      : seq ? (i === q.idx ? NOTE_NOW : ink)
      : q.type === 'chord' ? ink
      : (q.parts.length > 1 && i !== q.idx ? pending : ink),
    halo: seq && p.result === undefined && i === q.idx ? 'rgba(43, 111, 224, .2)' : null,
  }));
  renderQuestion(window.VexFlow, $('#staff'), {
    layout: session.layout, clef: notes[0].clef, note: notes[0].note, notes, kind: q.arp ? 'melody' : q.type, keySig: q.ks, view: session.view, ink,
  });
}

function nextQuestion() {
  clearTimeout(session.timer);
  const token = ++session.token;
  voice.stop();
  const total = session.cfg.count;
  const done = session.done;
  if (total && done >= total) return finishSession();
  const stats = Q.noteStats(answers);
  const next = session.program && session.program.questions[done];
  const q = next ? { ...next, parts: next.parts.map(p => ({ ...p })) } : Q.makeQuestion(session.pool, session.cfg, { stats, history: session.history, weak: session.weak });
  if (next) paintRcStrip(next.section);
  q.idx = 0;
  q.id = Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  session.q = q;
  session.history.push(q);
  resetKeys();
  $('#btnNext').classList.add('hidden');
  $('#sheetMsg').classList.remove('show');
  $('#sheet').classList.remove('ok', 'ng');
  $('#feedback').innerHTML = keyHeader();
  session.replays = 0;
  scrollKeysForPart(session.done > 0);
  pianoMic.rearm();
  const mode = session.mode;
  if (mode !== 'hear') drawCurrent();
  $('#btnReplay').classList.toggle('hidden', mode === 'see');
  if (session.ta) {
    if (session.ta.end) taTick();
    else { $('#progText').textContent = '残り 60秒'; $('#progBar').style.width = '100%'; }
  } else {
    $('#progText').textContent = total ? `${done + 1}/${total}` : `${done + 1}問目`;
    $('#progBar').style.width = total ? `${(100 * done) / total}%` : `${Math.min(100, done * 2)}%`;
  }
  const begin = () => {
    if (!session || session.token !== token) return;
    if (session.ta && !session.ta.end) {
      // 最初の問題が出た瞬間から1分
      session.ta.end = performance.now() + TA_MS;
      session.ta.iv = setInterval(taTick, 200);
    }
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

/* 発表会：いま、どの曲を弾いているか */
function paintRcStrip(i) {
  const sec = session.program.sections[i], el = $('#rcStrip');
  el.classList.toggle('m', session.program.kind === 'm');
  el.innerHTML = '<span></span><span></span>';
  el.firstChild.textContent = sec.name || '週の発表会';
  el.lastChild.textContent = sec.title;
  if (session.rcSection !== i) { if (i) buddySay(`つぎは「${sec.title}」！`); session.rcSection = i; }
}

function resetKeys() {
  $$('#keys button').forEach(k => k.classList.remove('ok', 'ng', 'hint', 'press'));
}

/* 調号と、上下同時のときの案内 */
function keyHeader() {
  const q = session.q;
  const bits = [];
  if (q.ks && q.ks !== 'C' && session.mode !== 'hear') {
    const k = T.keySig(q.ks);
    bits.push(`${k.name}（${k.count > 0 ? '♯' : '♭'}${Math.abs(k.count)}つ）`);
  }
  const done = q.parts.filter(p => p.result !== undefined).length;
  if (q.type === 'melody') bits.push(`メロディ・左から順に（${done + 1}/${q.parts.length}音め）`);
  else if (q.arp) bits.push(`分散和音・左から順に（${done + 1}/${q.parts.length}音め）`);
  else if (q.type === 'chord') bits.push(`和音・3つの音をどの順でも（あと${q.parts.length - done}つ）`);
  else if (q.parts.length > 1) bits.push(q.idx === 0 ? '上段の音から' : '次は下段の音');
  return bits.length ? `<small>${bits.join('・')}</small>` : '&nbsp;';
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
    onMatch: (p, heard) => {
      if (!session || session.token !== token) return;
      session.voiceFails = 0;
      answer(pcOf(p.letter, p.acc), 'voice', { heard });
    },
    onMiss: heard => {
      if (!session || session.token !== token || session.locked) return;
      // 聞き取れなかった：まちがいとは別に記録して、同じ問題でもう一度聞く
      const rec = baseRecord(cur(), -1, false, 'voice');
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

function pcOf(letter, acc = 0) {
  return (((WHITE_PC[letter] + acc) % 12) + 12) % 12;
}

function baseRecord(part, pc, ok, input) {
  const wl = pc >= 0 ? T.whiteLetterOfPc(pc) : null;
  const rec = {
    id: S.newAnswerId(), t: Date.now(), d: S.localDate(), m: session.recMode, l: session.mode === 'hear' ? 'none' : session.layout,
    c: part.clef, n: T.toId(part.note), a: wl === null ? -1 : wl, ok, ms: Math.round(performance.now() - session.startT), i: input,
    lv: session.rc ? 'stage' : session.weak ? 'weak' : session.cfg.level,
  };
  if (pc >= 0) rec.ap = pc;
  if (session.q.ks && session.q.ks !== 'C') rec.ks = session.q.ks;
  if (part.shown) rec.sh = part.shown;
  if (session.q.type) { rec.qt = session.q.type === 'melody' ? 'mel' : 'chd'; rec.qg = session.q.id; }
  else if (session.q.parts.length > 1) rec.du = 1;
  if (session.rc) rec.rc = session.rc.key;
  if (session.ta) { rec.ta = session.ta.id; rec.tk = session.ta.tk; }
  return rec;
}

/* 鳴らす：上下同時なら2音を和音で */
function playCurrent(opts = {}) {
  if (!session || !session.q) return Promise.resolve(null);
  const el = $('#listen');
  el.classList.add('playing');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('playing'), 1800);
  const parts = opts.only ? [opts.only] : session.q.parts;
  if ((session.q.type === 'melody' || session.q.arp) && !opts.only) {
    // メロディ・分散和音は1音ずつ順に（2分音符は長めに）
    let at = 0;
    return Promise.all(parts.map(p => { const when = at; at += p.dur === 'h' ? 1100 : 550; return new Promise((res, rej) => setTimeout(() => piano.play(T.midiOf(p.note), { ...opts, dur: p.dur === 'h' ? 1.6 : 0.9, stopOthers: false }).then(res, rej), when)); })).then(ts => ts[0]);
  }
  return Promise.all(parts.map((p, i) => piano.play(T.midiOf(p.note), { ...opts, stopOthers: i === 0 }))).then(ts => ts[0]);
}

/* ---------- ピアノの音をマイクで聞く ---------- */
const pianoMic = new PianoMic();
// アプリが音を鳴らしている間（と響きが消えるまで）は聞かない
{
  const play = piano.play.bind(piano);
  piano.play = (m, opts = {}) => { pianoMic.mute(((opts.dur || 1.6) + 0.6) * 1000); return play(m, opts); };
}
function setPianoInd(state, text) {
  const m = $('#pianoInd');
  m.classList.toggle('on', state === 'on');
  m.classList.toggle('warn', state === 'warn');
  $('#pianoText').textContent = text;
}
async function connectMic(pool) {
  setPianoInd('', 'マイクを準備しています…');
  const [lo, hi] = K.rangeOfPool(pool);
  try {
    piano.unlock();
    piano.recording = true;
    await pianoMic.start(piano.ctx, { minMidi: lo - 1, maxMidi: hi + 1, sensitivity: settings.micSens || 1 });
    setPianoInd('on', 'ピアノの音を聴いています');
    toast('ピアノの近くで、1音ずつ弾いてください。静かな部屋がおすすめです', 3500);
  } catch (e) {
    piano.recording = false;
    if (session) session.mic = false;
    setPianoInd('warn', 'ボタンで答えてください');
    toast(e.message, 6000);
  }
}
let pianoLvlShown = 0;
pianoMic.onLevel = o => {
  if (!session || !session.mic) return;
  const now = performance.now();
  if (now - pianoLvlShown < 80) return;
  pianoLvlShown = now;
  const i = $('#pianoLvl');
  i.style.width = `${Math.min(100, Math.round((100 * o.level) / Math.max(o.gate * 4, 0.05)))}%`;
  i.classList.toggle('over', o.level > o.gate);
  if (o.live != null && o.level > o.gate) $('#pianoText').textContent = `聞こえた音：${midiName(o.live)}`;
};
pianoMic.onNote = n => {
  if (!session || !session.mic || !$('#play').classList.contains('on')) return;
  (keyMidiEls(n.midi).length ? keyMidiEls(n.midi) : keyEls(n.midi % 12)).forEach(k => { k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 200); });
  if (session.locked || !cur()) return;
  const j = judgeKey(n.midi, cur().note, settings.midiStrict !== false);
  answer(j.pc, 'mic', { pressed: n.midi, ok: j.ok, octaveOff: j.octaveOff });
};

/* ---------- 電子ピアノ ---------- */
function setMidiInd(state, text) {
  const m = $('#midiInd');
  m.classList.toggle('on', state === 'on');
  m.classList.toggle('warn', state === 'warn');
  $('#midiText').textContent = text;
}

midi.onDevices = names => {
  if (!session || !session.midi) return;
  if (names.length) setMidiInd('on', '🎹 ' + names[0]);
  else setMidiInd('warn', '電子ピアノが見つかりません。USB でつないでください');
};

async function connectMidi() {
  setMidiInd('', '電子ピアノに接続しています…');
  try {
    const names = await midi.start();
    midi.onDevices(names);
  } catch (e) {
    if (session) session.midi = false;
    setMidiInd('warn', 'ボタンで答えてください');
    toast(e.message, 6000);
  }
}

function midiName(m) {
  const l = letterOfMidi(m);
  if (l === null) return T.blackKeyName(m % 12, settings.nameStyle).split('／')[0] + octaveOfMidi(m - 1);
  return T.nameOf(l, settings.nameStyle) + octaveOfMidi(m);
}

function pressedText(input, extra) {
  if (input === 'mic' && extra.pressed != null) return `｜聞こえた音：${midiName(extra.pressed)}`;
  return input === 'midi' && extra.pressed != null ? `｜押した鍵盤：${midiName(extra.pressed)}` : '';
}

midi.onNote = m => {
  if (!session || !session.midi || !$('#play').classList.contains('on')) return;
  (keyMidiEls(m).length ? keyMidiEls(m) : keyEls(m % 12)).forEach(k => { k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 150); });
  if (session.locked || !cur()) return;
  const j = judgeKey(m, cur().note, settings.midiStrict !== false);
  answer(j.pc, 'midi', { pressed: m, ok: j.ok, octaveOff: j.octaveOff });
};

const TIPS = {
  'treble:G4': 'ト音記号の渦巻きが巻きつく線がソ',
  'bass:F3': 'ヘ音記号の2つの点ではさむ線がファ',
  'treble:C4': '中央のド（ト音記号の下第1線）',
  'bass:C4': '中央のド（ヘ音記号の上第1線）',
};

/* 正解の音の説明（位置・調号・臨時記号・異名同音） */
function explain(part) {
  const q = session.q;
  let where;
  if (part.clef === 'ear') {
    where = T.isMiddleC(part.note) ? '中央のド' : `${T.toId(part.note)}（中央のドから${T.midiOf(part.note) > 60 ? '上' : '下'}）`;
  } else {
    const step = T.staffStep(part.note, part.clef);
    where = (session.layout === 'grand' ? (part.clef === 'treble' ? '上段・' : '下段・') : '') + T.positionLabel(step);
  }
  const why = [];
  if (part.shown === '#' || part.shown === 'b') why.push(`${part.shown === '#' ? '♯' : '♭'}がついている`);
  else if (part.shown === 'n') why.push('♮で調号の♯・♭を取り消し');
  else if (part.note.acc && q.ks !== 'C') why.push(`調号で${part.note.acc > 0 ? '♯' : '♭'}`);
  const pc = T.pitchClass(part.note);
  const wl = T.whiteLetterOfPc(pc);
  if (part.note.acc && wl !== null) why.push(`${T.nameOf(wl, settings.nameStyle)}の鍵盤`);
  const tip = !part.note.acc && !part.shown ? TIPS[part.clef + ':' + T.toId(part.note)] : null;
  return [where, ...why, tip].filter(Boolean).join('｜');
}

function answer(pc, input, extra = {}) {
  if (!session || session.locked || !cur()) return;
  session.locked = true;
  voice.stop();
  const q = session.q;
  if (q.type === 'chord' && !q.arp) {
    // 和音（縦に重ねた形）：押した音が、まだ答えていない音のどれかと合えば、その音の正解
    const strict = extra.pressed != null && (input === 'tap' ? !!session.keyRange : settings.midiStrict !== false);
    const hit = q.parts.findIndex(p => p.result === undefined && (extra.pressed != null
      ? (strict ? T.midiOf(p.note) === extra.pressed : T.pitchClass(p.note) === ((extra.pressed % 12) + 12) % 12)
      : T.pitchClass(p.note) === pc));
    if (hit >= 0) { q.idx = hit; extra = { ...extra, ok: true, octaveOff: false }; }
  }
  const part = cur();
  const target = T.pitchClass(part.note);
  const ok = extra.ok !== undefined ? extra.ok : pc === target;
  const rec = baseRecord(part, pc, ok, input);
  if ((input === 'midi' || input === 'tap' || input === 'mic') && extra.pressed != null) rec.pm = extra.pressed;
  if (input === 'voice') { rec.v = 'ok'; rec.heard = String(extra.heard || '').slice(0, 40); }
  if (session.voice) setMic('', input === 'voice' ? `「${extra.heard}」` : '…');
  if (session.replays) rec.rp = session.replays;
  // 電子ピアノで答えたときは、ピアノ自体が鳴るのでアプリの音は重ねない（音を聴くモードの確認音は鳴らす）
  if (input === 'midi' || input === 'mic' ? session.mode === 'hear' && !ok : (session.mode !== 'see' || settings.playAfter)) playCurrent({ dur: 1.1, only: part }).catch(() => {});
  $('#btnReplay').classList.remove('hidden');
  answers.push(rec);
  session.answers.push(rec);
  S.saveAnswers(answers);
  part.result = ok;

  const right = T.spelledName(part.note, settings.nameStyle);
  const nextIdx = q.parts.findIndex(p => p.result === undefined);
  const more = nextIdx >= 0;
  const info = explain(part);
  resetKeys();
  if (ok) {
    session.combo++;
    if (session.keyRange) keyMidiEls(extra.pressed != null ? extra.pressed : T.midiOf(part.note)).forEach(k => k.classList.add('ok'));
    else if (pc >= 0) keyEls(pc).forEach(k => k.classList.add('ok'));
    $('#sheet').classList.add('ok');
    if (!session.ta) FX.starBurst($('#sheet'), { n: (session.combo || 0) >= 5 ? 10 : 6 });
    $('#feedback').innerHTML = `<span class="ans ok">${right}</span><small>${info}${pressedText(input, extra)}</small>`;
    session.misses = 0;
    let say = '';
    if (G.COMBO_STEPS.includes(session.combo)) {
      say = songLine('combo', { combo: session.combo }) || '';
    } else if (Math.random() < 0.35) say = Math.random() < 0.5 ? (songLine('p_ok') || pick(BUDDY_OK)) : pick(BUDDY_OK);
    buddyReact(true, say);
    $('#comboText').textContent = session.combo >= 3 ? `${session.combo}連続` : '';
  } else {
    session.combo = 0;
    session.misses = (session.misses || 0) + 1;
    $('#comboText').textContent = '';
    let say = Math.random() < 0.4 ? (songLine('p_ng') || pick(BUDDY_NG)) : pick(BUDDY_NG);
    if (session.misses === 2) say = songLine('miss') || say;
    if (session.rc) buddySay(pick(BUDDY_STAGE));   // 発表会では、しょんぼりしない
    else buddyReact(false, say);
    if (session.keyRange) {
      if (extra.pressed != null) keyMidiEls(extra.pressed).forEach(k => k.classList.add('ng'));
      const t = T.midiOf(part.note);
      keyMidiEls(t).forEach(k => k.classList.add('hint'));
      scrollKeysTo(t, true);  // 正解の鍵盤が見えるように
    } else {
      if (pc >= 0) keyEls(pc).forEach(k => k.classList.add('ng'));
      keyEls(target).forEach(k => k.classList.add('hint'));
    }
    $('#sheet').classList.add('ng');
    const octMsg = extra.octaveOff ? '<small>鍵盤の音名は合っています。オクターブがちがいます</small>' : '';
    $('#feedback').innerHTML = `<span class="ng">正解は <span class="ans">${right}</span>（${T.toId(part.note)}）</span>${octMsg}<small>${info}${pressedText(input, extra)}</small>`;
  }
  if (more) q.idx = nextIdx;
  if (session.mode !== 'hear') drawCurrent();
  const stop = !ok && session.cfg.stopOnMiss;
  let wait = ok ? (session.mode === 'hear' ? 900 : (info.includes('｜') ? 750 : 450)) : (session.mode === 'hear' ? 1900 : 1500);
  if (session.ta) wait = ok ? (session.mode === 'hear' ? 450 : 220) : (session.mode === 'hear' ? 1100 : 700);
  if (more && (q.type === 'melody' || q.type === 'chord')) {
    // メロディ・和音：止まらずに次の音へ（時間は次の音から計る）
    session.startT = performance.now();
    session.locked = false;
    pianoMic.rearm();
    clearTimeout(session.keyTimer);
    session.keyTimer = setTimeout(() => { if (session && session.q === q) resetKeys(); }, 450);
    if (session.voice) listen(session.token);
    return;
  }
  if (more) {
    // 上下同時：続けて下段の音へ（時間は下段の音を答え始めたところから計る）
    session.timer = setTimeout(() => {
      if (!session || session.q !== q) return;
      resetKeys();
      $('#sheet').classList.remove('ok', 'ng');
      $('#feedback').innerHTML = keyHeader();
      scrollKeysForPart(true);
      pianoMic.rearm();
      session.startT = performance.now();
      session.locked = false;
      if (session.voice) listen(session.token);
    }, session.ta ? (ok ? 150 : 600) : (ok ? 350 : 1200));
    return;
  }
  session.done++;
  if (stop) {
    $('#btnNext').classList.remove('hidden');
    $('#btnNext').focus({ preventScroll: true });
  } else {
    session.timer = setTimeout(nextQuestion, wait);
  }
}
$('#btnNext').addEventListener('click', () => nextQuestion());
$('#btnReplay').addEventListener('click', () => {
  piano.unlock();
  if (session && !session.locked) session.replays++;
  playCurrent().catch(err => toast(err.message));
});
$('#btnRef').addEventListener('click', () => { piano.unlock(); piano.play(60, { dur: 1.2 }).catch(err => toast(err.message)); });

function missLabel(a) {
  const n = T.parseNote(a.n);
  return `${CLEF_SHORT[a.c] || ''}・${T.spelledName(n, settings.nameStyle)}${n.octave}`;
}

function gcResult(s, taInfo) {
  const ids = new Set(session.answers.map(a => a.id));
  const prevAnswers = answers.filter(a => !ids.has(a.id));
  const before = G.levelOf(gcExp(prevAnswers));
  const after = realLevel();   // 経験値・レベル・音符は本当の記録で数える（開発者モードでも同じ）
  const day = S.localDate();
  const questNow = QU.questProgress(day, answers).complete && !QU.questProgress(day, prevAnswers).complete;
  const stNow = QU.questStreak(answers, day);
  const notesGain = notesOf(answers) - notesOf(prevAnswers);
  const r = { level: after.level, fromLevel: before.level, levelUp: after.level > before.level, rate: s.rate, avgMs: s.avgMs, answered: s.answered, correct: s.correct };
  if (taInfo) Object.assign(r, { ta: true, newRecord: taInfo.isNew, best: taInfo.best });
  let line = G.resultLine(LINES, r, { recent: gcRecent() });
  if (!r.levelUp && questNow) line = G.pickLine(LINES, 'quest_done', lineState(), { recent: gcRecent(), vars: { streak: stNow.current } }) || line;
  gcRemember(line);
  const face = s.answered && s.rate < 0.5 ? 'smile' : 'happy';
  $('#gcMini').innerHTML = GD.figureHtml({ wear: wearNow(), face, cls: 'gc-mini', faces: [face] });
  $('#gcSay').textContent = line ? line.text : '';
  $('#gcGain').innerHTML = `<b>♪+${notesGain}</b>・<span class="num">+${after.exp - before.exp} EXP</span>` + (r.levelUp ? `・レベル ${after.level} になりました` : '')
    + (questNow ? '<br>きょうのおつかい達成' : '') + '<br><small>音符は「おみせ」で、服や庭の物と交換できるよ</small>';
  if (r.levelUp) { settings.gachanSeen = after.level; persistSettings(); }
  checkTrophies(900);
  if (r.levelUp || questNow || (s.rate >= 0.9 && s.answered >= 5)) setTimeout(() => FX.confetti({ n: r.levelUp ? 36 : 24 }), 250);
}

function finishSession() {
  clearTimeout(session.timer);
  if (session.ta) clearInterval(session.ta.iv);
  pianoMic.stop();
  piano.recording = false;
  voice.stop();
  if (session.rc && session.done >= session.cfg.count) {   // 発表会を、さいごまで弾いた
    session.locked = true;
    return recitals.finish(new Set(session.answers.map(a => a.id)));
  }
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
  const ta = session.ta;
  $('#resLabel').textContent = ta ? 'タイムアタック、おつかれさま。' : 'きょうの1曲、おつかれさま。';
  $('#resTA').hidden = !ta;
  if (ta) {
    const others = answers.filter(a => a.ta !== ta.id);
    const prev = ST.taBests(others).get(ta.tk);
    const full = ta.end && performance.now() >= ta.end - 50;
    const isNew = full && s.correct > 0 && (!prev || s.correct > prev.correct);
    const best = Math.max(prev ? prev.correct : 0, s.correct);
    $('#resTA').innerHTML = `1分で <b class="num">${s.correct}</b> 問正解${isNew ? '<span class="newrec">新記録</span>' : ''}<br><small>${taLabel(ta.tk)}・自己ベスト ${best}問${full ? '' : '（途中でやめた回）'}</small>`;
    if (isNew && prev) msg = `自己ベストを${s.correct - prev.correct}問更新！ ` + msg;
    session.taInfo = { isNew, best: prev ? prev.correct : null };
  }
  if (session.rc) { $('#resLabel').textContent = '発表会は、ここでひと休み。'; msg = recitals.leftText(); }
  gcResult(s, session.taInfo);
  $('#resMsg').textContent = msg;
  if (ta) $('#recoRes').hidden = true; else renderReco($('#recoRes'), false);
  const seen = new Set();
  const misses = s.mistakes.filter(a => !seen.has(a.c + a.n) && seen.add(a.c + a.n));
  $('#resMistakes').innerHTML = misses.map(a => `<span class="miss">${missLabel(a)}</span>`).join('');
  $('#btnRetryMiss').hidden = !misses.length;
  session.lastMisses = misses.map(a => ({ clef: a.c, note: T.parseNote(a.n), key: a.c + ':' + a.n }));
  session.locked = true;
  show('result');
  renderHome();
  notesNow();   // きょうの分を通帳に書いてから送る
  drive.schedule();
}

$('#btnQuit').addEventListener('click', () => {
  if (!session) return show('home');
  clearTimeout(session.timer);
  if (session.ta) clearInterval(session.ta.iv);
  pianoMic.stop();
  piano.recording = false;
  voice.stop();
  if (session.answers.some(a => a.v !== 'fail')) finishSession();
  else { session = null; renderHome(); show('home'); }
});
$('#btnAgain').addEventListener('click', () => (session && session.ta ? startTimeAttack() : session && session.rc ? recitals.restart() : startSession()));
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
    count: Math.min(10, Math.max(5, pool.length * 2)), weak: true, keySig: 0, accidentals: 'none', dual: false, wide: false,
  });
});

/* ---------------- キーボード操作（PC） ---------------- */
/* 1〜7 / C D E F G A B で白鍵。Shift を押しながら C D F G A で、その音の♯（黒鍵） */
const LETTER_KEYS = { c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, b: 6 };
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const playing = $('#play').classList.contains('on');
  if (e.key === 'Escape') {
    if (openSheets().length) { closeSheets(); return; }
    if (playing) $('#btnQuit').click(); else if (screen === 'rcStage' || screen === 'bdStage') show('home'); else goBack();
    return;
  }
  if (!playing) return;
  if ((e.key === 'Enter' || e.key === ' ') && !$('#btnNext').classList.contains('hidden')) { e.preventDefault(); nextQuestion(); return; }
  if (e.key === 'r' || e.key === 'R') { if (!e.shiftKey) { $('#btnReplay').click(); return; } }
  let letter = null;
  if (/^[1-7]$/.test(e.key)) letter = +e.key - 1;
  else if (LETTER_KEYS[e.key.toLowerCase()] !== undefined) letter = LETTER_KEYS[e.key.toLowerCase()];
  if (letter === null) return;
  e.preventDefault();
  let pc = WHITE_PC[letter];
  if (e.shiftKey && session && session.black && T.whiteLetterOfPc(pc + 1) === null) pc = pc + 1;
  keyEls(pc).forEach(k => { k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 120); });
  answer(pc, 'key');
});

/* ---------------- 起動 ---------------- */
applyTheme();
buildKeys();
renderHome();
drive.set(drive.state);
drive.startup();
renderSettingsDev();
devFromLink();
window.addEventListener('hashchange', devFromLink);
window.addEventListener('pageshow', e => { if (e.persisted) drive.restored(); });
// ホーム画面に追加したとき・電波がないときのための Service Worker
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
}
waitVexFlow().catch(() => {});

/* テスト用：アドレスに ?debug を付けたときだけ、いまの問題を外から見られるようにする */
if (typeof location !== "undefined" && /[?&]debug\b/.test(location.search)) window.__pntSession = () => session;
