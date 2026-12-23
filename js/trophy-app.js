/* 実績の画面を動かす（開く・部屋の切りかえ・取ったときのお知らせ）。app.js から createTrophies で使う
 * 判定は trophy.js、HTML は trophy-ui.js。ここは settings.trophies（取った段階と日付）と、通帳 settings.led に書く */
<<<<<<< HEAD
import { ROOMS } from './trophy-data.js?v=202612231009';
import { measure, statusOf, award, ledgerRows, BY_ID } from './trophy.js?v=202612231009';
import * as U from './trophy-ui.js?v=202612231009';
import { grant } from './notes.js?v=202612231009';
=======
import { ROOMS } from './trophy-data.js?v=202612231009';
import { measure, statusOf, award, ledgerRows, BY_ID } from './trophy.js?v=202612231009';
import * as U from './trophy-ui.js?v=202612231009';
import { grant } from './notes.js?v=202612231009';
>>>>>>> origin/main

/* deps:
 *   settings() いまの設定 / answers() 記録 / save() 設定を保存して同期 / day() きょう
 *   counts() { vis, letters, wear, garden, gifts, bought, level, questDays, questBest } / dev() 開発者モード
 *   figure(face) がちゃんのHTML / onHome() ホームか結果の画面か / wait() 同期の途中などで、まだ数えないとき true
 *   party() 紙吹雪 / onNotes() 音符がふえたとき */
export function createTrophies(deps) {
  const $ = s => document.querySelector(s);
  const sheet = $('#trophyOverlay'), body = $('#trBody'), pop = $('#trAwardOverlay');
  let tab = 'rooms', room = 'b', sel = '', fresh = new Set(), last = null;

  const status = () => statusOf(measure(deps.answers(), deps.counts()), deps.settings().trophies || {}, { all: deps.dev() });

  /* 新しく取った物があれば、記録して、お知らせを出す。ホームか結果の画面で、ほかのお知らせがない時だけ */
  function check() {
    if (deps.dev() || deps.wait() || !deps.onHome()) return false;
    if ([...document.querySelectorAll('.sheet-overlay')].some(o => !o.hidden)) return false;
    const s = deps.settings(), st = status(), day = deps.day();
    const r = award(st, s.trophies || {}, day);
    const led = ledgerRows(r.saved).reduce((l, [k, n]) => grant(l, k, n), s.led || {});
    if (!r.news.length) { if (led !== (s.led || {}) && s.led) { s.led = led; deps.save(); } return false; }
    const first = !s.trophies && deps.answers().some(a => a.d && a.d < day);   // 前からの記録がある人の、はじめの分
    s.trophies = r.saved; s.led = led;
    deps.save();
    last = U.awardHtml(r.news, { first });
    $('#trAwardBody').innerHTML = last.html;
    pop.hidden = false;
    deps.party(); deps.onNotes();
    setTimeout(() => $('#btnTrRoom').focus({ preventScroll: true }), 50);
    return true;
  }

  function paint() {
    const st = status();
    sheet.querySelectorAll('#trTabs button').forEach(b => b.classList.toggle('on', b.dataset.v === tab));
    if (tab === 'list') { body.innerHTML = U.headHtml(st) + U.listHtml(st); return; }
    const r = ROOMS.find(x => x.id === room);
    body.innerHTML = U.headHtml(st) + U.roomTabs(st, room)
      + `<h3 class="tr-name">${r.name}<small>${r.scene}・${r.theme}</small></h3>`
      + U.roomHtml(room, st, { fig: deps.figure('smile'), fresh, sel })
      + `<div id="trDetail">${sel ? U.detailHtml(sel, st) : '<p class="hint">トロフィーをタップすると、取り方が見られます。うすい形は、これから取れるものです。</p>'}</div>`;
    fresh = new Set();
  }
  function open({ to = null, news = [], select = '' } = {}) {
    tab = 'rooms'; if (to) room = to;
    sel = select; fresh = new Set(news);
    paint(); deps.show();
  }
  const move = d => { const i = ROOMS.findIndex(r => r.id === room); room = ROOMS[(i + d + ROOMS.length) % ROOMS.length].id; sel = ''; paint(); };

  sheet.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.v) { tab = t.dataset.v; sel = ''; paint(); deps.show(); }
    else if (t.dataset.room) { room = t.dataset.room; sel = ''; paint(); }
    else if (t.dataset.tr) {
      sel = sel === t.dataset.tr ? '' : t.dataset.tr; paint();
      if (sel) $('#trDetail').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } else if (t.dataset.go && BY_ID[t.dataset.go].room) { open({ to: BY_ID[t.dataset.go].room, select: t.dataset.go }); }
  });
  /* 横にはらって、となりの部屋へ */
  let sx = null, sy = 0;
  body.addEventListener('touchstart', e => { const p = e.touches[0]; sx = e.target.closest('.tr-room') ? p.clientX : null; sy = p.clientY; }, { passive: true });
  body.addEventListener('touchend', e => {
    if (sx === null) return;
    const p = e.changedTouches[0], dx = p.clientX - sx; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(p.clientY - sy) * 1.5) move(dx < 0 ? 1 : -1);
  }, { passive: true });

  $('#btnTrRoom').addEventListener('click', () => { if (!last) return; pop.hidden = true; open({ to: last.room, news: last.ids }); });
  $('#btnTrophy').addEventListener('click', () => open());
  /* お知らせを閉じたあとにも、取った物がないか見る（買い物や手紙のあとは、ホームにもどった時に app.js が見る） */
  document.addEventListener('click', e => { if (e.target.closest('[data-close]')) setTimeout(check, 350); });
  return { check, open, status, waiting: deps.wait };
}
