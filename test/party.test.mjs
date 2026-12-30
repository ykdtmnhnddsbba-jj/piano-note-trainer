/* お祝いの日の舞台：出る日・台本・曲（party.js）と、招待状から花火のあとまでの動き（party-app.js） */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import * as P from '../js/party.js';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
let w;
/* 前の回の動きが残らないように、毎回あたらしい画面で動かす */
function page() {
  w = new JSDOM(html, { url: 'https://example.com/', pretendToBeVisual: true }).window;
  Object.assign(globalThis, { document: w.document, window: w, localStorage: w.localStorage, Image: w.Image });
  w.HTMLCanvasElement.prototype.getContext = () => null;
}
page();
const { createParty } = await import('../js/party-app.js');
const real = setTimeout, nap = ms => new Promise(r => real(r, ms));
let clock = 0; Object.defineProperty(performance, 'now', { value: () => clock });
const $ = s => document.querySelector(s), press = a => { clock += 1000; const b = $(`#bdInvite:not([hidden]) [data-bd="${a}"], #bdStage [data-bd="${a}"]`); assert.ok(b, `押す物がない：${a}`); b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const until = async (f, what) => { for (let i = 0; i < 400; i++) { if (f()) return; await nap(5); } assert.fail('進まない：' + what + '／' + $('#bdCap').textContent); };

function make(o = {}) {
  page();
  const s = { day: '2026-12-31', dev: false, name: 'テスト', on: 'home', ready: true, notes: [], spoken: [], saved: [], closed: 0, ...o };
  class U { constructor(t) { this.text = t; } }
  w.SpeechSynthesisUtterance = U; w.speechSynthesis = { getVoices: () => [], cancel() {}, speak: u => { s.spoken.push(u.text); if (u.onend) real(u.onend, 1); } };
  s.party = createParty({ day: () => s.day, dev: () => s.dev, name: () => s.name, saveName: v => { s.saved.push(v); s.name = v; return v; }, figure: () => '<span class="gf f-smile"></span>', show: id => { const p = s.on; s.on = id; if (p === 'bdStage' && id !== p) s.party.stop(); }, on: () => s.on,
    piano: { play: async m => { s.notes.push(m); }, unlock() {}, stopAll() {}, preload: async () => {} }, volume: () => .8, reduced: () => true, ready: () => s.ready, closed: () => s.closed++ });
  return s;
}

test('出るのは、その日だけ。毎年くる', () => {
  assert.deepEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-12-31', '2027-11-30'].map(P.isPartyDay), [false, true, false, true, false]);
  for (const day of ['2026-12-30', '2027-01-01']) { const s = make({ day }); assert.equal(s.party.turn(), false); assert.equal(s.party.check(), false); s.party.renderHome(); assert.equal($('#bdHome').hidden, true); assert.equal($('#bdInvite').hidden, true); }
});
test('7人の音でドからシ。曲のどの音にも、弾く子がいて、7人みんなが弾く', () => {
  assert.equal(P.CAST.length, 7); assert.deepEqual(P.CAST.map(c => c.midi), [60, 62, 64, 65, 67, 69, 71]);
  assert.equal(new Set(P.SONG.map(([m]) => P.playerOf(m)?.id)).size, 7);
  assert.deepEqual(Object.keys(P.ENTER).sort(), P.CAST.slice(0, 6).map(c => c.id).sort()); assert.ok(P.CAST.every(c => P.WISHES[c.id].length >= 2));
  assert.ok(P.songLength() > 10000 && P.songLength() < 18000);
});
test('長い名前も1行に入る大きさ。漢字や英字の名前だけ、読みかたを決められる', () => {
  assert.ok(P.nameSize('あ'.repeat(20)) * 20 <= 86); assert.equal(P.nameSize('はな'), 19); assert.ok(P.plateSize('あ'.repeat(20)) * 20 <= 14);
  assert.deepEqual(['はな', 'ハナちゃん', '花', 'Hana'].map(P.needsYomi), [false, false, true, true]);
});
test('ボーナスなどの番のあいだは待ち、番が来たら招待状が出る。「あとで」のあとは、ホームの入口から見られる', () => {
  const s = make({ ready: false }); assert.equal(s.party.check(), true); assert.equal($('#bdInvite').hidden, true); assert.equal(s.party.turn(), true, '手紙やトロフィーは待つ');
  s.party.renderHome(); assert.equal($('#bdHome').hidden, true, '招待状より先に、ホームで知らせない');
  s.ready = true; s.party.check(); assert.equal($('#bdInvite').hidden, false); assert.match($('#bdInvite').textContent, /テストへ/); assert.equal($('#bdName'), null);
  press('later'); assert.equal($('#bdInvite').hidden, true); assert.equal(s.closed, 1); assert.equal(s.party.check(), false);
  assert.equal($('#bdHome').hidden, false); assert.match($('#bdHome').textContent, /テスト、お誕生日おめでとう/);
});
test('はじめから終わりまで：7人が出て、名前を呼び、ろうそくを消すと花火。見終わった年だけ覚える', async () => {
  const s = make({ name: '<b>花' }); globalThis.setTimeout = (f, ms, ...a) => real(f, ms / 100, ...a);
  try {
    s.party.check(); assert.equal($('#bdInviteTitle b'), null); $('#bdYomi').value = 'はな'; press('open'); assert.equal(s.on, 'bdStage');
    await until(() => $('[data-bd="blow"]'), 'ろうそく');
    assert.equal(document.querySelectorAll('.bd-act.in').length, 7); assert.equal(document.querySelectorAll('.bn.on').length, 8);
    assert.equal($('.bd-name b').textContent, '<b>花'); assert.equal($('.bd-plate').textContent, '<b>花'); assert.ok(s.spoken.includes('はな、お誕生日、おめでとう！'));
    assert.ok(P.SONG.every(([m]) => s.notes.includes(m))); assert.equal(JSON.parse(w.localStorage.getItem('pnt_party_v1')).seen, undefined, 'まだ見終わっていない');
    press('blow'); await until(() => $('#bdScene').classList.contains('free'), 'さいご');
    assert.equal(document.querySelectorAll('.bd-flame.lit').length, 0); assert.equal(JSON.parse(w.localStorage.getItem('pnt_party_v1')).seen, '2026');
    $('.bd-act[data-id="gachan"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); assert.match($('#bdCap').textContent, /がちゃん<b>花、だいすきだぞ/); assert.ok($('[data-bd="again"]'));
    press('home'); assert.equal(s.on, 'home'); assert.equal($('#bdScene').innerHTML, ''); assert.equal(s.party.check(), false);
    s.day = '2027-12-31'; const again = JSON.parse(w.localStorage.getItem('pnt_party_v1')).seen; assert.notEqual(again, P.partyYear(s.day), 'つぎの年は、また招待状がとどく');
  } finally { globalThis.setTimeout = real; }
});
test('名前がまだの時は、招待状に書いてもらって、その名前で呼ぶ。書かなくても始まる', async () => {
  globalThis.setTimeout = (f, ms, ...a) => real(f, ms / 100, ...a);
  try {
    let s = make({ name: '' }); s.party.check(); assert.match($('#bdInvite').textContent, /きょうの主役へ/); $('#bdName').value = 'はなちゃん'; press('open'); assert.deepEqual(s.saved, ['はなちゃん']); assert.equal($('.bd-name b').textContent, 'はなちゃん'); press('home');
    s = make({ name: '' }); s.party.check(); press('open'); assert.deepEqual(s.saved, []); assert.equal($('.bd-name b').textContent, 'きみ');
    press('skip'); assert.ok($('[data-bd="blow"]')); assert.equal(document.querySelectorAll('.bd-act.in').length, 7);
    press('home'); assert.equal(s.party.turn(), false, 'とちゅうでやめたら、すぐには出し直さない'); s.party.renderHome(); assert.equal($('#bdHome').hidden, false);
  } finally { globalThis.setTimeout = real; }
});
test('ほかの日は、開発者モードだけに見本の入口が出る', () => { const s = make({ day: '2026-12-20', dev: true }); assert.equal(s.party.check(), false); s.party.renderHome(); assert.equal($('#bdHome').hidden, false); assert.match($('#bdHome').textContent, /見本/); });
