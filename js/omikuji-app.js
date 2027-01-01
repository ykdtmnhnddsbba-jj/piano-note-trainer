/* お正月のおみくじの舞台を動かす：ごあいさつの窓 → 神社の舞台（筒をふる・最凶・7人が集まる・最強・いっしょに魔法・最高・ワーワー）→ ホームの入口
 * きまりと台本は omikuji.js、音は omikuji-fx.js。7人と舞台の並び・花火は、お祝いの日の舞台（party*.js）と同じ物を使う */
import * as O from './omikuji.js?v=202701010017';
import * as X from './omikuji-fx.js?v=202701010017';
import { CAST, byId, needsYomi, nameSize } from './party.js?v=202701010017';
import { createFx, drumroll, boom, SEVEN } from './party-fx.js?v=202701010017';
import { OMIKUJI_V } from './omikuji-data.js?v=202701010017';
import { applause } from './recital-app.js?v=202701010017';
import { pic } from './guests-ui.js?v=202701010017';

const K_OMIKUJI = 'pnt_omikuji_v1';   // { seen: 見終わった年, yomi: 声で呼ぶ時の読みかた }（この端末だけ。同期しない）
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const saveMemo = m => { try { localStorage.setItem(K_OMIKUJI, JSON.stringify({ ...read(K_OMIKUJI), ...m })); } catch { /* 保存できない環境 */ } };
const yomiOf = () => read(K_OMIKUJI).yomi || read('pnt_party_v1').yomi || '';   // お祝いの日に決めた読みかたがあれば、それを使う
const art = n => `img/omikuji/${n}.webp?v=${OMIKUJI_V}`;
const img = (src, cls) => `<img src="${src}" class="${cls}" alt="" draggable="false" decoding="async">`;
const ARTS = ['shrine', 'hinode', 'cloud', 'tube', 'bou', 'kyo', 'kyou', 'kou'];
const SIX = CAST.filter(c => c.id !== 'gachan');

/* figures: [晴れ着, 魔法の衣装] */
export function sceneHtml([plain, magic]) {
  const act = c => {
    const [x, b, w] = c.at, g = c.id === 'gachan';
    return `<button class="bd-act${c.back ? ' back' : ''}${g ? ' main' : ''}" data-om="act" data-id="${c.id}" aria-label="${c.name}" style="--x:${x};--b:${b};--w:${w};--c:${c.color}"><span class="bd-hop">${g ? `<span class="bd-fig om-plain">${plain}</span><span class="bd-fig om-magic">${magic}</span>` : `${pic(c.id)}<i class="om-wand"></i>`}</span></button>`;
  };
  return `<i class="om-sky dawn"></i><i class="om-sky kyo"></i><i class="om-sky kyou"></i><i class="om-sky kou"></i><i class="om-rays"></i>
    <canvas class="bd-sky"></canvas>${img(art('hinode'), 'om-hinode')}${img(art('shrine'), 'om-floor')}
    ${img(art('cloud'), 'om-cloud')}${img(art('cloud'), 'om-cloud r')}
    <i class="om-dark"></i>${CAST.filter(c => c.back).map(act).join('')}${CAST.filter(c => !c.back).map(act).join('')}
    <button class="om-tube" data-om="shake" aria-label="みくじ筒をふる" disabled><span class="om-bou">${img(art('bou'), '')}</span>${img(art('tube'), '')}</button>
    <div class="om-slip" aria-hidden="true"><div class="om-paper">${['kyo', 'kyou', 'kou'].map(k => `<div class="om-face ${k}">${img(art(k), '')}<b>${[...O.SLIPS[k].word].map(ch => `<i>${ch}</i>`).join('')}</b></div>`).join('')}</div></div>
    <div class="om-power" aria-hidden="true">${CAST.map(c => `<i style="--c:${c.color}"></i>`).join('')}</div>
    <div class="om-call" aria-hidden="true"></div>
    <div class="om-head" aria-hidden="true"><b></b><small>今年の運勢は</small><em>${[...'最高！！'].map((ch, i) => `<i style="--i:${i}">${ch}</i>`).join('')}</em></div>
    <div class="bd-flash"></div><i class="om-white"></i><div class="om-shouts" aria-hidden="true"></div><canvas class="bd-front"></canvas>`;
}

/* deps:
 *   day() きょう / dev() 開発者モード / name() 名前（空なら ''）/ saveName(名前) / figures() がちゃんの絵 [晴れ着, 魔法の衣装] / show(id) / on() いまの画面の id
 *   piano / volume() / reduced() / ready() 窓を出してよい時か / closed() 窓をとじたあと */
export function createOmikuji(deps) {
  const $ = s => document.querySelector(s);
  const pop = $('#omInvite'), scene = $('#omScene'), cap = $('#omCap');
  let later = false, run = 0, fx = null, muted = false, waiters = [], cheer = null, said = {}, inv = 0, tempName = '', timers = [], count = 0, keep = null;
  const today = () => O.isOmikujiDay(deps.day());
  const seen = () => read(K_OMIKUJI).seen === O.omikujiYear(deps.day());
  const nameNow = () => tempName || deps.name() || 'きみ';
  const t = s => O.fill(s, nameNow());

  /* ---------- ごあいさつの窓 ---------- */
  const turn = () => !pop.hidden || deps.on() === 'omStage' || (today() && !later && !seen());   // この番のあいだ、手紙やトロフィーのお知らせは待つ
  function check() {
    if (!pop.hidden || deps.on() === 'omStage') return true;
    if (!turn()) return false;
    if (deps.on() !== 'home' || !deps.ready()) return true;
    invite(); return true;
  }
  function invite() {
    const name = deps.name(), yomi = !!name && needsYomi(name);
    $('#omInviteBody').innerHTML = `<p class="bd-iv-top">がちゃんから、新年のごあいさつ</p>
      <button class="om-iv-tube" data-om="open" aria-label="おみくじをひきに行く">${img(art('tube'), '')}</button>
      <h2 id="omInviteTitle">あけまして<br>おめでとう！</h2>
      <p class="bd-iv-text">${name ? '<span></span>、<br>' : ''}今年の運だめしに、<br>おみくじをひきに行こう！</p>
      ${name ? '' : '<label class="bd-iv-ask">なんて呼べばいいかな？<input type="text" class="text-input" id="omName" maxlength="20" autocomplete="nickname" placeholder="よばれたい名前"></label>'}
      ${yomi ? '<details class="bd-iv-yomi"><summary>名前の読みかた</summary><input type="text" class="text-input" id="omYomi" maxlength="30" autocomplete="off" aria-label="名前の読みかた（ひらがな）" placeholder="ひらがなで"></details>' : ''}
      <button class="btn-primary" data-om="open">おみくじをひきに行く</button><button class="linkish" data-om="later">あとで</button><p class="hint">音が出ます。舞台の上の 🔊 で消せます。</p>`;
    if (name) $('#omInviteBody .bd-iv-text span').textContent = name;   // 名前は文字として入れる
    if (yomi) $('#omYomi').value = yomiOf();
    pop.hidden = false; inv = performance.now();
    for (const n of ARTS) new Image().src = art(n);
  }
  function open() {
    if (performance.now() - inv < 500) return;   // 出たしゅんかんに、下をおそうとしていた指が当たっても、すすまない
    const n = $('#omName'), y = $('#omYomi');
    if (n && n.value.trim()) { const v = deps.saveName(n.value); if (v) tempName = v; }
    if (y) saveMemo({ yomi: y.value.trim() });
    pop.hidden = true; start();
  }

  /* ---------- 舞台の道具 ---------- */
  /* ms 待つ。tap なら、画面をおすと次へ。とちゅうで舞台をやめたら、ずっと終わらない（そこで台本が止まる） */
  const wait = (ms, tap = false) => new Promise(res => { const my = run, w = { tap, done: () => { clearTimeout(id); waiters = waiters.filter(x => x !== w); if (my === run) res(); } }; const id = setTimeout(w.done, ms); waiters.push(w); });
  const at = (ms, fn) => { const my = run; timers.push(setTimeout(() => { if (my === run) fn(); }, ms)); };
  const q = s => scene.querySelector(s), actor = id => q(`.bd-act[data-id="${id}"]`);
  const set = (k, v = true) => scene.classList.toggle(k, v);
  const mood = m => { for (const k of ['dawn', 'kyo', 'kyou', 'kou']) set('m-' + k, k === m); };
  const quiet = () => muted || document.hidden;
  const tone = (m, dur = 1.1, vel = .8) => { if (!quiet()) Promise.resolve(deps.piano.play(m, { dur, vel, stopOthers: false })).catch(() => {}); };
  const chord = (ms, dur = 1.6, vel = .7, gap = 0) => ms.forEach((m, i) => at(i * gap, () => tone(m, dur, vel)));
  const sfx = (fn, ...a) => { const p = deps.piano; if (quiet() || !p.ctx || !p.master) return null; try { return fn(p.ctx, p.master, ...a); } catch { return null; } };
  const face = f => scene.querySelectorAll('.bd-fig .gf').forEach(g => { g.className = g.className.replace(/\bf-\w+/, 'f-' + f); });
  const again = (el, c) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  const hop = id => again(actor(id), 'hop');
  const box = el => { const r = el.getBoundingClientRect(), s = scene.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top, w: r.width, h: r.height }; };
  const spark = (el, color, n, k = .4) => { if (!el || !fx) return; const r = box(el); fx.sparkle(r.x, r.y + r.h * k, color, n); };
  const flash = c => { const f = q('.bd-flash'); if (f) { f.style.setProperty('--c', c); again(f, 'on'); } };
  function say(who, text, btns = '', head = '') {
    const c = byId[who];
    const held = btns && cap.querySelector('.bd-btns');   // ボタンがもう出ていれば、作り直さない（つづけておす時に、おした分が消えないように）
    const line = `<p class="bd-say${text.includes('\n') ? ' list' : ''}">${c ? `<b style="--c:${c.color}">${c.name}</b>` : who ? `<b style="--c:#fff3c8">${who}</b>` : ''}<span></span></p>`;
    if (held) cap.querySelector('.bd-say').outerHTML = line; else cap.innerHTML = line + (btns ? `<div class="bd-btns">${btns}</div>` : '');
    const s = cap.querySelector('.bd-say > span'), n = nameNow();
    text.split(n).forEach((p, i) => { if (i) { const b = document.createElement('i'); b.className = 'om-nm'; b.textContent = n; s.append(b); } s.append(p); });   // 名前のとちゅうで、行をかえない
    if (head) { const h = document.createElement('i'); h.className = 'om-note'; h.style.setProperty('--c', c.color); h.textContent = head; s.prepend(h); }
  }
  /* ふきだしのさけび。その子の頭の上に出て、消える */
  function shout(id, text, ms = 1500) {
    const layer = q('.om-shouts'), el = actor(id); if (!layer || !el) return;
    const c = byId[id], s = document.createElement('span'); s.className = 'om-shout'; s.textContent = text; s.style.setProperty('--c', c.color);
    const W = scene.clientWidth || 1, r = box(el); layer.append(s);
    const half = s.offsetWidth / 2 + 4; s.style.left = `${Math.max(half, Math.min(W - half, r.x))}px`; s.style.top = `${r.y + r.h * .02}px`;
    setTimeout(() => s.remove(), ms);
  }
  /* つえの先から紙へ、魔法が飛ぶ */
  function bolt(id, then) {
    const c = byId[id], el = actor(id), paper = q('.om-slip'), a = box(el), b = box(paper), x0 = a.x + a.w * (id === 'gachan' ? .3 : -.34), y0 = a.y + a.h * (id === 'gachan' ? .3 : .28), x1 = b.x, y1 = b.y + b.h * .5;
    hop(id); tone(c.midi, 1.4, .95); sfx(X.zip, 1 + CAST.indexOf(c) * .07); fx.sparkle(x0, y0, c.color, 12);
    if (!deps.reduced()) { const d = document.createElement('i'); d.className = 'om-bolt'; d.style.cssText = `--c:${c.color};left:${x0}px;top:${y0}px;width:${Math.hypot(x1 - x0, y1 - y0)}px;--a:${Math.atan2(y1 - y0, x1 - x0)}rad`; scene.append(d); setTimeout(() => d.remove(), 760); }
    at(300, () => { fx.sparkle(x1, y1, c.color, 34, 240); flash(c.color); again(paper, 'hit'); sfx(X.taiko, .4); if (then) then(); });
  }
  const power = n => scene.querySelectorAll('.om-power i').forEach((e, i) => e.classList.toggle('on', i < n));
  const slip = k => { const p = q('.om-slip'); p.classList.remove('kyo', 'kyou', 'kou'); if (k) p.classList.add(k); };
  const gather = () => scene.querySelectorAll('.bd-act').forEach(e => e.classList.add('in'));
  const readSlip = k => `${O.SLIPS[k].lines.map(([h, s]) => `${h}…「${s}」`).join('\n')}`;

  /* 声（端末の読み上げ）。使えない端末や、音を消している時は、画面の文字だけ */
  const synth = () => (typeof window !== 'undefined' && window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null);
  function voice(text, { max = 4500, pitch = 1.25, rate = 1, add = false } = {}) {
    const s = synth(); if (!s || quiet()) return Promise.resolve();
    return new Promise(res => {
      let end = false; const fin = () => { if (!end) { end = true; clearTimeout(id); res(); } }, id = setTimeout(fin, max);
      try {
        const u = new window.SpeechSynthesisUtterance(text), v = s.getVoices().filter(x => /^ja/i.test(x.lang));
        u.lang = 'ja-JP'; if (v.length) u.voice = v.find(x => x.default) || v[0];
        u.pitch = pitch; u.rate = rate; u.volume = Math.min(1, deps.volume() * 1.25); u.onend = fin; u.onerror = fin;
        if (!add) s.cancel(); s.speak(u); keep = [u, ...(add && keep ? keep : [])].slice(0, 6);   // 参照を残さないと、とちゅうで消えるブラウザがある
      } catch { fin(); }
    });
  }
  const called = () => { const n = nameNow(); return (deps.name() === n && needsYomi(n) && yomiOf()) || n; };
  const wakeVoice = () => { const s = synth(); if (!s) return; try { const u = new window.SpeechSynthesisUtterance(' '); u.volume = 0; s.speak(u); } catch { /* 声なしで進む */ } };   // おした時に1回使っておくと、あとで声が出せる（iPhone）
  const endCheer = () => { if (cheer) { try { cheer.stop(); } catch { /* もう止まっている */ } cheer = null; } };
  function hush() { waiters = []; timers.forEach(clearTimeout); timers = []; endCheer(); if (deps.piano.stopAll) deps.piano.stopAll(.2); const s = synth(); if (s) try { s.cancel(); } catch { /* なし */ } }
  /* 舞台からはなれる時（ホームへ・端末の「戻る」） */
  function stop() { later = true; run++; hush(); if (fx) { fx.clear(); fx = null; } scene.innerHTML = ''; cap.innerHTML = ''; renderHome(); }

  /* ---------- 台本 ---------- */
  function fit() {   // 紙の大きさ：舞台のたてに合わせる
    const r = scene.getBoundingClientRect(); if (r.width) scene.style.setProperty('--pw', O.slipWidth(r.height / r.width)); if (fx) fx.size();
  }
  function setup() {
    run++; hush(); if (fx) fx.clear();
    scene.className = 'bd-scene m-dawn'; scene.innerHTML = sceneHtml(deps.figures());
    const n = nameNow(), h = q('.om-head b'); h.textContent = `${n}の`; h.style.setProperty('--fs', Math.min(14, nameSize(n + 'の')));
    q('.om-call').style.setProperty('--fs', Math.min(9.6, nameSize(n + 'のために、')));
    $('#omSkip').hidden = false; cap.innerHTML = ''; said = {}; count = 0;
  }
  function start() {
    deps.piano.unlock(); wakeVoice();
    setup(); deps.show('omStage');
    fx = createFx(q('.bd-sky'), q('.bd-front'), { reduced: deps.reduced, onBurst: c => { flash(c); sfx(boom, .28); } });
    fit();
    if (deps.piano.preload) Promise.resolve(deps.piano.preload([36, 42, 45, 48, 51, 55, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 79, 81, 84])).catch(() => {});
    play();
  }
  async function play() {
    actor('gachan').classList.add('in'); face('smile');
    chord([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], 1.8, .5, 95);
    say('gachan', t('{name}、あけましておめでとう！')); await wait(2600, true);
    say('gachan', '今年さいしょの運だめしだ。この筒を、よーくふってくれ！'); set('tube'); await wait(1500, true);
    askShake();
  }
  /* ---- 筒をふる ---- */
  const SHAKE_SAY = ['お願いしながら、ガラガラガラ……', 'いいぞ！ もっともっと！', 'あっ、出てきそう……！'];
  function askShake() {
    set('ask'); q('.om-tube').disabled = false;
    say('gachan', SHAKE_SAY[Math.min(count, SHAKE_SAY.length - 1)], `<button class="btn-primary bd-blow" data-om="shake">おみくじを、ふる！</button>`);
  }
  function shake() {
    if (!scene.classList.contains('ask')) return;
    again(q('.om-tube'), 'shake'); sfx(X.rattle); tone([60, 64, 67][count] || 72, .4, .4); count++;
    if (count < O.SHAKES) { const s = cap.querySelector('.bd-say > span'); if (s) s.textContent = SHAKE_SAY[count]; return; }
    set('ask', false); q('.om-tube').disabled = true; draw();
  }
  async function draw() {
    say('', ''); await wait(520); set('pop'); tone(84, .5, .7); face('surprise'); spark(q('.om-tube'), '#ffe27a', 24, .1);
    say('gachan', '出たーっ！ どれどれ……'); await wait(1500, true);
    set('tube', false); set('hushed'); sfx(drumroll, 1.9); say('gachan', t('{name}の、今年の運勢は……')); await wait(2000);
    await doom();
    await callAll();
    await spell();
    askPush();
  }
  /* ---- 最凶 ---- */
  async function doom() {
    slip('kyo'); set('slip'); set('hushed', false); mood('kyo'); set('quake'); flash('#d9c8ff'); sfx(X.thunder); chord([36, 42, 45, 51], 2.6, .85); face('surprise');
    say('', '……最凶。'); await wait(1700); set('quake', false);
    say('gachan', 'さ、さいきょう！？ 強いほうじゃなくて、凶のほうの「最凶」ーっ！？'); hop('gachan'); await wait(3300, true);
    face('sad'); say('おみくじ', readSlip('kyo')); tone(48, 1, .5); at(260, () => tone(45, 1.4, .5)); await wait(5200, true);
    say('gachan', t('こんなの、{name}の一年じゃない。')); await wait(2300, true);
  }
  /* ---- がちゃんのよびかけ、6匹がかけつける ---- */
  async function callAll() {
    face('normal'); set('henshin'); sfx(X.rise, .9); spark(actor('gachan'), '#9fd0ff', 40, .4); hop('gachan');
    say('gachan', 'まかせとけ。オレたちが、ぜったいに変えてみせる！'); await wait(2400, true);
    say('gachan', 'おーい、みんなーっ！！'); hop('gachan'); await wait(1300, true);
    const call = q('.om-call'); call.textContent = t('{name}のために、\nみんな、いくぞーっ！！'); set('call'); face('happy'); hop('gachan'); sfx(X.taiko, .6); chord([55, 62, 67, 71], 1.6, .8);
    say('gachan', t('{name}のために、みんな、いくぞーっ！！'));
    await Promise.all([voice(`${called()}のために、みんな、いくぞー！`, { rate: 1.1 }), wait(2400)]);
    call.textContent = 'おーーっ！！';
    for (const [i, c] of SIX.entries()) at(i * 130, () => { actor(c.id).classList.add('in'); tone(c.midi, .8, .8); sfx(X.taiko, .3); at(260, () => spark(actor(c.id), c.color, 20)); });
    say('6匹', 'おーーっ！！'); await wait(1900, true); set('call', false);
    for (const c of SIX) { say(c.id, t(O.ARRIVE[c.id])); hop(c.id); tone(c.midi, .7, .6); spark(actor(c.id), c.color, 10); await wait(2300, true); }
  }
  /* ---- 1つめの魔法：ドからシまで、ひとりずつ。最凶 → 最強 ---- */
  async function spell() {
    face('smile'); say('gachan', 'ドレミファソラシの魔法で、あの「凶」をふきとばすぞ。せーのっ！'); power(0); set('power'); await wait(2500, true);
    for (const [i, c] of CAST.entries()) { const [h, s] = O.SPELL[c.id]; if (c.id === 'gachan') face('happy'); say(c.id, s, '', h); bolt(c.id, () => power(i + 1)); await wait(c.id === 'gachan' ? 1500 : 1700); }
    say('7人', 'かわれーーっ！！'); CAST.forEach(c => hop(c.id)); sfx(X.rise, 1); set('spin'); await wait(1050);
    slip('kyou'); set('spin', false); set('power', false); mood('kyou'); flash('#ffd34f'); set('quake'); sfx(X.taiko, .8); chord([48, 55, 60, 64, 67, 72], 2.4, .85); power(0); fx.confetti(50, { up: true }); spark(q('.om-slip'), '#ffb14e', 50, .5);
    say('', '最強！！'); await wait(1500); set('quake', false);
    face('happy'); CAST.forEach((c, i) => at(i * 70, () => hop(c.id)));
    say('gachan', 'よっしゃーっ！「最凶」が「最強」になったぞーっ！'); await wait(2700, true);
    say('murakitsune', '読みかたは同じ。だけど、意味はまるで逆だね。'); hop('murakitsune'); await wait(2500, true);
    say('おみくじ', readSlip('kyou')); await wait(4600, true);
    face('smile'); say('raion', 'うおーっ、強そうだ！'); hop('raion'); await wait(1500, true);
    say('gachan', t('……いや、まだだ。{name}の一年は、もっと上にいける！')); await wait(2700, true);
    for (const [id, s] of [['ooinu', 'いけるいける！'], ['koara', 'まだまだ、のぼれるよ！'], ['momoneko', 'てっぺん、いっちゃおう。']]) { say(id, s); hop(id); tone(byId[id].midi, .6, .6); await wait(1250, true); }
  }
  /* ---- 2つめの魔法：プレーヤーもいっしょに。最強 → 最高 ---- */
  function askPush() {
    count = 0; power(0); set('power'); set('push'); face('smile');
    $('#omSkip').hidden = true;
    say('gachan', t('さいごの魔法は、{name}の力もかしてくれ！'), '<button class="btn-primary bd-blow om-push" data-om="push">★ 魔法をおくる！</button>');
  }
  function push() {
    if (!scene.classList.contains('push') || count >= O.PUSHES) return;
    const [id, s] = O.PUSH[count], c = byId[id]; count++;
    bolt(id); power(count); say(id, t(s), count < O.PUSHES ? ' ' : '');
    scene.style.setProperty('--k', count / O.PUSHES);
    if (count < O.PUSHES) cap.querySelector('.om-push').textContent = '★ もっとおくる！';
    else { face('happy'); set('push', false); at(1500, best); }
  }
  async function best() {
    say('みんな', '最高に、なーーれーーっ！！'); CAST.forEach(c => hop(c.id)); sfx(X.rise, 1.6); sfx(drumroll, 1.5); set('spin');
    CAST.forEach((c, i) => at(i * 110, () => bolt(c.id))); await wait(1300); set('white'); await wait(520);
    slip('kou'); set('spin', false); set('power', false); mood('kou'); set('white', false);
    chord([48, 55, 60, 64, 67, 72, 76, 84], 3, .85); sfx(X.taiko, .8); fx.confetti(120, { up: true }); spark(q('.om-slip'), '#ffe27a', 60, .5);
    say('', '最高！！'); face('surprise'); await wait(1900);
    face('happy'); CAST.forEach(c => hop(c.id)); say('7人', 'さ……さ……'); await wait(1100);
    await grand();
  }
  /* ---- ワーワー ---- */
  async function grand() {
    set('grand'); face('happy'); say('7人', t('{name}の今年の運勢は、最高ーーっ！！')); 
    cheer = sfx(applause, 7); fx.confetti(130, { up: true }); at(800, () => fx.confetti(90));
    chord([60, 64, 67, 72, 76, 79, 84], 2.6, .7); [72, 74, 76, 79, 81, 84].forEach((m, i) => at(500 + i * 90, () => tone(m, .9, .5)));
    fireworks(12); riot(9200);
    const shouted = voice(`${called()}の、今年の運勢は、さいこうー！`, { rate: 1.05 }); for (const p of [.7, 1.7, 1.1]) voice('さいこうー！', { pitch: p, rate: 1.2, add: true });
    await Promise.all([shouted, wait(4600)]);
    for (const [ms, strong] of O.BEAT337) at(ms, () => { sfx(X.clap, strong ? .5 : .36); sfx(X.taiko, strong ? .5 : .24); CAST.forEach((c, i) => { if (i % 2 === (ms / 210) % 2) hop(c.id); }); });
    say('7人', 'そーれ、パパパン、パパパン、パパパパパパパン！'); await wait(4300); endCheer();
    say('おみくじ', readSlip('kou')); set('read'); await wait(5400, true); set('read', false);
    face('smile'); say('gachan', t('凶が出たって、だいじょうぶ。何回でも、オレたちが最高に変えてやる。')); await wait(3900, true);
    face('happy'); hop('gachan'); say('gachan', t('{name}、今年もよろしくな！')); tone(71, 1.4, .8); at(180, () => tone(72, 2, .8)); await wait(2900, true);
    finale();
  }
  function riot(ms) { let i = 0; const my = run; const go = () => { if (my !== run || i * 300 > ms) return; const c = CAST[(i * 3) % 7], l = O.SHOUTS[c.id]; shout(c.id, t(l[Math.floor(i / 7) % l.length])); hop(c.id); if (i % 4 === 0) fx.sparkle(...(b => [b.x, b.y])(box(actor(c.id))), c.color, 12); i++; at(300, go); }; go(); }
  function fireworks(n) {
    if (deps.reduced()) { fx.clear(); [[.16, .12, 0], [.84, .12, 4]].forEach(([x, y, k]) => fx.launch(x, y, SEVEN[k], { r: .7 })); return; }
    for (let i = 0; i < n; i++) at(i * 620, () => fx.launch(.1 + ((i * 37) % 80) / 100, .06 + ((i * 23) % 18) / 100, SEVEN[(i * 3) % 7], { r: .8, shape: ['', 'heart', '', 'note', '', 'paw', 'star'][i % 7], two: SEVEN[(i * 3 + 2) % 7] }));
  }
  function finale() {
    if (today()) saveMemo({ seen: O.omikujiYear(deps.day()) });
    renderHome(); set('free');
    say('', 'みんなをタップすると、ひとこと聞けるよ。', '<button class="btn-ghost" data-om="again">もう一度見る</button><button class="btn-primary" data-om="home">ホームへ</button>');
    let k = 0; const more = () => { if (k++ > 30) return; if (!document.hidden) { fx.launch(.1 + Math.random() * .8, .06 + Math.random() * .16, CAST[k % 7].color, { shape: ['', 'heart', '', 'note', '', 'star', 'paw'][k % 7], r: .6 + Math.random() * .3 }); if (k % 3 === 0) { const c = CAST[(k * 2) % 7]; shout(c.id, t(O.SHOUTS[c.id][k % 4])); hop(c.id); } } at(2200 + Math.random() * 900, more); };
    if (!deps.reduced()) at(1500, more);
  }
  function wish(id) {
    const l = O.WISHES[id], i = said[id] = ((said[id] ?? -1) + 1) % l.length, c = byId[id], b = cap.querySelector('.bd-btns');
    hop(id); tone(c.midi, 1); spark(actor(id), c.color, 16); say(id, t(l[i]), b ? b.innerHTML : '');
  }
  /* とばす：いっしょに魔法をかける場面まで進む（いちばんのところは、とばさない） */
  function skip() {
    if (!q('.bd-front')) return;
    run++; hush(); scene.className = 'bd-scene m-kyou slip henshin'; cap.innerHTML = ''; q('.om-tube').disabled = true; gather(); slip('kyou'); power(0);
    askPush();
  }

  /* ---------- ホームの入口（1月7日まで、何度でも） ---------- */
  function renderHome() {
    const el = $('#omHome'); if (!el) return;
    el.hidden = !(deps.dev() || (today() && (later || seen()))); if (el.hidden) return;   // ごあいさつを見るまでは出さない
    el.innerHTML = `${img(art('tube'), '')}<span><b></b><small></small></span><i aria-hidden="true">›</i>`;
    const n = deps.name();
    el.querySelector('b').textContent = !today() ? 'お正月のおみくじの見本' : seen() ? `${n ? n + 'の' : ''}今年の運勢：最高！！` : 'お正月のおみくじを、ひきに行こう';
    el.querySelector('small').textContent = !today() ? `開発者モードだけに出ています（本番は1月1日〜${O.LAST_DAY}日）` : seen() ? `みんなの魔法を、もう一度見られるよ（1月${O.LAST_DAY}日まで）` : `がちゃんが、神社で待ってるよ（1月${O.LAST_DAY}日まで）`;
  }

  document.addEventListener('click', ev => {
    const hit = s => ev.target.closest && ev.target.closest(s), b = hit('[data-om]'), a = b && b.dataset.om;
    if (a === 'invite') invite();
    else if (a === 'open') open();
    else if (a === 'later') { later = true; pop.hidden = true; renderHome(); deps.closed(); }
    else if (a === 'shake') shake();
    else if (a === 'push') push();
    else if (a === 'again') start();
    else if (a === 'home') deps.show('home');
    else if (a === 'skip') skip();
    else if (a === 'mute') { muted = !muted; if (muted) { if (deps.piano.stopAll) deps.piano.stopAll(.1); endCheer(); const s = synth(); if (s) s.cancel(); } b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-label', muted ? '音を出す' : '音を消す'); }
    else if (a === 'act' && scene.classList.contains('free')) wish(b.dataset.id);
    else if (hit('#omStage') && scene.classList.contains('push')) push();   // 舞台のどこをおしても、魔法がとぶ
    else if (hit('#omStage')) { const w = waiters.find(x => x.tap); if (w) w.done(); }
  });
  if (typeof window !== 'undefined') window.addEventListener('resize', () => { if (fx) fit(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && deps.on() === 'omStage') { if (deps.piano.stopAll) deps.piano.stopAll(.1); endCheer(); } });
  return { turn, check, renderHome, stop, invite };
}
