/* 庭のお客さんを動かす（来た分を数える・庭に出す・話す・図鑑の画面）。app.js から createGuests で使う */
import * as R from './guests.js?v=202612302250';
import * as U from './guests-ui.js?v=202612302250';

/* deps:
 *   settings() / answers() / save() 保存して同期 / day() きょう / dev() 開発者モード
 *   garden() 庭の並べ方 { 場所: 品 } / home() 家の段階 / streakAt(日付) その日までに続けた日数
 *   inRoom() 家の中か / onHome() ホームか / wait() 同期の途中などで、まだ数えないとき true
 *   show() 図鑑の画面を開く / figure() がちゃんのHTML / tone(音名) 音を鳴らす
 *   hush() がちゃんのふきだしを消す / arrived(名前) がちゃんに知らせてもらう / party() 紙吹雪 / onNotes() 音符がふえたとき */
export function createGuests(deps) {
  const $ = s => document.querySelector(s);
  const layer = $('#gcGuests'), strip = $('#btnGuests'), body = $('#gvBody'), pop = $('#gvPopOverlay');
  let sel = '', key = '', said = '', timer = null, told = '', hello = '';
  const log = () => deps.settings().guests || {};
  const today = () => R.guestsOn(log(), deps.day()).filter(id => U.POOL.some(g => g.id === id) && !R.isAway(id));   // もう来ない子は、きょうの記録にあっても出さない
  const friends = () => {
    const m = R.meetings(log());
    // 開発者モード：いま来る子と、前の主役に、みんな会ったことにして見せる（記録は変えない）
    return Object.fromEntries(U.POOL.map(g => [g.id, deps.dev() && !g.rest ? { id: g.id, times: 30, first: deps.day(), last: deps.day(), level: 5, next: 0 } : R.friendOf(g.id, m[g.id])]));
  };

  /* 庭の絵の上の姿と、下の1行。中身が変わった時だけ描き直す */
  function paint() {
    const ids = today(), out = deps.inRoom(), g = deps.garden(), f = friends();
    const h = new Date().getHours(), tod = h >= 19 || h < 5 ? 'night' : h >= 16 ? 'evening' : 'day';
    const k = JSON.stringify([ids, out, !!g.tree, tod]);
    if (k !== key) { key = k; layer.className = `gv-layer gv-in-${tod}`; layer.innerHTML = out ? '' : U.layerHtml(ids, g); }
    strip.hidden = out;
    const book = U.bookOf(f), html = U.stripHtml({ ids, wait: R.waitingFor(deps.day(), deps.answers(), log()), met: book.filter(x => f[x.id].level).length, total: book.length });
    if (strip.dataset.k !== html) { strip.dataset.k = html; strip.innerHTML = html; }
  }
  /* 主役が来ている日は、がちゃんの歩く所を少しせまくする（重ならないように） */
  const range = () => (today().some(id => U.POOL.find(g => g.id === id).big) ? [43, 57] : [46, 66]);

  /* 来た分を数えて、はじめての子・なかよしが上がった子がいれば窓を出す。ホームで、ほかの窓がない時だけ */
  function check() {
    if (deps.dev() || deps.wait() || !deps.onHome()) return false;
    if ([...document.querySelectorAll('.sheet-overlay')].some(o => !o.hidden)) return false;
    const was = today().join();
    const r = R.settleGuests(deps.settings(), deps.answers(), { today: deps.day(), garden: new Set(Object.values(deps.garden())), home: deps.home(), streakAt: deps.streakAt, pool: U.POOL });
    if (!r.changed) return false;
    deps.save();
    paint();
    const now = today(), come = now.filter(id => !was.split(',').includes(id));
    const news = r.news.filter(n => !R.isAway(n.id));   // もう来ない子の分は、音符だけ足して、窓は出さない（前の版の端末で会っていた時）
    if (news.length) {
      $('#gvPopBody').innerHTML = U.popHtml(news);
      sel = news[0].id;
      pop.hidden = false;
      deps.party(); deps.onNotes();
      setTimeout(() => $('#btnGvBook').focus({ preventScroll: true }), 50);
    } else if (r.news.length) deps.onNotes();
    if (come.length && told !== now.join()) { told = now.join(); hello = come.map(R.nameOf).join('と'); greet(); }
    return true;
  }
  /* 来たことを、がちゃんが話す。お知らせの窓が出ているあいだは待つ */
  function greet() {
    if (!hello) return;
    if ([...document.querySelectorAll('.sheet-overlay')].some(o => !o.hidden)) return;
    if (deps.onHome()) deps.arrived(hello);
    hello = '';
  }

  function talk(b) {
    const id = b.dataset.guest, box = layer.querySelector('.gv-say'), lv = Math.max(1, friends()[id].level);
    said = R.sayOf(id, lv, said);
    // ふきだしは、がちゃんのと同じ空の所に出す（がちゃんやほかの子の顔にかぶらない）。だれの言葉かは、名前と、しっぽの向きで分かるように
    box.firstElementChild.textContent = R.nameOf(id); box.children[1].textContent = said; box.hidden = false;
    deps.hush();
    const L = layer.getBoundingClientRect(), r = b.getBoundingClientRect(), s = box.getBoundingClientRect(), x = r.left + r.width / 2;
    box.lastElementChild.style.left = `${Math.min(s.width - 18, Math.max(18, x - s.left))}px`;
    box.classList.toggle('far', r.top - L.top > L.height * .5);
    b.classList.remove('hi'); void b.offsetWidth; b.classList.add('hi');
    clearTimeout(timer); timer = setTimeout(() => { box.hidden = true; }, 5200);
  }
  /* がちゃんが話し出したら、お客さんのふきだしは消す */
  function quiet() { const box = layer.querySelector('.gv-say'); if (box) box.hidden = true; }
  layer.addEventListener('click', e => { const b = e.target.closest('[data-guest]'); if (b) { e.stopPropagation(); talk(b); } });

  function paintBook() { body.innerHTML = U.bookHtml(friends(), { day: deps.day(), sel, figure: deps.figure() }); }
  function open(id = '') { sel = id; paintBook(); deps.show(); if (id) toDetail(); }
  const toDetail = () => { const d = $('#gvDetail'); if (d) d.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tone) return deps.tone(b.dataset.tone);
    if (!b.dataset.book) return;
    sel = sel === b.dataset.book ? '' : b.dataset.book;
    const at = b.getBoundingClientRect().top;
    paintBook();
    const again = body.querySelector(`[data-book="${b.dataset.book}"]`);
    again.focus({ preventScroll: true });
    window.scrollBy(0, again.getBoundingClientRect().top - at);   // 上の行の「くわしく」が閉じても、おした絵が動かないように
    if (sel) toDetail();
  });
  strip.addEventListener('click', () => open());
  $('#btnGvBook').addEventListener('click', () => { pop.hidden = true; open(sel); });
  document.addEventListener('click', e => { if (e.target.closest('[data-close]')) { setTimeout(check, 340); setTimeout(greet, 900); } });
  return { check, paint, open, range, today, quiet, refresh: paintBook };
}
