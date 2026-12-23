/* 本物の index.html と app.js で、発表会を通して動かす（開演 → 弾く → 拍手 → 賞状 → アルバム） */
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
test('賞状は、記録があればアルバムから何度でも開けて、もどるとアルバムへ', async () => {
  const { createRecitals } = await import('../js/recital-app.js');
  assert.equal(typeof createRecitals, 'function');
  const s = { recitals: { 'w:2026-12-14': { d: '2026-12-19', t: 5, title: ['<b>x</b>'], seq: 'C4 E4', gain: ['<img src=x>'], n: 10, ok: 9, wear: {} } }, led: {} }, shown = [];
  const A = createRecitals({ settings: () => s, answers, day: () => '2026-12-26', dev: () => false, wear: () => ({}), figure: () => '', show: id => shown.push(id), name: () => '<i>', style: () => 'solfege', fallback: () => [], piano: {}, reduced: () => true });
  A.render(); assert.equal(document.querySelectorAll('.rc-tile').length, 1); assert.equal($('#rcBody .ct-gain img'), null, '記録の文字は、HTML として読まない');
});
test('さいごまで弾くと、賞状と音符が1回だけ残る。アンコールやリハーサルでは増えない', async () => {
  const { createRecitals } = await import('../js/recital-app.js'), R = await import('../js/recital.js');
  const s = { recitals: null, led: {} }, list = answers(), pl = []; let saves = 0;
  const A = createRecitals({ settings: () => s, answers: () => list, day: () => '2026-12-26', dev: () => false, wear: () => ({ H: 'cap' }), figure: () => '<span class="gf f-smile"></span>', show: () => {}, name: () => '', style: () => 'solfege', fallback: () => [], piano: { play: async () => {}, stopAll() {}, unlock() {} }, reduced: () => true, party() {}, done() {}, save: () => saves++, choose: (t, fn) => fn(), start: (p, r) => pl.push([p, r]) });
  const play = async (key, act) => {
    A.render(); const b = document.createElement('button'); b.dataset.rc = act; b.dataset.key = key; document.body.append(b); b.click(); b.remove();
    click('#rcCap [data-rc="play"]'); const [p] = pl.pop(), ids = p.questions.flatMap(q => q.parts).map((x, i) => { const a = { id: `p${list.length}-${i}`, t: NOW + i, d: '2026-12-26', c: x.clef, n: x.key.split(':')[1], ok: i > 1, ms: 1200, rc: key }; list.push(a); return a.id; });
    A.finish(new Set(ids)); A.stop();
  };
  await play('m:2026-12', 'rehearse'); assert.equal(s.recitals, null); assert.deepEqual(s.led, {});
  await play('w:2026-12-21', 'go'); assert.deepEqual(Object.keys(s.recitals), ['w:2026-12-21']); assert.equal(s.led['a:rc:w:2026-12-21'], R.REWARD.w); assert.deepEqual(s.recitals['w:2026-12-21'].wear, { H: 'cap' }); assert.equal(s.recitals['w:2026-12-21'].ok, 8);
  const first = JSON.stringify(s); await play('w:2026-12-21', 'encore'); assert.equal(JSON.stringify(s), first); assert.equal(saves, 1);
});
test('ここまで、本物の設定に発表会のごほうびは入っていない', () => { assert.equal(rcRows().length, 0); assert.ok(!settings().recitals); });
