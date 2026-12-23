/* 発表会の画面を動かす：発表会のページ（2つのステージとアルバム）、ステージ（開演・拍手）、賞状。
 * きまりと計算は recital.js。弾くところは app.js のふだんの練習の画面を使う（startSession に program を渡す） */
import * as R from './recital.js?v=202612230853';
import { REC_V } from './recital-data.js?v=202612230853';
import { grant } from './notes.js?v=202612230853';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const src = n => `img/recital/${n}.webp?v=${REC_V}`;
const p2 = n => String(n).padStart(2, '0');
const img = (n, cls = '') => `<img src="${src(n)}" class="${cls}" alt="" draggable="false" decoding="async">`;
const HALL = { w: 's', m: 'l' };
const MORE = 12;   // 週のカードを、はじめに何枚まで出すか

/* ステージの絵。state：closed（幕がとじている）・peek（少しあいている）・open */
export function stageHtml({ kind, month, figure, state = 'closed' }) {
  const h = HALL[kind];
  return `<div class="rs rs-${h}" data-state="${state}">${img('back-' + h)}${img('deco-' + p2(month))}<span class="rs-fig">${figure}</span>`
    + `${img('curtain-' + h, 'rs-cur')}${img('curtain-' + h, 'rs-cur r')}${img('front-' + h)}${img('seats-' + h, 'rs-seats')}</div>`;
}
/* 賞状（月）と記念カード（週）。文字の大きさは紙のはばに合わせてのびちぢみする（css の cqw） */
export function certHtml(key, rec, { figure, name = '' }) {
  const e = R.eventOf(key), d = rec.d || e.from, date = `${+d.slice(0, 4)}年${+d.slice(5, 7)}月${+d.slice(8, 10)}日`;
  const gain = `<ul class="ct-gain">${(rec.gain || []).slice(0, 3).map(g => `<li>${esc(g)}</li>`).join('')}</ul>`, titles = (rec.title || []).map(t => `「${esc(t)}」`).join('');
  if (e.kind === 'w') return `<div class="ct ct-w" style="background-image:url(${src('card-w')})">${img('m-' + p2(e.month), 'ct-motif')}
    <span class="ct-fig">${figure}</span><div class="ct-main"><p class="ct-term">${e.term}</p><h3>週の発表会</h3><p class="ct-piece">${titles}</p>${gain}<p class="ct-date">${date}</p></div>${img('stamp', 'ct-stamp')}</div>`;
  const s = rec.sum || {}, num = (v, u, l, up = '') => `<div><b class="num">${v}</b><span>${u}</span>${up}<small>${l}</small></div>`;
  const sum = s.total ? `<div class="ct-sum">${num(+s.days, '日', '練習した日')}${num(+s.total, '問', '読んだ問題')}${num(+s.rate, '%', '正解率')}${s.ms ? num((s.ms / 1000).toFixed(1), '秒', '1音の速さ') : ''}${num(+s.read, '音', '読める音', s.up ? `<i class="num">+${+s.up}</i>` : '')}</div>`
    : '<p class="ct-rest">ゆっくりすごした月でした。</p>';
  return `<div class="ct ct-m" style="background-image:url(${src('cert-' + p2(e.month))})"><p class="ct-term">${+key.slice(2, 6)}年${e.month}月の発表会</p><h3>賞状</h3>
    <p class="ct-name">${name ? esc(name) : 'きみ'}へ</p><p class="ct-body">${titles}を<br>さいごまで弾ききりました。</p>
    <p class="ct-head">この月に のびた所</p>${gain}<p class="ct-head">${e.month}月のまとめ</p>${sum}
    <span class="ct-fig">${figure}</span><div class="ct-sign"><p>すてきな音を ありがとう。</p><p class="ct-date">${date}　がちゃんホール</p></div>${img('stamp', 'ct-stamp')}</div>`;
}

/* 拍手の音。短い雑音をたくさん重ねて、その場で作る（音の素材は使わない） */
export function applause(ctx, out, dur = 3.4) {
  const sr = ctx.sampleRate, n = Math.floor(sr * dur), buf = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let k = 0; k < 330; k++) {
      const u = Math.random(), t = u * (dur - 0.1), env = Math.min(1, t / 0.35) * Math.min(1, (dur - t) / 1.6), at = Math.floor(t * sr), L = Math.floor(sr * (0.006 + Math.random() * 0.014)), g = env * (0.12 + Math.random() * 0.3);
      for (let i = 0; i < L * 4 && at + i < n; i++) d[at + i] += (Math.random() * 2 - 1) * g * Math.exp(-i / L);
    }
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.55; g.gain.value = 0.55;
  s.connect(f).connect(g).connect(out); s.start();
  return s;
}

const SAMPLE = [['e', 'ト音のファ5の正解率が 42% から 88% に'], ['s', '1つの音を読む時間が 2.8秒 から 2.1秒 に'], ['n', 'はじめて読めた音が 6つ']];
const sampleRec = (key, i) => ({ d: R.eventOf(key).from, t: 1, title: R.titlesOf(key), seq: 'E4 G4 F4 A4 G4 E4 D4 F4 E4 C4', n: 20, ok: 18, gain: SAMPLE.map(s => s[1]).slice(0, key[0] === 'w' ? 2 : 3), sum: { days: 14 + i, total: 412 + i * 23, rate: 91, ms: 2100, read: 21 + i, up: 5 } });

/* deps:
 *   settings() / answers() / save() 保存して同期 / day() きょう / dev() 開発者モード / name() 賞状の宛名 / style() 音名の書き方
 *   wear() いまの衣装 / figure({ wear, face, faces }) / show(id) 画面を切りかえる / on() いまの画面の id
 *   choose(what, fn) 答え方をえらぶ画面 / start(program, run) 弾き始める / fallback() 記録がない人のための音 / piano / party() 紙吹雪 / done() 記録のあと / reduced() */
export function createRecitals(deps) {
  const $ = s => document.querySelector(s);
  let run = null, tick = 0, timers = [], clap = null, more = MORE, cert = null;
  const saved = () => deps.settings().recitals || {};
  const album = () => { if (!deps.dev()) return saved(); const y = deps.day().slice(0, 4), out = {}; for (let i = 1; i <= 12; i++) out[`m:${y}-${p2(i)}`] = sampleRec(`m:${y}-${p2(i)}`, i); let k = R.nextEvent('w', deps.day()).key; for (let i = 0; i < 6; i++) { out[k] = sampleRec(k, i); k = 'w:' + new Date(Date.parse(k.slice(2)) - 7 * 864e5).toISOString().slice(0, 10); } return out; };
  const fig = (wear, face = 'smile', faces) => deps.figure({ wear, face, faces });
  const programFor = key => R.programOf(deps.answers(), key, { fallback: deps.fallback(), upTo: deps.day() });
  /* 会のいまのようす：open（弾ける）・done（弾いた）・rest（まだ開いていない） */
  function stateOf(kind) {
    const e = deps.dev() ? R.nextEvent(kind, deps.day()) : R.openEvent(kind, deps.day());
    if (e) return { e, st: !deps.dev() && saved()[e.key] ? 'done' : 'open' };
    return { e: R.nextEvent(kind, deps.day()), st: 'rest' };
  }

  /* ---------- 発表会のページ ---------- */
  function cardHtml(kind) {
    const { e, st } = stateOf(kind), long = kind === 'm', next = R.nextEvent(kind, deps.day());
    const what = long ? '3曲・20音。その月のまとめが賞状に残ります。' : '10音の小さな1曲。';
    const when = st === 'rest' ? `<b>${R.dayLabel(e.from)}</b>から` : st === 'open' ? `<b>${R.dayLabel(e.to)}</b>まで` : '出演しました';
    const btn = st === 'open' ? `<button class="btn-primary" data-rc="go" data-key="${e.key}">ステージに出る</button>`
      : st === 'done' ? `<button class="btn-primary" data-rc="cert" data-key="${e.key}">賞状を見る</button><button class="btn-ghost" data-rc="encore" data-key="${e.key}">アンコール</button>`
      : `<button class="btn-ghost" data-rc="rehearse" data-key="${next.key}">リハーサル</button>`;
    return `<section class="rc-card st-${st}">${stageHtml({ kind, month: e.month, figure: fig(deps.wear(), 'smile', ['smile']), state: st === 'rest' ? 'closed' : 'open' })}
      <h3>${long ? e.name : '週の発表会'}</h3><p class="rc-when">${when}</p><p class="hint">${long ? '' : `${e.term}に読んだ音で。`}${what}</p><div class="rc-btns">${btn}</div></section>`;
  }
  const tile = (key, rec) => `<button class="rc-tile ${key[0]}" data-rc="cert" data-key="${esc(key)}" aria-label="${esc(R.eventOf(key).term)}の${key[0] === 'm' ? '賞状' : 'カード'}を開く">${certHtml(key, rec, { figure: fig(rec.wear || {}, 'happy', ['happy']), name: deps.name() })}<small>${key[0] === 'm' ? R.eventOf(key).term : R.eventOf(key).term.split('〜')[0] + 'の週'}</small></button>`;
  function render() {
    const box = $('#rcBody'); if (!box) return;
    const all = album(), a = R.albumOf(all);
    box.innerHTML = `<div class="rc-cards">${cardHtml('w')}${cardHtml('m')}</div>
      <p class="hint rc-note">まちがえても、さいごまで弾けたら成功です。出られない時は、そのままで大丈夫。連続日数や持ち物は何も変わりません。</p>
      <h3 class="rc-h">アルバム</h3>${a.m.length + a.w.length ? '' : '<p class="hint">はじめての発表会のあと、ここに賞状がならびます。</p>'}
      ${a.m.length ? `<div class="label">月の賞状</div><div class="rc-grid m">${a.m.map(k => tile(k, all[k])).join('')}</div>` : ''}
      ${a.w.length ? `<div class="label">週のカード</div><div class="rc-grid w">${a.w.slice(0, more).map(k => tile(k, all[k])).join('')}</div>` : ''}
      ${a.w.length > more ? `<button class="btn-ghost block" data-rc="more">前のカードも見る</button>` : ''}`;
  }
  /* ホームの入口。まだ弾いていない会が開いている時は、上の方に出す */
  function renderHome() {
    const el = $('#rcHome'); if (!el) return;
    const w = stateOf('w'), m = stateOf('m'), open = [w, m].filter(x => x.st === 'open' && !deps.dev()), n = Object.keys(saved()).length;
    const next = [w, m].map(x => (x.st === 'rest' ? x.e.from : null)).filter(Boolean).sort()[0];
    const title = open.length ? `${open.map(x => (x.e.kind === 'w' ? '週の発表会' : x.e.name)).join('と、')}が開いています` : '発表会';
    const sub = open.length ? `${R.dayLabel(open.map(x => x.e.to).sort()[0])}まで・がちゃんがステージで待っています` : [n ? `賞状 ${n}枚` : '', next ? `つぎは${R.dayLabel(next)}から` : ''].filter(Boolean).join('・');
    el.innerHTML = `${img('m-' + p2((open[0] || w).e.month))}<span><b>${title}</b><small>${sub}</small></span><i aria-hidden="true">›</i>`;
    el.classList.toggle('now', !!open.length);
    const g = $('#gachan'); if (g && g.parentNode) g.parentNode.insertBefore(el, open.length ? g : g.nextSibling);
  }

  /* ---------- ステージ ---------- */
  const later = (fn, ms) => { const my = tick; timers.push(setTimeout(() => { if (my === tick) fn(); }, ms)); };
  function stop() { tick++; timers.forEach(clearTimeout); timers = []; if (clap) { try { clap.stop(); } catch { /* もう止まっている */ } clap = null; } if (deps.piano.stopAll) deps.piano.stopAll(0.2); }
  const face = f => { const g = $('#rcScene .gf'); if (g) g.className = g.className.replace(/\bf-\w+/, 'f-' + f); };
  const act = c => { const f = $('#rcScene .rs-fig'); if (!f) return; f.classList.remove('hop', 'bow'); void f.offsetWidth; f.classList.add(c); };
  const curtain = st => { const s = $('#rcScene .rs'); if (s) s.dataset.state = st; };
  const caption = (h, sub, btns) => { $('#rcCap').innerHTML = `<h2 tabindex="-1">${h}</h2>${sub}<div class="rc-btns">${btns}</div>`; };
  function enter(e, state) { stop(); $('#rcScene').innerHTML = stageHtml({ kind: e.kind, month: e.month, figure: fig(deps.wear()), state }); deps.show('rcStage'); }

  /* key の会に出る。mode：''（本番）・rehearse（リハーサル）・encore（もう弾いた会をもう一度） */
  function go(key, mode = '') {
    const e = R.eventOf(key), program = programFor(key);
    run = { key, mode, program };
    deps.choose(`${mode === 'rehearse' ? 'リハーサル・' : ''}${e.name}（${program.notes}音）`, () => opening(e, program, mode));
  }
  function opening(e, program, mode) {
    enter(e, 'closed');
    const list = program.sections.map(s => `<li>${s.name ? `<small>${s.name}</small>` : ''}${esc(s.title)}</li>`).join('');
    const note = program.from === 'normal' ? '' : `<p class="hint">${program.from === 'none' ? 'おぼえている音から、やさしい曲を用意しました。' : 'この期間に会えた音を中心に、曲にしました。'}</p>`;
    caption(`${mode === 'rehearse' ? 'リハーサル　' : ''}${e.name}`, `<p class="rc-pl">プログラム</p><ol class="rc-prog">${list}</ol>${note}`, '<button class="btn-primary" data-rc="play">弾きはじめる</button>');
    later(() => { curtain('open'); }, 700);
    later(() => { act('bow'); }, 2100);
    later(() => { face('happy'); }, 3000);
  }
  /* さいごまで弾いた。session の答えの id から記録を作り、拍手へ */
  function finish(perfIds) {
    const { key, mode, program } = run, e = R.eventOf(key), day = deps.day(), s = deps.settings();
    const rec = R.recordOf(program, deps.answers(), perfIds, { day, wear: deps.wear(), style: deps.style() });
    let gain = 0;
    if (!mode && !deps.dev() && !saved()[key]) {
      s.recitals = R.addRecord(s.recitals, key, rec);
      for (const [k, n] of R.ledgerRows(s.recitals)) { const l = s.led || {}, g = grant(l, k, n); if (g !== l && k === 'rc:' + key) gain = n; s.led = g; }
      deps.save();
    }
    deps.done();
    render();
    cert = { key, rec: mode ? null : saved()[key] || rec, gain, fresh: true };
    enter(e, 'open');
    const say = mode === 'rehearse' ? ['リハーサル、ばっちり！', `<p>${esc(rec.gain[0])}なったよ。</p><p class="hint">本番は${R.dayLabel(e.from)}から。いつもの練習1回分として記録しました。</p>`]
      : mode === 'encore' ? ['アンコール、ありがとう！', '<p class="hint">賞状は、はじめに弾いた時のままです。</p>'] : ['ブラボー！', `<p>${program.titles.length > 1 ? '3曲とも' : esc(program.titles[0]) + 'を'}、さいごまで弾ききったね。</p>`];
    if (mode === 'rehearse') say[1] = `<p>のびた所：${esc(rec.gain[0])}</p><p class="hint">本番は${R.dayLabel(e.from)}から。いまの分は、いつもの練習として記録しました。</p>`;
    caption(say[0], say[1], (mode === 'rehearse' ? '<button class="btn-primary" data-rc="page">発表会のページへ</button>' : `<button class="btn-primary" data-rc="${mode ? 'page' : 'getcert'}">${mode ? '発表会のページへ' : '賞状をうけとる'}</button>`));
    face('happy'); act('hop');
    $('#rcScene .rs').classList.add('cheer');
    if (deps.piano.ctx && deps.piano.master) { try { clap = applause(deps.piano.ctx, deps.piano.master); } catch { /* 音が出せなくても進む */ } }
    if (mode !== 'rehearse') deps.party();
    // 拍手のあとで、弾いた音を1つの曲としてもう一度鳴らす
    later(() => listen(rec.seq, true), 2300);
  }
  /* 曲を鳴らす。stage なら、がちゃんがはずんで音符がのぼる */
  function listen(seq, stage) {
    const sc = R.scoreOf(seq);
    for (const [m, at, len] of sc) later(() => {
      deps.piano.play(m, { dur: len / 1000, stopOthers: false, vel: 0.8 }).catch(() => {});
      const box = stage && !deps.reduced() ? $('#rcScene .rs') : null;
      if (!box) return;
      act('hop'); const n = document.createElement('i'); n.className = 'rs-note'; n.textContent = '♪'; n.style.left = `${26 + ((m * 7) % 46)}%`; box.append(n); setTimeout(() => n.remove(), 1800);
    }, at);
    const end = sc.length ? sc[sc.length - 1][1] + sc[sc.length - 1][2] : 0;
    later(() => { if (stage) act('bow'); }, end);
  }

  /* ---------- 賞状 ---------- */
  function openCert(key, rec = album()[key], gain = 0, fresh = false) {
    if (!rec) return;
    stop();
    $('#certTitle').textContent = key[0] === 'm' ? `${R.eventOf(key).term}の賞状` : '週の発表会のカード';
    $('#certBody').innerHTML = `<div class="ct-wrap${fresh ? ' new' : ''}">${certHtml(key, rec, { figure: fig(rec.wear || {}, 'happy', ['happy']), name: deps.name() })}</div>
      ${gain ? `<p class="rc-gain">ごほうびの音符 <b class="num">♪+${gain}</b></p>` : ''}
      <div class="rc-btns"><button class="btn-ghost" data-rc="listen" data-seq="${esc(rec.seq)}">🔊 この日の曲をきく</button><button class="btn-ghost" data-rc="page">アルバムへ</button></div>
      ${key[0] === 'm' ? '<p class="hint">「読める音」は、3回以上出て、さいきんの5回のうち8割以上読めた音の数です。</p>' : ''}`;
    deps.show('certOverlay');
  }

  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-rc]'); if (!b) return;
    const k = b.dataset.key, a = b.dataset.rc;
    if (a === 'open' || a === 'page') { stop(); render(); deps.show('recitalOverlay'); }
    else if (a === 'go') go(k); else if (a === 'rehearse') go(k, 'rehearse'); else if (a === 'encore') go(k, 'encore');
    else if (a === 'cert') openCert(k);
    else if (a === 'getcert' && cert) openCert(cert.key, cert.rec, cert.gain, true);
    else if (a === 'play' && run) { stop(); deps.start(run.program, run); }
    else if (a === 'listen') { stop(); deps.piano.unlock(); listen(b.dataset.seq, false); }
    else if (a === 'more') { more += 24; render(); }
  });
  return { render, renderHome, finish, stop, restart: () => run && go(run.key, run.mode), run: () => run,
    /* 途中でやめた時の言葉 */
    leftText: () => { const e = R.eventOf(run.key); return run.mode ? 'いつでも、また弾けるよ。' : `ここまでの分も、いつもの練習として記録しました。発表会は${R.dayLabel(e.to)}まで、何度でもはじめから弾けます。`; } };
}
