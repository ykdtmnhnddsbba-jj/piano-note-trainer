/* 発表会の画面の動き（recital-app.js）だけを、本物の index.html の上で動かす。弾くところは、答えの記録を足して代わりにする */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import * as R from '../js/recital.js';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const w = new JSDOM(html, { url: 'https://example.com/' }).window;
globalThis.document = w.document;
const { createRecitals } = await import('../js/recital-app.js');
const $ = s => document.querySelector(s), click = el => { assert.ok(el, '押す物がない'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const NS = ['E4', 'F4', 'G4', 'A4', 'B4', 'C5'], NOW = Date.parse('2026-12-26T13:00:00');
const list = Array.from({ length: 40 }, (_, i) => ({ id: `a${i}`, t: NOW - 3 * 864e5 + i, d: '2026-12-23', c: 'treble', n: NS[i % 6], ok: i % 6 > 0, ms: 1500 }));
let s = { recitals: null, led: {} }, dev = false, saves = 0, page = ''; const started = [];
const A = createRecitals({ settings: () => s, answers: () => list, day: () => '2026-12-26', dev: () => dev, wear: () => ({ H: 'cap' }), figure: () => '<span class="gf f-smile"></span>', show: id => { page = id; }, name: () => '<i>', style: () => 'solfege', fallback: () => [],
  piano: { play: async () => {}, stopAll() {}, unlock() {} }, reduced: () => true, party() {}, done() {}, save: () => saves++, choose: (what, fn) => fn(), start: (p, run) => started.push(p) });
function act(name, key) { const b = document.createElement('button'); b.dataset.rc = name; b.dataset.key = key; document.body.append(b); click(b); b.remove(); }
function play(name, key) {
  act(name, key); assert.equal(page, 'rcStage'); click($('#rcCap [data-rc="play"]'));
  const p = started.pop(), ids = p.questions.flatMap(q => q.parts).map((x, i) => { const id = `p${list.length}`; list.push({ id, t: NOW + i, d: '2026-12-26', c: x.src.clef, n: x.src.key.split(':')[1], ok: i > 1, ms: 1200, rc: key }); return id; });
  A.finish(new Set(ids)); A.stop();
}

test('はじめは賞状がなく、開いている会には「ステージに出る」、開いていない会には「リハーサル」', () => {
  A.render(); A.renderHome();
  assert.match($('#rcBody').textContent, /ここに賞状がならびます/); assert.match($('#rcHome').textContent, /開いています.*週の会は12\/29まで/);
  assert.equal($('[data-rc="go"]').dataset.key, 'w:2026-12-21'); assert.equal($('[data-rc="rehearse"]').dataset.key, 'm:2026-12');
});
test('さいごまで弾くと、賞状と音符が1回だけ残る。リハーサルとアンコールでは、記録も音符も変わらない', () => {
  play('rehearse', 'm:2026-12'); assert.equal(s.recitals, null); assert.deepEqual(s.led, {}); assert.match($('#rcCap').textContent, /本番は1月1日/);
  play('go', 'w:2026-12-21');
  const r = s.recitals['w:2026-12-21']; assert.deepEqual(Object.keys(s.recitals), ['w:2026-12-21']); assert.deepEqual([r.n, r.ok, r.wear.H], [10, 8, 'cap']); assert.ok(r.gain.length >= 1);
  assert.deepEqual(s.led, { 'a:rc:w:2026-12-21': R.REWARD.w });
  click($('#rcCap [data-rc="getcert"]')); assert.equal(page, 'certOverlay'); assert.match($('#certBody').textContent, /週の発表会.*♪\+50/s);
  const first = JSON.stringify(s); play('encore', 'w:2026-12-21'); assert.equal(JSON.stringify(s), first); assert.equal(saves, 1);
  A.render(); A.renderHome(); assert.equal(document.querySelectorAll('.rc-tile').length, 1); assert.ok($('[data-rc="encore"]')); assert.match($('#rcHome').textContent, /賞状 1枚/);
});
test('ほかの端末から届いた記録の文字は、HTML として読まない', () => {
  s = { recitals: { 'w:2026-12-14': { d: '2026-12-19', t: 5, title: ['<img src=x>'], seq: 'C4 E4', gain: ['<img src=x>'], n: 10, ok: 9, wear: {} }, 'm:2026-11': { t: 1 } }, led: {} };
  A.render(); assert.equal(document.querySelectorAll('.rc-tile').length, 2); assert.equal($('.ct-gain img, .ct-piece img, .ct-name i'), null);
  act('cert', 'm:2026-11'); assert.match($('#certBody').textContent, /賞状/);
});
test('開発者モードでは見本がならび、記録は変わらない', () => {
  s = { recitals: null, led: {} }; dev = true; A.render(); assert.equal(document.querySelectorAll('.rc-tile.m').length, 12);
  play('go', 'w:2026-12-21'); assert.equal(s.recitals, null); assert.deepEqual(s.led, {}); dev = false;
});
