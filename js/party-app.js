/* お祝いの日の舞台を動かす：招待状の窓 → 舞台（開幕・7人の登場・名前を呼ぶ・ケーキと演奏・ろうそく・花火）→ ホームの入口
 * きまりと台本は party.js、花火と音は party-fx.js */
import * as P from './party.js?v=202701010011';
import { createFx, drumroll, boom, breath, SEVEN } from './party-fx.js?v=202701010011';
import { PARTY_V } from './party-data.js?v=202701010011';
import { REC_V } from './recital-data.js?v=202701010011';
import { applause } from './recital-app.js?v=202701010011';
import { pic } from './guests-ui.js?v=202701010011';

const K_PARTY = 'pnt_party_v1';   // { seen: 見終わった年, yomi: 声で呼ぶ時の読みかた }（この端末だけ。同期しない）
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const art = n => `img/party/${n}.webp?v=${PARTY_V}`, rec = n => `img/recital/${n}.webp?v=${REC_V}`;
const img = (src, cls) => `<img src="${src}" class="${cls}" alt="" draggable="false" decoding="async">`;
const loadMemo = () => { try { return JSON.parse(localStorage.getItem(K_PARTY)) || {}; } catch { return {}; } };
const saveMemo = m => { try { localStorage.setItem(K_PARTY, JSON.stringify(m)); } catch { /* 保存できない環境 */ } };

/* 空の五線：7人の音がひとつずつ灯り、さいごに高いドが光る。viewBox 1000×300、線の間 26 */
export function staffHtml(name = '') {
  const y = i => 212 - i * 13, x = i => 150 + i * 112;   // i=0 がド（下の加線）。ミ＝いちばん下の線（i=2）
  const lines = [2, 4, 6, 8, 10].map(i => `<path d="M40 ${y(i)}H970"/>`).join('');
  const notes = P.NOTE_NAMES.map((n, i) => {
    const c = i < 7 ? P.CAST[i].color : P.STAR.color, up = i < 6;
    return `<g class="bn n${i}" style="--c:${c}"><circle class="halo" cx="${x(i)}" cy="${y(i)}" r="46"/>${i === 0 ? `<path class="led" d="M${x(0) - 32} ${y(0)}h64"/>` : ''}<path class="stem" d="M${x(i) + (up ? 16 : -16)} ${y(i)}v${up ? -82 : 82}"/><ellipse class="head" cx="${x(i)}" cy="${y(i)}" rx="19" ry="14" transform="rotate(-18 ${x(i)} ${y(i)})"/><text x="${x(i)}" y="286">${n}</text></g>`;
  }).join('');
  return `<svg class="bd-staff" viewBox="0 0 1000 300" aria-hidden="true"><g class="lines">${lines}</g>${notes}</svg>`;
}
export function sceneHtml(figure) {
  const act = c => {
    const [x, b, w] = c.at, g = c.id === 'gachan';
    return `<button class="bd-act${c.back ? ' back' : ''}${g ? ' main' : ''}" data-bd="act" data-id="${c.id}" aria-label="${c.name}" style="--x:${x};--b:${b};--w:${w};--c:${c.color}"><span class="bd-hop">${g ? `<span class="bd-fig">${figure}${img(art('hat'), 'bd-hat')}</span>` : pic(c.id)}<i class="bd-pen"></i></span></button>`;
  };
  const beam = (c, i) => `<i class="bd-beam" data-id="${c.id}" style="--x:${c.at[0]};--b:${c.at[1]};--w:${c.at[2]};--c:${c.color};--i:${i}"></i>`;
  const flames = P.CAST.map((_, i) => `<i class="bd-flame" style="--i:${i}"></i>`).join('');
  const crowd = Array.from({ length: 13 }, (_, i) => `<i class="bd-pen" style="left:${3 + i * 7.6}%;--c:${SEVEN[(i * 3) % 7]};--i:${i % 5}"></i>`).join('');
  return `<canvas class="bd-sky"></canvas><div class="bd-stars"></div>
    ${img(art('flags'), 'bd-flags')}${staffHtml()}
    <div class="bd-name" aria-hidden="true"><small></small><b></b><em></em></div>
    ${img(art('stage'), 'bd-floor')}
    ${img(art('balloons'), 'bd-bal')}${img(art('balloons'), 'bd-bal r')}
    ${P.CAST.filter(c => c.back).map(act).join('')}${P.CAST.filter(c => !c.back).map(act).join('')}
    <div class="bd-cake">${img(art('cake'), '')}${flames}<span class="bd-plate"></span></div>
    <div class="bd-dark"></div>${P.CAST.map(beam).join('')}<div class="bd-flash"></div>
    <div class="bd-crowd">${img(rec('seats-l'), '')}${crowd}</div>
    ${img(rec('curtain-l'), 'bd-cur')}${img(rec('curtain-l'), 'bd-cur r')}
    <canvas class="bd-front"></canvas>`;
}

/* deps:
 *   day() きょう / dev() 開発者モード / name() 名前（空なら ''）/ saveName(名前) / figure() 舞台の衣装のがちゃん / show(id) / on() いまの画面の id
 *   piano / volume() / reduced() / ready() 招待状を出してよい時か（ボーナスや同期のあと）/ closed() 窓をとじたあと */
export function createParty(deps) {
  const $ = s => document.querySelector(s);
  const pop = $('#bdInvite'), scene = $('#bdScene'), cap = $('#bdCap'), stageEl = $('#bdStage');
  let later = false, run = 0, fx = null, muted = false, waiters = [], clap = null, sayNo = {}, inv = null, tempName = '', timers = [];
  const today = () => P.isPartyDay(deps.day());
  const seen = () => loadMemo().seen === P.partyYear(deps.day());
  const nameNow = () => tempName || deps.name() || 'きみ';

  /* ---------- 招待状 ---------- */
  /* 招待状の番か（出ている・これから出る）。番のあいだ、手紙やトロフィーのお知らせは待つ */
  const turn = () => !pop.hidden || deps.on() === 'bdStage' || (today() && !later && !seen());
  function check() {
    if (!pop.hidden || deps.on() === 'bdStage') return true;
    if (!turn()) return false;
    if (deps.on() !== 'home' || !deps.ready()) return true;
    invite(); return true;
  }
  function invite() {
    const name = deps.name(), ask = !name, yomi = !!name && P.needsYomi(name);
    $('#bdInviteBody').innerHTML = `<p class="bd-iv-top">がちゃんから、招待状がとどいたよ</p>
      <button class="bd-iv-env" data-bd="open" aria-label="招待状をひらく">${img(art('invite'), '')}</button>
      <h2 id="bdInviteTitle">${name ? `<span></span>へ` : 'きょうの主役へ'}</h2>
      <p class="bd-iv-text">きょうだけの、とくべつな舞台へ。<br>いちばんいい席で、見ていてね。</p>
      ${ask ? '<label class="bd-iv-ask">招待状に、名前を書いてね<input type="text" class="text-input" id="bdName" maxlength="20" autocomplete="nickname" placeholder="よばれたい名前"></label>' : ''}
      ${yomi ? '<details class="bd-iv-yomi"><summary>名前の読みかた</summary><input type="text" class="text-input" id="bdYomi" maxlength="30" autocomplete="off" aria-label="名前の読みかた（ひらがな）" placeholder="ひらがなで"></details>' : ''}
      <button class="btn-primary" data-bd="open">幕をあける</button><button class="linkish" data-bd="later">あとで見る</button><p class="hint">音が出ます。舞台の上の 🔊 で消せます。</p>`;
    if (name) $('#bdInviteTitle span').textContent = name;   // 名前は文字として入れる
    if (yomi) $('#bdYomi').value = loadMemo().yomi || '';
    pop.hidden = false; inv = performance.now();
    for (const n of ['stage', 'cake', 'flags', 'balloons', 'hat']) new Image().src = art(n);
  }
  function open() {
    if (performance.now() - inv < 500) return;   // 出たしゅんかんに、下をおそうとしていた指が当たっても、すすまない
    const n = $('#bdName'), y = $('#bdYomi');
    if (n && n.value.trim()) { const v = deps.saveName(n.value); if (v) tempName = v; }
    if (y) saveMemo({ ...loadMemo(), yomi: y.value.trim() });
    pop.hidden = true; start();
  }

  /* ---------- 舞台の道具 ---------- */
  const alive = my => my === run;
  /* ms 待つ。tap なら、画面をおすと次へ。とちゅうで舞台をやめたら、ずっと終わらない（そこで台本が止まる） */
  const wait = (ms, tap = false) => new Promise(res => { const my = run, w = { tap, done: () => { clearTimeout(t); waiters = waiters.filter(x => x !== w); if (alive(my)) res(); } }; const t = setTimeout(w.done, ms); waiters.push(w); });
  const at = (ms, fn) => { const my = run; timers.push(setTimeout(() => { if (alive(my)) fn(); }, ms)); };
  const q = s => scene.querySelector(s), actor = id => q(`.bd-act[data-id="${id}"]`);
  const set = (k, v = true) => scene.classList.toggle(k, v);
  const quiet = () => muted || document.hidden;
  const tone = (m, dur = 1.1, vel = .8) => { if (!quiet()) Promise.resolve(deps.piano.play(m, { dur, vel, stopOthers: false })).catch(() => {}); };
  const chord = (ms, dur = 1.6, vel = .7, gap = 0) => ms.forEach((m, i) => (gap ? at(i * gap, () => tone(m, dur, vel)) : tone(m, dur, vel)));
  const sfx = (fn, ...a) => { const p = deps.piano; if (quiet() || !p.ctx || !p.master) return null; try { return fn(p.ctx, p.master, ...a); } catch { return null; } };
  const face = f => { const g = q('.bd-fig .gf'); if (g) g.className = g.className.replace(/\bf-\w+/, 'f-' + f); };
  const again = (el, c) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  const hop = id => again(actor(id), 'hop');
  const box = el => { const r = el.getBoundingClientRect(), s = scene.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top, w: r.width, h: r.height }; };
  const spark = (el, color, n, k = .4) => { if (!el || !fx) return; const r = box(el); fx.sparkle(r.x, r.y + r.h * k, color, n); };
  const light = id => { for (const b of scene.querySelectorAll('.bd-beam')) b.classList.toggle('on', id === 'all' || b.dataset.id === id); set('many', id === 'all'); };
  function say(who, text, btns = '') {
    const c = P.byId[who];
    cap.innerHTML = `<p class="bd-say">${c ? `<b style="--c:${c.color}">${c.name}</b>` : who ? `<b style="--c:#fff3c8">${who}</b>` : ''}<span></span></p>${btns ? `<div class="bd-btns">${btns}</div>` : ''}`;
    cap.querySelector('.bd-say > span').textContent = text;
  }
  const note = i => { const g = q(`.bn.n${i}`); if (g) { g.classList.add('on'); spark(g.querySelector('.head'), i < 7 ? P.CAST[i].color : P.STAR.color, 14, .5); } };

  /* 声で名前を呼ぶ（端末の読み上げ）。使えない端末や、音を消している時は、画面の文字だけ */
  const synth = () => (typeof window !== 'undefined' && window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null);
  function voice(text, { max = 4200 } = {}) {
    const s = synth(); if (!s || quiet()) return Promise.resolve();
    return new Promise(res => {
      let end = false; const fin = () => { if (!end) { end = true; clearTimeout(t); res(); } }, t = setTimeout(fin, max);
      try {
        const u = new window.SpeechSynthesisUtterance(text), v = s.getVoices().filter(x => /^ja/i.test(x.lang));
        u.lang = 'ja-JP'; if (v.length) u.voice = v.find(x => x.default) || v[0];
        u.pitch = 1.25; u.rate = .95; u.volume = Math.min(1, deps.volume() * 1.25); u.onend = fin; u.onerror = fin;
        s.cancel(); s.speak(u); keep = u;   // 参照を残さないと、とちゅうで消えるブラウザがある
      } catch { fin(); }
    });
  }
  let keep = null;
  const wakeVoice = () => { const s = synth(); if (!s) return; try { const u = new window.SpeechSynthesisUtterance(' '); u.volume = 0; s.speak(u); } catch { /* 声なしで進む */ } };   // おした時に1回使っておくと、あとで声が出せる（iPhone）
  function hush() { waiters = []; timers.forEach(clearTimeout); timers = []; if (clap) { try { clap.stop(); } catch { /* もう止まっている */ } clap = null; } if (deps.piano.stopAll) deps.piano.stopAll(.2); const s = synth(); if (s) try { s.cancel(); } catch { /* なし */ } }
  /* 舞台からはなれる時（ホームへ・端末の「戻る」） */
  function stop() { later = true; run++; hush(); if (fx) { fx.clear(); fx = null; } scene.innerHTML = ''; cap.innerHTML = ''; renderHome(); }

  /* ---------- 台本 ---------- */
  function setup() {
    run++; hush(); if (fx) fx.clear();
    scene.className = 'bd-scene'; scene.innerHTML = sceneHtml(deps.figure());
    const n = nameNow(), nm = q('.bd-name');
    nm.style.setProperty('--fs', P.nameSize(n)); nm.querySelector('small').textContent = 'HAPPY BIRTHDAY'; nm.querySelector('em').textContent = 'お誕生日おめでとう！';
    nm.querySelector('b').append(...[...n].map((ch, i) => { const s = document.createElement('i'); s.textContent = ch === ' ' ? ' ' : ch; s.style.setProperty('--i', i); return s; }));
    const plate = q('.bd-plate'); plate.textContent = n; plate.style.setProperty('--fs', P.plateSize(n));
    $('#bdSkip').hidden = false; cap.innerHTML = ''; sayNo = {};
  }
  function start() {
    deps.piano.unlock(); wakeVoice();
    setup(); deps.show('bdStage');
    fx = createFx(q('.bd-sky'), q('.bd-front'), { reduced: deps.reduced, onBurst: c => { const f = q('.bd-flash'); if (f) { f.style.setProperty('--c', c); again(f, 'on'); } sfx(boom, .32); } });
    fx.size();
    const load = deps.piano.preload ? Promise.resolve(deps.piano.preload([43, 48, 53, 55, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 84])).catch(() => {}) : Promise.resolve();
    play(load);
  }
  async function play(load) {
    say('', 'しーっ……。');
    await wait(1500, true);
    say('？？？', 'みんな、位置についた？　せーのでいくぞ。');
    await Promise.all([wait(2300, true), Promise.race([load, wait(3500)])]);
    say('', '');
    sfx(drumroll, 1.9);
    await wait(1500);
    set('open'); chord([48, 55, 64, 72], 2); await wait(1900);
    await cast6();
    await gachan();
    await callName();
    await cakeTime();
    candles();
  }
  async function cast6() {
    for (let i = 0; i < 6; i++) {
      const c = P.CAST[i], el = actor(c.id);
      light(c.id); el.classList.add('in'); tone(c.midi, 1.4, .9);
      at(260, () => { spark(el, c.color, 22); note(i); });
      say(c.id, P.ENTER[c.id]);
      await wait(2500, true);
    }
  }
  async function gachan() {
    light(''); set('hushed'); say('', '……そして。'); await wait(1300, true);
    light('gachan'); face('smile'); actor('gachan').classList.add('in'); tone(71, 1.6, .95);
    at(420, () => { spark(actor('gachan'), '#9fd0ff', 40, .35); note(6); fx.confetti(40); });
    say('gachan', 'おまたせ！　がちゃん、参上だぞ！'); at(900, () => face('happy')); hopLater('gachan', 1000);
    await wait(2600, true);
    set('hushed', false); light('all'); face('smile');
    say('gachan', 'オレたち7人で、ドレミファソラシ。'); [60, 62, 64, 65, 67, 69, 71].forEach((m, i) => at(i * 190, () => { tone(m, .5, .75); hop(P.CAST[i].id); }));
    await wait(2700, true);
    face('surprise'); set('miss'); say('gachan', '……あれ？　さいごの「ド」が、ひとつ足りないぞ。');
    await wait(2700, true);
    face('smile'); say('gachan', 'そう。その音は、きょうの主役の音なんだ。'); await wait(2700, true);
  }
  const hopLater = (id, ms) => at(ms, () => hop(id));
  async function callName() {
    const n = nameNow(), memo = loadMemo();
    light(''); set('hushed'); say('', 'せーのっ……'); sfx(drumroll, 1.1); await wait(1200);
    set('hushed', false); set('miss', false); light('all'); note(7); tone(72, 2.2, 1); say('', '……ド！'); await wait(1000);
    chord([48, 60, 64, 67, 72], 2.2, .7); set('named'); face('happy'); say('gachan', `${n}、お誕生日おめでとう！`);
    P.CAST.forEach((c, i) => hopLater(c.id, 80 * i));
    const r = [...scene.querySelectorAll('.bd-name b i')]; r.forEach((el, i) => at(120 + i * Math.min(110, 700 / r.length), () => spark(el, P.STAR.color, 12, .5)));
    fx.confetti(60, { up: true });
    if (!deps.reduced()) [[.24, .2, 3], [.76, .16, 1], [.5, .1, 4]].forEach(([x, y, k], i) => at(500 + i * 380, () => fx.launch(x, y, SEVEN[k])));
    await wait(900);
    await Promise.all([voice(`${(deps.name() === n && P.needsYomi(n) && memo.yomi) || n}、お誕生日、おめでとう！`), wait(3000)]);
    await wait(500, true);
  }
  async function cakeTime() {
    face('smile'); set('cake'); say('gachan', 'みんなで、ケーキも用意したんだ！'); tone(67, .6); at(160, () => tone(72, .6)); at(320, () => tone(76, 1));
    await wait(1700, true);
    scene.querySelectorAll('.bd-flame').forEach((el, i) => at(i * 170, () => { el.classList.add('lit'); tone(72 + [0, 2, 4, 5, 7, 9, 11][i], .4, .45); spark(el, SEVEN[i], 5, .5); }));
    await wait(1600);
    set('dim'); say('gachan', 'お祝いの曲、7人で弾くぞ。きいてね。'); await wait(2300, true);
    say('', '♪　♪　♪'); set('song');
    for (const [t, m] of P.songTimes()) at(t, () => { tone(m, .7, .85); const c = P.playerOf(m); if (c) { hop(c.id); rise(c); } });
    for (const [b, ...ms] of P.BASS) at(b * P.BEAT, () => ms.forEach(m => tone(m, 1.1, .38)));
    const end = P.songLength(); at(end - 1500, () => { face('happy'); P.CAST.forEach(c => hop(c.id)); });
    await wait(end + 300);
    set('song', false);
  }
  /* 弾いた子の頭から、音符がのぼる */
  function rise(c) { if (deps.reduced()) return; const r = box(actor(c.id)), n = document.createElement('i'); n.className = 'bd-note'; n.textContent = '♪'; n.style.cssText = `left:${r.x}px;top:${r.y}px;--c:${c.color}`; scene.append(n); setTimeout(() => n.remove(), 1700); }
  function candles() {
    set('open'); set('cake'); set('named'); set('dim'); set('wish'); light(''); face('smile');
    scene.querySelectorAll('.bd-act').forEach(e => e.classList.add('in')); scene.querySelectorAll('.bn').forEach(e => e.classList.add('on')); scene.querySelectorAll('.bd-flame').forEach(e => e.classList.add('lit'));
    $('#bdSkip').hidden = true;
    say('gachan', 'お願いごとは、きまった？　せーので……', '<button class="btn-primary bd-blow" data-bd="blow">ろうそくを、ふーっ！</button>');
  }
  async function blow() {
    set('wish', false); say('', 'ふーっ……'); sfx(breath);
    const fl = [...scene.querySelectorAll('.bd-flame')];
    fl.forEach((el, i) => at(180 + i * 95, () => { el.classList.remove('lit'); const r = box(el); fx.smoke(r.x, r.y + r.h * .4); }));
    await wait(1150); set('hushed'); await wait(850);
    set('hushed', false); set('dim', false); set('grand'); light('all'); face('happy');
    say('7人', 'おめでとうーっ！！'); chord([48, 60, 64, 67, 72, 76, 84], 2.4, .75);
    clap = sfx(applause, 6);
    P.CAST.forEach(c => hop(c.id)); fx.confetti(130, { up: true }); at(700, () => fx.confetti(90));
    show7(); await wait(5600); barrage();
    [72, 74, 76, 77, 79, 81, 83, 84].forEach((m, i) => at(i * 90, () => tone(m, .8, .5)));
    say('gachan', `${nameNow()}、生まれてきてくれて、ありがとう。`); face('smile'); await wait(3400, true);
    say('gachan', 'これからも、オレがいちばん近くで、きみの音を聴いてるからな。'); face('happy'); hop('gachan'); await wait(3800, true);
    finale();
  }
  /* 7色の花火：1人1色ずつ上がって、さいごに、がちゃんの肉球 */
  function show7() {
    if (deps.reduced()) { fx.clear(); fx.launch(.2, .19, SEVEN[0], { r: .8 }); fx.launch(.8, .19, SEVEN[4], { r: .8, shape: 'heart' }); fx.launch(.5, .15, SEVEN[3], { r: .9, shape: 'paw' }); return; }   // 動きを減らす設定：重ならない3つの、動かない花火
    const xs = [.18, .78, .4, .62, .24, .8, .5], ys = [.2, .15, .1, .24, .12, .24, .16], sh = ['', '', 'note', '', 'star', '', 'heart'];
    P.CAST.forEach((c, i) => at(i * 430, () => fx.launch(xs[i], ys[i], c.color, { shape: sh[i], r: .95 })));
    at(3500, () => { fx.launch(.5, .17, '#5fb0ff', { shape: 'paw', r: 1.45 }); });
    at(4300, () => { fx.launch(.14, .13, SEVEN[4], { r: .8 }); fx.launch(.86, .12, SEVEN[1], { r: .8 }); });
  }
  /* がちゃんが話しているあいだも、うしろで上がりつづける */
  function barrage(n = 9) { if (deps.reduced()) return; for (let i = 0; i < n; i++) at(i * 780, () => fx.launch(.12 + ((i * 37) % 76) / 100, .07 + ((i * 23) % 17) / 100, SEVEN[(i * 3) % 7], { r: .75, shape: i % 4 === 3 ? 'heart' : '', two: SEVEN[(i * 3 + 2) % 7] })); }
  function finale() {
    if (today()) saveMemo({ ...loadMemo(), seen: P.partyYear(deps.day()) });
    renderHome(); set('free');
    say('', 'みんなをタップすると、ひとこと聞けるよ。', '<button class="btn-ghost" data-bd="again">もう一度見る</button><button class="btn-primary" data-bd="home">ホームへ</button>');
    let k = 0; const more = () => { if (k++ > 40 || document.hidden) { if (k <= 40) at(2600, more); return; } const c = P.CAST[k % 7]; fx.launch(.12 + Math.random() * .76, .08 + Math.random() * .18, c.color, { shape: ['', '', 'note', '', 'heart', '', 'star', 'paw'][k % 8], r: .7 + Math.random() * .4 }); if (k % 5 === 0) fx.confetti(24); at(1900 + Math.random() * 900, more); };
    if (!deps.reduced()) at(1500, more);
  }
  function wish(id) {
    if (!scene.classList.contains('free')) return;
    const l = P.WISHES[id], i = sayNo[id] = ((sayNo[id] ?? -1) + 1) % l.length, c = P.byId[id];
    hop(id); tone(c.midi, 1); spark(actor(id), c.color, 16); rise(c);
    const b = cap.querySelector('.bd-btns'); say(id, P.fill(l[i], nameNow()), b ? b.innerHTML : '');
  }
  /* とばす：ろうそくの場面まで進む（いちばんのところは、とばさない） */
  function skip() { run++; hush(); const n = q('.bd-front'); if (!n) return; scene.classList.remove('hushed', 'miss', 'song'); candles(); }

  /* ---------- ホームの入口（その日のあいだ、何度でも） ---------- */
  function renderHome() {
    const el = $('#bdHome'); if (!el) return;
    el.hidden = !(deps.dev() || (today() && (later || seen()))); if (el.hidden) return;   // 招待状を見るまでは出さない（おどろかせたいので）
    el.innerHTML = `${img(art('invite'), '')}<span><b></b><small></small></span><i aria-hidden="true">›</i>`;
    const n = deps.name();
    el.querySelector('b').textContent = today() ? `${n ? n + '、' : ''}お誕生日おめでとう！` : 'お祝いの舞台の見本';
    el.querySelector('small').textContent = today() ? (seen() ? 'とくべつな舞台を、もう一度見られるよ（きょうだけ）' : 'とくべつな舞台の、招待状がとどいているよ') : '開発者モードだけに出ています（本番は12月31日）';
  }

  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-bd]'), a = b && b.dataset.bd;
    if (a === 'invite') invite();
    else if (a === 'open') open();
    else if (a === 'later') { later = true; pop.hidden = true; renderHome(); deps.closed(); }
    else if (a === 'blow') { b.disabled = true; blow(); }
    else if (a === 'again') start();
    else if (a === 'home') deps.show('home');
    else if (a === 'skip') skip();
    else if (a === 'mute') { muted = !muted; if (muted) { if (deps.piano.stopAll) deps.piano.stopAll(.1); if (clap) try { clap.stop(); } catch { /* 済み */ } const s = synth(); if (s) s.cancel(); } b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-label', muted ? '音を出す' : '音を消す'); }
    else if (a === 'act' && scene.classList.contains('free')) wish(b.dataset.id);
    else if (ev.target.closest && ev.target.closest('#bdStage')) { const w = waiters.find(x => x.tap); if (w) w.done(); }
  });
  if (typeof window !== 'undefined') window.addEventListener('resize', () => { if (fx) fx.size(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && deps.on() === 'bdStage') { if (deps.piano.stopAll) deps.piano.stopAll(.1); if (clap) try { clap.stop(); } catch { /* 済み */ } } });
  return { turn, check, renderHome, stop, invite };
}
