/* 本物の index.html と app.js で、発表会の入口と開演の画面を動かす。弾いたあとの記録と賞状は recital-ui.test.mjs で見る */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const NOW = Date.parse('2026-12-26T13:00:00');   // 土曜。週の会だけが開いている
const Real = Date, off = NOW - Real.now();
globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [Real.now() + off])); } static now() { return Real.now() + off; } };
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: 'https://example.com/?debug', pretendToBeVisual: true }), w = dom.window;
w.matchMedia = () => ({ matches: true }); w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
for (const k of ['document', 'localStorage', 'location', 'history', 'getComputedStyle', 'matchMedia', 'Image', 'Event', 'Blob', 'FileReader', 'requestAnimationFrame']) globalThis[k] = k === 'getComputedStyle' || k === 'requestAnimationFrame' ? w[k].bind(w) : w[k];
globalThis.window = w; Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true });
w.document.fonts = { load: async () => {}, ready: Promise.resolve() };
w.VexFlow = {};   // 楽譜の絵は render.test.mjs で見る。ここでは描かない
const t0 = NOW - 3 * 864e5;
localStorage.setItem('pnt_answers_v1', JSON.stringify(Array.from({ length: 40 }, (_, i) => ({ id: `${(t0 + i * 3000).toString(36)}-abcdef-${i}`, t: t0 + i * 3000, d: '2026-12-23', m: 'see', l: 'single', c: 'treble', n: ['E4', 'F4', 'G4', 'A4', 'B4', 'C5'][i % 6], a: 2, ok: i % 6 > 0, ms: 1500, i: 'tap', lv: 'beginner' }))));
localStorage.setItem('pnt_settings_v1', JSON.stringify({ mode: 'hear', playAfter: false, vis: ['2026-12-26'], dailyLetterDay: '2026-12-26' }));
process.on('unhandledRejection', () => {});   // 楽譜を描けない環境の分
await import('../js/app.js');

const $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
const click = s => { const el = $(s); assert.ok(el, `ない：${s}`); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const on = () => $('.screen.on').id, settings = () => JSON.parse(localStorage.getItem('pnt_settings_v1')), answers = () => JSON.parse(localStorage.getItem('pnt_answers_v1'));
const rcRows = () => Object.entries(settings().led || {}).filter(([k]) => k.startsWith('a:rc:'));

test('ホームの入口から、開いている会とリハーサルが選べる', () => {
  assert.match($('#rcHome').textContent, /発表会が開いています.*12\/29/);
  click('#rcHome'); assert.equal(on(), 'recitalOverlay');
  assert.ok($('[data-rc="go"][data-key="w:2026-12-21"]')); assert.ok($('[data-rc="rehearse"][data-key="m:2026-12"]'));
  assert.match($('#rcBody').textContent, /ここに賞状がならびます/);
});
test('開演の画面では下のメニューを出さず、「戻る」でホームへ', async () => {
  click('[data-rc="go"]'); assert.equal(on(), 'inputOverlay'); click('#btnGo');
  assert.equal(on(), 'rcStage'); assert.equal($('#menu').hidden, true); assert.match($('#rcCap').textContent, /週の発表会.*プログラム/);
  history.back(); await wait(80); assert.equal(on(), 'home');
});
test('ここまで、本物の設定に発表会のごほうびは入っていない', () => { assert.equal(rcRows().length, 0); assert.ok(!settings().recitals); });
