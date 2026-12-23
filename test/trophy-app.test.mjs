import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { settle, balance } from '../js/notes.js';

/* 本物の index.html の上で、実績の画面を動かしてみる */
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: 'https://example.com/' });
globalThis.document = dom.window.document;
globalThis.matchMedia = () => ({ matches: true });
dom.window.HTMLElement.prototype.scrollIntoView = () => {};
const { createTrophies } = await import('../js/trophy-app.js');
const $ = s => document.querySelector(s);
const click = el => { assert.ok(el, '押す物がない'); el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })); };

let dev = false, saves = 0;
const settings = { trophies: null, vis: ['2026-12-01'] };
const answers = Array.from({ length: 30 }, (_, i) => { const t = new Date(2026, 11, 1, 12, 0, i * 4).getTime(); return { id: `${t.toString(36)}-abcdef-${i}`, t, d: '2026-12-01', m: 'see', l: 'single', c: 'treble', n: 'E4', a: 2, ok: true, ms: 1500, i: 'tap', lv: 'beginner' }; });
const T = createTrophies({ settings: () => settings, answers: () => answers, day: () => '2026-12-01', dev: () => dev, save: () => saves++, counts: () => ({ vis: settings.vis, level: 1 }), figure: () => '<span class="gf"></span>', onHome: () => true, wait: () => false, party() {}, onNotes() {} });

test('取ったらお知らせが出て、記録と通帳に1回だけ書く', () => {
  assert.equal(T.check(), true);
  assert.equal($('#trAwardOverlay').hidden, false);
  assert.ok(settings.trophies.don.length === 1 && settings.led['a:tr:don:1'] === 20 && saves === 1);
  const n = balance(settings.led);
  assert.equal(T.check(), false);          // お知らせが開いているあいだ
  $('#trAwardOverlay').hidden = true;
  assert.equal(T.check(), false);
  assert.equal(balance(settings.led), n);
  settings.led = settle(settings.led, { answers, vis: settings.vis, day: '2026-12-01' });
  assert.ok(balance(settings.led) > n);
});
test('部屋を見る・切りかえ・くわしく・一覧', () => {
  $('#trAwardOverlay').hidden = false;
  click($('#btnTrRoom'));
  assert.equal($('#trophyOverlay').hidden, false);
  assert.equal($('#trAwardOverlay').hidden, true);
  assert.ok(document.querySelector('.tr-new'));
  click($('[data-room="r"]')); assert.ok($('.tr-name').textContent.includes('赤'));
  click($('[data-tr="don"]')); assert.ok($('.tr-detail').textContent.includes('まぐろ丼'));
  click($('#trTabs [data-v="list"]')); assert.equal(document.querySelectorAll('.tr-row').length, 3 + 64);
  click($('[data-go="piano-b"]')); assert.ok($('.tr-name').textContent.includes('青'));
});
test('開発者モードは全部見えて、記録は変えない', () => {
  $('#trophyOverlay').hidden = true;
  const before = JSON.stringify(settings); dev = true;
  assert.equal(T.check(), false);
  T.open({ to: 'v' }); assert.equal(document.querySelectorAll('.tr-room .tr-yet').length, 0);
  assert.equal(JSON.stringify(settings), before); dev = false;
});
