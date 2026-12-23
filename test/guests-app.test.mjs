import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { GUEST_FROM } from '../js/guests.js';
import { GUESTS } from '../js/guests-data.js';

/* 本物の index.html の上で、庭のお客さんと図鑑を動かしてみる */
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: 'https://example.com/' });
globalThis.document = dom.window.document;
globalThis.window = { scrollBy() {} };
globalThis.matchMedia = () => ({ matches: true });
dom.window.HTMLElement.prototype.scrollIntoView = () => {};
const { createGuests } = await import('../js/guests-app.js');
const { placeOf, POOL } = await import('../js/guests-ui.js');
const uiSrc = fs.readFileSync(new URL('../js/guests-ui.js', import.meta.url), 'utf8');
const { GUEST_ART } = await import('.' + uiSrc.match(/from '(\.\/guest-art-data\.js[^']*)'/)[1].replace('./', './js/'));   // 画面と同じ物（?v= つき）
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const click = el => { assert.ok(el, '押す物がない'); el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })); };

let dev = false, room = false, home = true, saves = 0, shown = 0, wait = true; const said = [], tones = [], settings = { led: {} };
const [y, m, d] = GUEST_FROM.split('-').map(Number);
let answers = Array.from({ length: 6 }, (_, i) => ({ id: 'x' + i, t: new Date(y, m - 1, d, 12, 0, i * 4).getTime(), d: GUEST_FROM, c: 'ear', ok: false, ms: 1500 }));   // おつかいは、まだできていない
const garden = { tree: 'tree' };
const G = createGuests({ settings: () => settings, answers: () => answers, day: () => GUEST_FROM, dev: () => dev, save: () => saves++, garden: () => garden, home: () => 1, streakAt: () => 1, inRoom: () => room, onHome: () => home, wait: () => wait,
  show: () => shown++, figure: () => '<span class="gf"></span>', tone: n => tones.push(n), arrived: n => said.push(n), party() {}, onNotes() {} });

test('10問までは、あと何問かを見せる', () => {
  G.paint(); assert.equal(G.check(), false);
  assert.ok($('#btnGuests').textContent.includes('あと4問')); assert.equal($$('.gv').length, 0);
});
test('10問で来て、窓が出て、庭にいて、話せる。同期の途中や練習中は待つ', () => {
  answers = [...answers, ...Array.from({ length: 4 }, (_, i) => ({ ...answers[0], id: 'y' + i, t: answers[5].t + 4000 * (i + 1) }))];
  assert.equal(G.check(), false); wait = false; home = false; assert.equal(G.check(), false); home = true;
  assert.equal(G.check(), true);
  assert.equal($('#gvPopOverlay').hidden, false); assert.equal(saves, 1);
  assert.equal(G.check(), false);
  assert.equal($$('.gv').length, 1); assert.ok($('#btnGuests').textContent.includes('遊びに来ているよ'));
  click($('.gv')); assert.equal($('.gv-say').hidden, false); assert.ok($('.gv-say').textContent.length > 2);
});
test('図鑑：会った子は名前、まだの子は手がかり', () => {
  click($('#btnGvBook')); assert.equal($('#gvPopOverlay').hidden, true); assert.equal(shown, 1);
  assert.equal($$('.gv-card').length, POOL.length); assert.equal($$('.gv-card.met').length, 1);
  assert.ok($('.gv-detail h4'));
  click($('.gv-card.yet')); assert.ok($('.gv-hint')); assert.equal($$('.gv-detail').length, 1);
  click($('.gv-card.yet')); assert.equal($('.gv-detail'), null);
});
test('家の中では、庭のお客さんを出さない', () => {
  room = true; G.paint(); assert.equal($$('.gv').length, 0); assert.equal($('#btnGuests').hidden, true);
  room = false; G.paint(); assert.equal($$('.gv').length, 1);
});
test('開発者モードは全員見えて、記録は変えない', () => {
  const was = JSON.stringify(settings); dev = true;
  assert.equal(G.check(), false); G.open(); assert.equal($$('.gv-card.yet').length, 0);
  assert.equal(JSON.stringify(settings), was); dev = false;
});
test('庭の場所：3人まで、絵の中に入り、重ならない', () => {
  for (const g of GUESTS) if (g.big && !GUEST_ART[g.id]) GUEST_ART[g.id] = [330, 360];   // 主役の絵がそろった時も見ておく
  const ids = GUESTS.map(g => g.id);
  for (const g of [{}, garden]) for (const a of ids) for (const b of ids) for (const c of ['kitsune', 'kotori', 'kaeru', 'chou']) {
    const l = placeOf([...new Set([a, b, c])], g);
    assert.ok(l.length <= 3);
    for (const p of l) assert.ok(p.x >= 0 && p.x + p.w <= 1200 && p.y >= 100 && p.y + p.h <= 900, `${p.id} ${p.x} ${p.y}`);
    l.forEach((p, i) => l.slice(i + 1).forEach(q => assert.ok(p.x + p.w <= q.x + 8 || q.x + q.w <= p.x + 8 || p.y + p.h <= q.y + 8 || q.y + q.h <= p.y + 8, `${p.id}と${q.id}`)));
  }
});
