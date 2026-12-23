/* おみせ・きせかえ・もようがえの画面（#gcStatusOverlay の画面）
 *
 * どの画面も同じ形：上に大きな絵（#gsStage。いつも見えている）、下に品の絵のカード（#gsBody）、いちばん下にボタン（#gsFoot）。
 *   おみせ   … 品をおすと、上の絵で試せる（服は着る、庭の物は置く、家は大きくなる）。試すだけでは、音符も持ち物も変わらない
 *   きせかえ … 部位をえらぶ → 持っている服の絵をおすと、すぐ着る。もう一度おすと、はずす
 *   もようがえ … 庭の絵に、置ける場所の印を出す。場所をおす → そこに置ける物、または、物をおす → 置ける場所
 * 庭の物は、おみせでも もようがえでも同じ操作で置く：物をえらぶ → 置ける場所の印が出る → 絵の印をおすと、そこへうつる
 *
 * 飾る場所（place）は、庭（garden.js の PLACES.garden）か、家の中の部屋（room.js の roomPlace）。setPlace で切りかえ、あとは同じ動き。
 * かべ紙とゆか（place.whole の場所）は印を出さず、品をおすと、その部屋ぜんたいに使う。
 * 記録や音符には直接さわらず、app.js から渡された ctx を通す */
<<<<<<< HEAD
import * as SH from './shop.js?v=202612231009';
import * as GD from './garden.js?v=202612231009';
import * as RM from './room.js?v=202612231009';
=======
import * as SH from './shop.js?v=202612231009';
import * as GD from './garden.js?v=202612231009';
import * as RM from './room.js?v=202612231009';
>>>>>>> origin/main

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));

/* ---------- 品の絵 ---------- */
/* 服の絵は、がちゃんと同じ大きさの透明な紙に描いてある。物がある所だけを切り出して、カードの中で大きく見せる（場所は1回調べて覚えておく） */
const boxes = new Map();
function boxOf(img) {
  const w = 108, h = 120, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return x1 < 0 ? null : [x0 / w, y0 / h, (x1 + 1 - x0) / w, (y1 + 1 - y0) / h];
}
/* わく（正方形）の中で、切り出した所が 88% に収まるように置く */
function boxStyle([x, y, w, h]) {
  const r = 480 / 430, k = 0.88 / Math.max(w, h * r);
  return `width:${(k * 100).toFixed(1)}%;left:${(50 - (x + w / 2) * k * 100).toFixed(1)}%;top:${(50 - (y + h / 2) * r * k * 100).toFixed(1)}%`;
}
export function thumb(it) {
  if (SH.isRoom(it)) return `<span class="gs-th${it.kind === 'r-wall' || it.kind === 'r-floor' ? ' gs-th-paper' : ''}"><img src="${RM.roomSrc(it.id)}" alt="" draggable="false" loading="lazy"></span>`;
  if (!SH.isWear(it)) return `<span class="gs-th"><img src="${GD.itemSrc(it.id)}" alt="" draggable="false"></span>`;
  const b = boxes.get(it.id);
  return `<span class="gs-th gs-th-w"><img src="${GD.wearCardSrc(it.id)}" alt="" draggable="false" loading="lazy" ${b ? `style="${boxStyle(b)}"` : `data-box="${it.id}"`}></span>`;
}
export function fitThumbs(root) {
  for (const img of root.querySelectorAll('img[data-box]')) {
    const go = () => {
      let b = boxes.get(img.dataset.box);
      try { b = b || boxOf(img); } catch (e) { b = null; }
      b = b || [0, 0, 1, 1];
      boxes.set(img.dataset.box, b);
      img.style.cssText = boxStyle(b);
      img.removeAttribute('data-box');
    };
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  }
}

/* ctx：settings() own() notes() wear() home() where()（いまいる部屋。'' なら庭） day() dev() save() changed() toast() bought(品) status() close() */
export function createGachanUi(ctx) {
  const $ = s => document.querySelector(s);
  const stage = $('#gsStage'), body = $('#gsBody'), foot = $('#gsFoot'), panel = stage.closest('.gs-panel');
  let tab = 'shop';
  let place = GD.PLACES.garden, lastRoom = 'main', kind = '';   // place=いま飾っている場所、lastRoom=さいごに見ていた部屋、kind=もようがえのしぼりこみ
  // おみせ：cat=たな、sub=しぼりこみ、sel=えらんだ品、tryOn=試着中の服 {部位: 品 か ''}、at=えらんだ場所、ask=「交換する？」を出しているか
  let cat = '', sub = '', sel = '', tryOn = {}, at = '', ask = false;
  // きせかえ：part=部位、もようがえ：spot=えらんだ場所、hold=置く場所をえらんでいる物（base=その前の並び）。before=画面を開いた時のようす（もどす用）
  let part = 'H', spot = '', hold = '', base = null, before = null, askUndo = false;
  let stageKey = '', shown = {};   // shown=いま絵に出している並び

  const items = () => place.of(ctx.settings(), ctx.own());
  const month = () => +ctx.day().slice(5, 7);
  const spotName = sp => (place.spots.find(s => s[0] === sp) || [])[2] || (place.nameOf ? place.nameOf(sp) : '');
  const whole = sp => !!(sp && place.whole && place.whole(sp));
  const rooms = () => RM.roomsFor(ctx.home());
  const setPlace = id => { place = id && id !== 'garden' ? RM.roomPlace(id, ctx.home()) : GD.PLACES.garden; if (place.id) lastRoom = place.id; };
  /* その品を置ける場所にする（いまの部屋に置けなければ、置ける部屋へ） */
  function placeFor(it) {
    if (!SH.isRoom(it)) return setPlace('garden');
    const ok = id => RM.roomPlace(id, ctx.home()).spots.some(([sp]) => RM.roomFits(sp, it.id));
    setPlace([place.id || lastRoom, ...rooms().map(r => r.id)].find(ok) || 'main');
  }
  /* 庭と部屋のえらびボタン */
  const placeChips = list => chips(list, place.id || 'garden', 'place').replace('gs-chips', 'gs-chips gs-rooms');
  const fitSpots = id => place.spots.map(s => s[0]).filter(sp => place.fits(sp, id));
  /* いま置いてある所。この部屋を先に見て、なければ、ほかの部屋（かべ紙とゆかは、この部屋だけ） */
  const whereIs = (id, g = items()) => { const l = Object.keys(g).filter(sp => g[sp] === id), here = l.find(sp => place.spots.some(s => s[0] === sp)); return here || (l[0] && !whole(l[0]) ? l[0] : ''); };
  const homeN = id => (/^home-\d+$/.test(id) ? +id.slice(5) : 0);
  /* 試着中の服を、いま着ている服に重ねる（えらんだ順。いっしょに着られない物は、ぬぐ） */
  const tryWear = () => Object.entries(tryOn).reduce((w, [k, id]) => SH.dressUp(w, k, id), ctx.wear());
  const usedParts = () => SH.WEAR_SLOTS.filter(([k]) => SH.ITEMS.some(i => i.kind === k));

  /* ---------- 上の絵 ---------- */
  function setStage(html) {
    if (html === stageKey) return;
    stageKey = html;
    stage.innerHTML = html.replace(/decoding="async"/g, 'decoding="sync"');   // 服や物をかえたときに、絵がちらつかないように
  }
  const scene = o => `<div class="gs-scene ${place.cls || ''}">${place.html({ items: items(), wear: ctx.wear(), home: ctx.home(), hour: 12, month: month(), still: true, ...o })}</div>`;
  const room = (wear, extra = '') => `<div class="gs-scene gs-room"><img class="gs-land" src="${GD.landSrc(GD.seasonOf(month()))}" alt="" draggable="false">${GD.figureHtml({ wear, cls: 'gs-big-fig', label: 'がちゃん' })}${extra}</div>`;
  /* 庭の絵に重ねる印。pick＝いま置こうとしている物があるとき（置ける所だけを出す） */
  function marks(g, { pick = '', on = '', extra = '' } = {}) {
    const [W, H] = place.size;
    shown = g;
    return `<div class="gs-spots">${place.spots.filter(([sp]) => !whole(sp) && (!pick || place.fits(sp, pick))).map(([sp, , name]) => {
      const [x, y, w, h] = place.rect(sp), id = g[sp], here = sp === on, was = pick && !here && id;
      const what = id ? SH.ITEM[id].name : 'なにも置いていない';
      return `<button class="gs-spot${id ? ' has' : ''}${here ? ' on' : ''}${pick ? ' pick' : ''}${was ? ' was' : ''}" data-act="spot" data-id="${sp}" aria-pressed="${here}"
        aria-label="${esc(name)}：${pick ? (here ? 'ここに置いている' : id ? `${esc(what)}と入れかえ` : 'ここに置く') : esc(what)}"
        style="left:${GD.pct(x, W)};top:${GD.pct(y, H)};width:${GD.pct(w, W)};height:${GD.pct(h, H)}">${was ? '<i aria-hidden="true">⇄</i>' : id ? '' : '<i aria-hidden="true">＋</i>'}<span>${pick && here ? 'ここ' : was ? '入れかえ' : esc(name)}</span></button>`;
    }).join('')}${extra}</div>`;
  }
  /* 印の外をおしたとき：おした所にある物の場所。なければ、すぐ近くの印 */
  function spotAt(e) {
    const box = stage.querySelector('.gs-spots');
    if (!box || !e.target.closest('.gs-scene')) return '';
    const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * place.size[0], y = (e.clientY - r.top) / r.height * place.size[1];
    const list = [...box.querySelectorAll('[data-act="spot"]')].map(b => b.dataset.id);
    const hit = list.filter(sp => shown[sp]).map(sp => [sp, place.rect(sp, shown[sp])]).filter(([, [l, t, w, h]]) => x >= l && x <= l + w && y >= t && y <= t + h).sort((a, b) => a[1][2] * a[1][3] - b[1][2] * b[1][3]);
    if (hit.length) return hit[0][0];
    const near = list.map(sp => { const [l, t, w, h] = place.rect(sp); return [sp, Math.hypot(Math.max(l - x, 0, x - l - w), Math.max(t - y, 0, y - t - h))]; }).sort((a, b) => a[1] - b[1])[0];
    return near && near[1] < 60 ? near[0] : '';
  }
  const card = (id, pic, name, note, { on = false, cls = '', act = 'pick' } = {}) =>
    `<button class="gs-card ${cls}" data-act="${act}" data-id="${id}" aria-pressed="${on}">${pic}<b>${esc(name)}</b><em>${note}</em></button>`;
  const chips = (list, cur, act) => `<div class="gs-chips" role="group">${list.map(([k, n]) => `<button data-act="${act}" data-id="${k}" aria-pressed="${k === cur}">${esc(n)}</button>`).join('')}</div>`;
  const info = (title, text, btns = '') => `<div class="gs-info" aria-live="polite"><p><b>${esc(title)}</b><span>${text}</span></p>${btns ? `<div class="gs-info-b">${btns}</div>` : ''}</div>`;
  const btn = (act, label, main = false, id = '') => `<button class="${main ? 'btn-primary' : 'btn-ghost'}" data-act="${act}" data-id="${id}">${label}</button>`;
  const notes = n => `<i class="gs-n" aria-hidden="true">♪</i>${n}`;

  /* ---------- おみせ ---------- */
  function shelves() {
    const day = ctx.day();
    const gifts = SH.ITEMS.filter(i => i.price === 'gift' && SH.inSeason(i.season, day));
    return SH.ITEMS.filter(i => SH.shopItems(day).includes(i) || gifts.includes(i));
  }
  function shopHtml() {
    const all = shelves(), day = ctx.day(), own = ctx.own(), bal = ctx.notes(), stageN = ctx.home();
    const cats = [['wear', 'きせかえ'], ['deco', '庭'], ['room', '家の中'], ['home', 'おうち']];
    if (!cats.some(c => c[0] === cat)) cat = cats[0][0];
    let shelf, subs = '';
    const grid = list => `<div class="gs-grid">${list.join('')}</div>`;
    if (cat === 'home') {
      shelf = grid(SH.HOMES.map(h => card(h.id, `<span class="gs-th"><img src="${GD.itemSrc(h.id)}" alt="" draggable="false"></span>`, h.name,
        h.n === stageN ? 'いまのおうち' : h.n < stageN ? '建てたよ' : notes(h.price), { on: sel === h.id, cls: h.n <= stageN ? 'have' : '' })));
    } else {
      const kinds = cat === 'wear' ? SH.WEAR_SLOTS : Object.entries(SH.KIND_NAMES), catOf = i => (SH.isWear(i) ? 'wear' : SH.isRoom(i) ? 'room' : 'deco');
      const pool = all.filter(i => catOf(i) === cat);
      const have = kinds.filter(([k]) => pool.some(i => i.kind === k));
      if (!have.some(k => k[0] === sub)) sub = '';
      subs = chips([['', 'ぜんぶ'], ...have], sub, 'sub');
      const trying = Object.values(tryOn);
      const show = pool.filter(i => !sub || i.kind === sub), left = i => SH.seasonLeft(i.season, day);
      const until = i => { const d = left(i), [, m, dd] = SH.seasonEnd(i.season, day).split('-'); return `<span class="gs-until${d < 7 ? ' soon' : ''}">${d ? `${+m}/${+dd}まで` : '今日まで'}</span>`; };
      const item = i => card(i.id, thumb(i) + (i.season && !own.has(i.id) ? until(i) : ''), i.name,
        own.has(i.id) ? (i.price === 'gift' ? 'もらったよ' : '持っているよ') : i.price === 'gift' ? 'おくり物' : notes(i.price),
        { on: sel === i.id || trying.includes(i.id), cls: (own.has(i.id) ? 'have' : '') + (typeof i.price === 'number' && i.price > bal && !own.has(i.id) ? ' far' : '') });
      // 季節限定（早く終わる物から）を上、いつでも買える物を下に
      const limited = show.filter(i => i.season).sort((a, b) => left(a) - left(b)), always = show.filter(i => !i.season);
      // 服は、場所ごとに安い順（上下がつながった服は、上の服のあと）
      const slot = i => SH.WEAR_SLOTS.findIndex(([k]) => k === i.kind) + (SH.FULL.has(i.id) ? 0.5 : 0);
      if (cat === 'wear') always.sort((a, b) => slot(a) - slot(b) || a.price - b.price);
      const tier = (name, list) => (list.length ? `<h3 class="gs-shelf">${name}</h3>${grid(list.map(item))}` : '');
      shelf = tier('季節限定', limited) + tier('いつでも', always);
    }
    return `${chips(cats, cat, 'cat')}${subs}${shelf}`;
  }
  /* 試し置きの場所：絵でえらんだ所。まだなら、いま置いてある所か、あいている所 */
  function trySpot(id) {
    const g = items(), fit = fitSpots(id);
    const now = whereIs(id, g);
    return fit.includes(at) ? at : fit.includes(now) ? now : fit.find(sp => !g[sp]) || fit[0];
  }
  function shopStage() {
    const it = SH.ITEM[sel], hn = homeN(sel), bal = ctx.notes(), own = ctx.own(), wear = tryWear();
    const price = p => (bal >= p ? `<span class="gs-price">${notes(p)}</span>と交換できるよ` : `<span class="gs-price">${notes(p)}</span>あと${notes(p - bal)}で交換できるよ`);
    const buyB = p => (ask ? btn('no', 'やめる') + btn('buy', '交換する', true) : bal >= p ? btn('ask', '交換', true) : '');
    const askText = p => `${notes(p)}と交換する？<br>のこりは${notes(bal === Infinity ? '∞' : bal - p)}`;
    if (hn) {
      const h = SH.HOMES[hn - 1], now = ctx.home(), next = hn === now + 1;
      setStage(scene({ wear, home: hn, fresh: hn === now ? '' : 'home' }) + info(h.name,
        ask ? askText(h.price) : hn === now ? 'いまのおうちだよ' : hn < now ? 'もう建てたよ。いまは、もっと大きいおうち' : next ? `${RM.HOME_INSIDE[hn]}。${price(h.price)}` : `ひとつ前のおうちを建てると、${notes(h.price)}で建てられるよ`,
        next ? buyB(h.price) : ''));
      return;
    }
    if (it && SH.isWear(it) || !it && cat === 'wear') {
      const changed = Object.keys(tryOn).length > 0;
      const has = it && own.has(it.id), worn = it && ctx.wear()[it.kind] === it.id;
      setStage(room(wear) + (it ? info(it.name,
        (SH.FULL.has(it.id) && !ask ? '上下でひとつの服。' : '') + (ask ? askText(it.price) : worn ? 'いま、着ているよ' : has ? '持っているよ。着てみた姿だよ' : it.price === 'gift' ? 'この季節に来ると、もらえるよ' : price(it.price)),
        ask ? buyB(it.price) : (changed ? btn('reset', 'もとの服') : '') + (has ? (worn ? '' : btn('wear', '着る', true)) : typeof it.price === 'number' ? buyB(it.price) : ''))
        : info('試着', '服をおすと、着てみられるよ。試すだけなら、音符はへらないよ', changed ? btn('reset', 'もとの服') : '')));
      return;
    }
    if (it) {
      const sp = trySpot(it.id), g = items(), has = own.has(it.id), placed = whereIs(it.id, g) === sp, many = fitSpots(it.id).length > 1;
      const view = SH.placeAt(g, sp, it.id, place.fits), old = !placed && g[sp];
      const was = !old ? '' : Object.values(view).includes(old) ? `（「${esc(SH.ITEM[old].name)}」と入れかえ）` : `（「${esc(SH.ITEM[old].name)}」はしまうよ）`;
      const all = whole(sp), over = all ? '' : marks(view, { pick: it.id, on: sp, extra: many ? '<p class="gs-hint">絵の印をおすと、置く場所をえらべるよ</p>' : '' });
      const fitRooms = SH.isRoom(it) ? rooms().filter(r => RM.roomPlace(r.id, ctx.home()).spots.some(([q]) => RM.roomFits(q, it.id))) : [];
      setStage(scene({ wear, items: view, fresh: sp, over }) + (fitRooms.length > 1 ? placeChips(fitRooms.map(r => [r.id, r.name])) : '') + info(it.name,
        ask ? askText(it.price) : placed ? (all ? 'いま、この部屋に使っているよ' : `いま、「${spotName(sp)}」に置いてあるよ`) : `${all ? `「${place.name}」に使った所` : `「${spotName(sp)}」に置いた所`}${was}。${has ? '持っているよ' : it.price === 'gift' ? 'この季節に来ると、もらえるよ' : price(it.price)}`,
        ask ? buyB(it.price) : (has ? (placed ? '' : btn('put', all ? 'この部屋に使う' : 'ここに置く', true)) : typeof it.price === 'number' ? buyB(it.price) : '')));
      return;
    }
    setStage(scene({ wear }) + info('がちゃんのおみせ', '品をおすと、ここで試せるよ。試すだけなら、音符はへらないよ'));
  }

  /* ---------- きせかえ ---------- */
  function wearStage() {
    const w = ctx.wear();
    setStage(room(w));
  }
  function wearHtml() {
    const own = ctx.own(), w = ctx.wear(), parts = usedParts();
    if (!parts.some(p => p[0] === part)) part = parts[0][0];
    const have = SH.ITEMS.filter(i => i.kind === part && own.has(i.id));
    return `<div class="gs-parts" role="group">${parts.map(([k, n]) => `<button data-act="part" data-id="${k}" aria-pressed="${k === part}"><span class="gs-part-pic">${w[k] ? thumb(SH.ITEM[w[k]]) : ''}</span>${n}</button>`).join('')}</div>
      <p class="gs-tip">${have.length ? (w[part] ? '着ている物をもう一度おすと、はずせるよ' : part === 'P' && SH.FULL.has(w.T) ? `はくと、「${esc(SH.ITEM[w.T].name)}」はぬぐよ` : 'おすと、すぐ着るよ') : 'ここにつける物は、まだ持っていないよ'}</p>
      <div class="gs-grid">${have.map(i => card(i.id, thumb(i), i.name, w[part] === i.id ? '着ているよ' : SH.FULL.has(i.id) ? '上と下でひとつ' : '', { on: w[part] === i.id })).join('')}${shopCard()}</div>`;
  }
  const shopCard = () => card('', '<span class="gs-th gs-th-shop" aria-hidden="true">🛍</span>', 'おみせで見る', '', { act: 'toshop', cls: 'to-shop' });

  /* ---------- もようがえ ---------- */
  function decoStage() {
    const g = items(), home = ctx.home(), on = hold ? whereIs(hold, g) : spot;
    const up = !hold && place.homeTop && home < SH.HOMES.length ? `<button class="gs-homeup" data-act="homeup" data-id="" style="top:${GD.pct(place.homeTop(home), place.size[1])}">おうちを大きく ›</button>` : '';
    setStage(scene({ over: marks(g, { pick: hold, on, extra: up }), fresh: on, marked: true }));
  }
  function decoHtml() {
    const own = ctx.own(), g = items();
    const kinds = [...new Set(place.spots.flatMap(s => s[1]))];
    const mine = SH.ITEMS.filter(i => kinds.includes(i.kind) && own.has(i.id));
    const note = i => { const sp = whereIs(i.id, g); return whole(sp) ? '使っているよ' : sp ? `「${esc(spotName(sp))}」に` : 'しまってある'; };
    const go = placeChips([['garden', '🌷 庭'], ...rooms().map(r => [r.id, r.name]), ...(ctx.home() < SH.HOMES.length ? [['+', '＋ おうちを大きく']] : [])]);
    if (spot) {
      const [, ks, name] = place.spots.find(s => s[0] === spot), fit = mine.filter(i => ks.includes(i.kind));
      const kn = ks.map(k => SH.KIND_NAMES[k]).join('・');
      return `${go}<div class="gs-head"><b>「${esc(name)}」に置く物</b><span>${fit.length ? `${kn}を置けるよ` : `ここには${kn}を置けるよ。まだ持っていないよ`}</span></div>
        <div class="gs-grid">${g[spot] ? card('', '<span class="gs-th gs-th-shop" aria-hidden="true">∅</span>', 'なにも置かない', '', { act: 'set' }) : ''}
          ${fit.map(i => card(i.id, thumb(i), i.name, g[spot] === i.id ? 'ここにあるよ' : note(i), { on: g[spot] === i.id, act: 'set' })).join('')}${shopCard()}</div>
        <div class="gs-row">${g[spot] && fitSpots(g[spot]).length > 1 ? btn('move', 'ほかの場所へうつす') : ''}${btn('unspot', '物をぜんぶ見る')}</div>`;
    }
    const it = SH.ITEM[hold], sp = hold && whereIs(hold, g);
    const head = !it ? '<div class="gs-head"><b>絵の印をおすと、そこに置く物をえらべるよ</b><span>下の物をおして、置く場所をえらんでもいいよ</span></div>'
      : `<div class="gs-head gs-hold"><div><b>${esc(it.name)}</b><span>${!sp ? '絵の印をおすと、置けるよ' : !place.spots.some(q => q[0] === sp) ? `いまは「${esc(spotName(sp))}」。印をおすと、ここにうつせるよ` : fitSpots(hold).length > 1 ? '絵の印をおすと、うつせるよ' : `「${esc(spotName(sp))}」に置いてあるよ`}</span></div>${sp ? btn('away', '片づける') : ''}${btn('unhold', 'えらび直す')}</div>`;
    // 物がふえたら、種類でしぼりこめるように
    const have = kinds.filter(k => mine.some(i => i.kind === k));
    if (!have.includes(kind)) kind = '';
    const pick = mine.length > 8 && have.length > 1 ? chips([['', 'ぜんぶ'], ...have.map(k => [k, SH.KIND_NAMES[k]])], kind, 'kind') : '';
    if (!pick) kind = '';
    return `${go}${head}${pick}<div class="gs-grid">${mine.filter(i => !kind || i.kind === kind).map(i => card(i.id, thumb(i), i.name, note(i), { on: hold === i.id || whole(whereIs(i.id, g)), act: 'hold', cls: whereIs(i.id, g) ? '' : 'away' })).join('')}${shopCard()}</div>`;
  }

  /* ---------- 書きこみ ---------- */
  function setWear(k, id) {
    ctx.settings().wear = SH.dressUp(ctx.wear(), k, id);
    ctx.save();
  }
  function putAt(sp, id, g = items()) {
    ctx.settings()[place.key] = SH.placeAt(g, sp, id, place.fits);
    ctx.save();
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* もようがえは、庭と部屋を行き来できるので、両方をおぼえておいて、いっしょにもどす */
  const rawOf = t => { const s = ctx.settings(); return clone(t === 'wear' ? { wear: s.wear } : { garden: s.garden, room: s.room }); };
  const nowState = () => (tab === 'wear' ? ctx.wear() : { garden: GD.PLACES.garden.of(ctx.settings(), ctx.own()), room: RM.roomOf(ctx.settings(), ctx.own()) });
  function undo() {
    if (!same(nowState(), before.view)) { Object.assign(ctx.settings(), clone(before.raw)); ctx.save(); }
    before = null;
    ctx.close();
  }

  /* ---------- 描く ---------- */
  function render() {
    if (!$('#gcStatusOverlay').classList.contains('on')) return;
    document.querySelectorAll('#gsTabs button').forEach(b => { b.classList.toggle('on', b.dataset.v === tab); b.setAttribute('aria-pressed', b.dataset.v === tab); });
    const bal = ctx.notes();
    $('#gsNotesNum').textContent = bal === Infinity ? '∞' : bal;
    panel.dataset.tab = tab;
    const editing = tab === 'wear' || tab === 'garden';
    stage.hidden = tab === 'status';
    foot.hidden = !editing;
    const y = body.scrollTop, html = tab === 'shop' ? shopHtml() : tab === 'wear' ? wearHtml() : tab === 'garden' ? decoHtml() : ctx.status();
    body.innerHTML = html;
    body.scrollTop = y;
    // よこに長いえらびボタンは、えらんだ所が見えるように送る
    for (const c of body.querySelectorAll('.gs-chips')) { const b = c.querySelector('[aria-pressed="true"]'); if (b && c.scrollWidth > c.clientWidth) c.scrollLeft = b.offsetLeft - c.offsetLeft - (c.clientWidth - b.offsetWidth) / 2; }
    if (tab === 'shop') shopStage(); else if (tab === 'wear') wearStage(); else if (tab === 'garden') decoStage();
    if (editing) foot.innerHTML = btn('undo', askUndo ? 'ぜんぶ元にもどす？' : tab === 'wear' ? '着がえずにもどる' : 'かえずにもどる') + btn('done', 'できた', true);
    fitThumbs(body); fitThumbs(stage);
  }
  function go(t) {
    const deco = tab === 'garden', inRoom = deco ? place.id : ctx.where();
    tab = t;
    sel = ''; tryOn = {}; at = ''; ask = false; spot = ''; hold = ''; askUndo = false; stageKey = '';
    kind = '';
    setPlace(t === 'garden' ? ctx.where() : 'garden');
    if (ctx.where()) lastRoom = ctx.where();
    if (t === 'shop') {   // 最初に出るたな：もようがえから来たら、その場所の物。部屋にいるなら家具。ほかは、きせかえ
      cat = inRoom ? 'room' : deco ? 'deco' : 'wear';
      sub = '';
      if (inRoom) setPlace(inRoom);
    }
    before = t === 'wear' || t === 'garden' ? { raw: rawOf(t), view: clone(nowState()) } : null;
    if (t === 'wear') part = (usedParts().find(([k]) => ctx.wear()[k]) || usedParts()[0])[0];
    render();
    body.scrollTop = 0;
  }
  const hop = () => { const f = stage.querySelector('.gs-big-fig'); if (f) { f.classList.remove('hop'); void f.offsetWidth; f.classList.add('hop'); } };
  function toShop(c, s = '', pick = '') { const from = place.id; go('shop'); cat = c; sub = s; sel = pick; if (c === 'room') setPlace(from || lastRoom); render(); }

  function buyNow() {
    const hn = homeN(sel), it = SH.ITEM[sel];
    ask = false;
    if (ctx.dev()) { ctx.toast('開発者モードでは、全部持っている扱いです'); return render(); }
    const st = ctx.settings();
    if (hn) {
      const err = SH.buyHome(st, hn, { balance: ctx.notes(), stage: ctx.home() });
      if (err) { ctx.toast(err); return render(); }
      ctx.save(); render(); ctx.bought(SH.HOMES[hn - 1]);   // 部屋の形は、つぎに setPlace した時に新しくなる
      return;
    }
    // 試していたとおりに、着る・えらんだ場所に置く
    const sp = SH.isWear(it) ? '' : trySpot(it.id), g = items();   // 並びは、買う前のもの（買うと、おまかせの並びが変わることがある）
    const err = SH.buy(st, it.id, { balance: ctx.notes(), owned: ctx.own(), day: ctx.day() });
    if (err) { ctx.toast(err); return render(); }
    if (SH.isWear(it)) { delete tryOn[it.kind]; setWear(it.kind, it.id); } else putAt(sp, it.id, g);
    at = '';
    render(); hop(); ctx.bought(it);
  }

  const acts = {
    /* おみせ */
    cat(id) { cat = id; sub = ''; ask = false; at = ''; sel = id === 'home' && ctx.home() < SH.HOMES.length ? SH.HOMES[ctx.home()].id : ''; if (id !== 'wear') tryOn = {}; setPlace(id === 'room' ? place.id || lastRoom : 'garden'); body.scrollTop = 0; },
    sub(id) { sub = id; },
    pick(id) {
      if (tab === 'wear') { const w = ctx.wear(); setWear(part, w[part] === id ? '' : id); render(); if (w[part] !== id) hop(); return true; }
      const it = SH.ITEM[id];
      ask = false; at = '';
      if (it && SH.isWear(it)) {
        if (sel === id && tryOn[it.kind] === id) { delete tryOn[it.kind]; sel = ''; return; }   // もう一度おすと、もとの服にもどる
        sel = id;
        const c = SH.clashOf(tryWear(), it.kind, id);
        delete tryOn[it.kind];                                     // 入れ直して、いちばん新しくする
        if (c) delete tryOn[c];
        if (ctx.wear()[it.kind] !== id || SH.clashOf(ctx.wear(), it.kind, id)) tryOn[it.kind] = id;
        render(); hop(); return true;
      }
      sel = sel === id ? '' : id;
      if (sel && it) placeFor(it);
    },
    /* 庭と部屋をうつる（もようがえと、おみせのためし置き） */
    place(id) {
      if (id === '+') { toShop('home', '', SH.HOMES[ctx.home()].id); return true; }
      setPlace(id); at = ''; ask = false; spot = ''; hold = ''; kind = '';
    },
    kind(id) { kind = id; },
    ask() { ask = true; },
    no() { ask = false; },
    buy() { buyNow(); return true; },
    reset() { tryOn = {}; sel = ''; ask = false; },
    wear() { const it = SH.ITEM[sel]; delete tryOn[it.kind]; setWear(it.kind, it.id); render(); hop(); return true; },
    put() { putAt(trySpot(sel), sel); at = ''; },
    /* きせかえ・もようがえ */
    part(id) { part = id; body.scrollTop = 0; },
    toshop() {
      if (tab === 'wear') return toShop('wear', part), true;
      return toShop(place.id ? 'room' : 'deco', spot ? place.spots.find(s => s[0] === spot)[1][0] : kind), true;
    },
    homeup() { toShop('home', '', SH.HOMES[ctx.home()].id); return true; },
    spot(id) {
      if (tab === 'shop') { at = id; ask = false; return; }
      if (hold) { putAt(id, hold, base); return; }   // えらぶ前の並びから置き直すので、いくつ試しても、ほかの物はずれない
      spot = spot === id ? '' : id;
      body.scrollTop = 0;
    },
    unspot() { spot = ''; },
    set(id) { const g = items(); putAt(spot, g[spot] === id ? '' : id); },
    hold(id) {
      const all = fitSpots(id).find(whole);
      if (all) { hold = ''; putAt(all, items()[all] === id ? '' : id); return; }   // かべ紙とゆか：おすとすぐかわり、もう一度おすと、はじめの物にもどる
      hold = hold === id ? '' : id; spot = ''; base = items();
    },
    move() { hold = items()[spot]; spot = ''; base = items(); body.scrollTop = 0; },
    unhold() { hold = ''; },
    away() { putAt(whereIs(hold), ''); hold = ''; },
    undo() {
      if (tab === 'garden' && !askUndo && !same(nowState(), before.view)) { askUndo = true; return; }
      undo(); return true;
    },
    done() { before = null; ctx.close(); return true; },
  };
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) { const sp = spotAt(e); if (sp) { askUndo = false; acts.spot(sp); render(); } return; }
    if (b.disabled) return;
    if (b.dataset.act !== 'undo') askUndo = false;
    if (!acts[b.dataset.act](b.dataset.id)) render();
  });
  $('#gsTabs').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) go(b.dataset.v); });
  /* 「できた」を押さずに、下のメニューや「戻る」で出た時：変えた分はもう書いてあるので、残っていることを知らせる */
  function leave() {
    const changed = before && !same(nowState(), before.view);
    before = null;
    return !changed ? '' : tab === 'wear' ? '着がえは、そのまま残っています' : 'もようがえは、そのまま残っています';
  }
  return { open: t => { tab = ''; go(t); }, render, leave };
}
