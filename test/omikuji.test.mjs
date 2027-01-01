/* お正月のおみくじの舞台：出る日・台本（omikuji.js）と、ごあいさつの窓からワーワーのあとまでの動き（omikuji-app.js） */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import * as O from '../js/omikuji.js';
import { CAST } from '../js/party.js';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
let w;
function page() {
  w = new JSDOM(html, { url: 'https://example.com/', pretendToBeVisual: true }).window;
  Object.assign(globalThis, { document: w.document, window: w, localStorage: w.localStorage, Image: w.Image });
  w.HTMLCanvasElement.prototype.getContext = () => null;
}
page();
const { createOmikuji } = await import('../js/omikuji-app.js');
const real = setTimeout, nap = ms => new Promise(r => real(r, ms));
let clock = 0; Object.defineProperty(performance, 'now', { value: () => clock });
const $ = s => document.querySelector(s), press = a => { clock += 1000; const b = $(`#omInvite:not([hidden]) [data-om="${a}"], #omCap [data-om="${a}"], #omStage [data-om="${a}"]`); assert.ok(b, `押す物がない：${a}`); b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const until = async (f, what) => { for (let i = 0; i < 600; i++) { if (f()) return; await nap(5); } assert.fail('進まない：' + what + '／' + $('#omCap').textContent); };
const memo = () => JSON.parse(w.localStorage.getItem('pnt_omikuji_v1') || '{}');
const IDS = CAST.map(c => c.id).sort();

function make(o = {}) {
  page();
  const s = { day: '2027-01-01', dev: false, name: 'テスト', on: 'home', ready: true, notes: [], spoken: [], saved: [], words: [], closed: 0, ...o };
  class U { constructor(t) { this.text = t; } }
  w.SpeechSynthesisUtterance = U; w.speechSynthesis = { getVoices: () => [], cancel() {}, speak: u => { s.spoken.push(u.text); if (u.onend) real(u.onend, 1); } };
  new w.MutationObserver(() => { const p = $('#omCap .bd-say'); if (p) s.words.push(p.textContent); }).observe($('#omCap'), { childList: true });
  s.om = createOmikuji({ day: () => s.day, dev: () => s.dev, name: () => s.name, saveName: v => { s.saved.push(v); s.name = v; return v; }, figures: () => ['<span class="gf f-smile"></span>', '<span class="gf f-smile"></span>'], show: id => { const p = s.on; s.on = id; if (p === 'omStage' && id !== p) s.om.stop(); }, on: () => s.on,
    piano: { play: async m => { s.notes.push(m); }, unlock() {}, stopAll() {}, preload: async () => {} }, volume: () => .8, reduced: () => true, ready: () => s.ready, closed: () => s.closed++ });
  return s;
}
const fast = async f => { globalThis.setTimeout = (g, ms, ...a) => real(g, ms / 100, ...a); try { await f(); } finally { globalThis.setTimeout = real; } };

test('出るのは、1月1日から7日まで。毎年くる', () => {
  assert.deepEqual(['2026-12-31', '2027-01-01', '2027-01-07', '2027-01-08', '2028-01-03', '2027-11-01'].map(O.isOmikujiDay), [false, true, true, false, true, false]);
  for (const day of ['2026-12-31', '2027-01-08']) { const s = make({ day }); assert.equal(s.om.turn(), false); assert.equal(s.om.check(), false); s.om.renderHome(); assert.equal($('#omHome').hidden, true); assert.equal($('#omInvite').hidden, true); }
});
test('台本：7人みんなに言葉があり、魔法のかけ声は、その子の音ではじまる', () => {
  assert.deepEqual(Object.keys(O.ARRIVE).sort(), IDS.filter(i => i !== 'gachan')); for (const k of ['SPELL', 'SHOUTS', 'WISHES']) assert.deepEqual(Object.keys(O[k]).sort(), IDS, k);
  assert.deepEqual(CAST.map(c => O.SPELL[c.id][0]), ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ']);
  assert.equal(O.PUSH.length, O.PUSHES); assert.deepEqual(O.PUSH.map(p => p[0]), CAST.map(c => c.id)); assert.ok(Object.values(O.SHOUTS).every(l => l.length === 4));
  assert.deepEqual(Object.values(O.SLIPS).map(s => s.word), ['最凶', '最強', '最高']); assert.equal(O.BEAT337.length, 13);
  assert.ok(O.slipWidth(1.2) >= 34 && O.slipWidth(3) <= 50);
});
test('ボーナスなどの番のあいだは待ち、番が来たら窓が出る。「あとで」のあとは、ホームの入口から見られる', () => {
  const s = make({ ready: false }); assert.equal(s.om.check(), true); assert.equal($('#omInvite').hidden, true); assert.equal(s.om.turn(), true, '手紙やトロフィーは待つ');
  s.om.renderHome(); assert.equal($('#omHome').hidden, true);
  s.ready = true; s.om.check(); assert.equal($('#omInvite').hidden, false); assert.match($('#omInvite').textContent, /テスト、/); assert.equal($('#omName'), null);
  press('later'); assert.equal($('#omInvite').hidden, true); assert.equal(s.closed, 1); assert.equal(s.om.check(), false); assert.equal($('#omHome').hidden, false); assert.match($('#omHome').textContent, /おみくじ/);
});
test('はじめから終わりまで：最凶 → みんなの魔法で最強 → いっしょに最高。見終わった年だけ覚える', () => fast(async () => {
  const s = make({ name: '<b>花' }), cls = c => $('#omScene').classList.contains(c), slip = c => $('.om-slip').classList.contains(c);
  s.om.check(); assert.equal($('#omInvite .bd-iv-text b'), null); $('#omYomi').value = 'はな'; press('open'); assert.equal(s.on, 'omStage');
  await until(() => cls('ask'), '筒'); assert.equal(document.querySelectorAll('.bd-act.in').length, 1, 'はじめは、がちゃんだけ');
  for (let i = 0; i < O.SHAKES; i++) press('shake');
  await until(() => slip('kyo'), '最凶'); await until(() => slip('kyou'), '最強'); assert.equal(document.querySelectorAll('.bd-act.in').length, 7);
  await until(() => cls('push'), 'いっしょに魔法'); assert.equal(memo().seen, undefined); assert.ok(!slip('kou'), 'おすまでは、最高にならない');
  const btn = $('.om-push'); for (let i = 0; i < O.PUSHES; i++) { assert.equal($('.om-push'), btn, 'つづけておしても、同じボタンのまま'); press('push'); }
  assert.equal($('.om-push'), null); await until(() => slip('kou'), '最高'); await until(() => cls('free'), 'さいご');
  const all = s.words.join('\n'); assert.match(all, /<b>花のために、みんな、いくぞーっ/); assert.match(all, /<b>花の今年の運勢は、最高/); assert.ok(!/\{name\}/.test(all + $('#omStage').textContent));
  for (const c of CAST) assert.ok(all.includes(c.name + O.SPELL[c.id][0]), c.name);
  assert.equal($('.om-head b').textContent, '<b>花の'); assert.ok(s.spoken.includes('はなのために、みんな、いくぞー！')); assert.ok(s.spoken.includes('はなの、今年の運勢は、さいこうー！'));
  assert.equal(memo().seen, '2027'); assert.ok($('[data-om="again"]'));
  $('.bd-act[data-id="gachan"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); assert.match($('#omCap').textContent, /<b>花の一年は、オレが最高にする/);
  press('home'); assert.equal(s.on, 'home'); assert.equal($('#omScene').innerHTML, ''); assert.equal(s.om.check(), false); s.om.renderHome(); assert.match($('#omHome').textContent, /今年の運勢：最高/);
  s.day = '2027-01-08'; s.om.renderHome(); assert.equal($('#omHome').hidden, true);
}));
test('名前がなくても始まる。書けば、その名前で呼ぶ。とばしても、いっしょに魔法をかける場面は見られる', () => fast(async () => {
  let s = make({ name: '' }); s.om.check(); $('#omName').value = 'はなちゃん'; press('open'); assert.deepEqual(s.saved, ['はなちゃん']); assert.equal($('.om-head b').textContent, 'はなちゃんの'); press('home');
  s = make({ name: '' }); s.om.check(); press('open'); assert.equal($('.om-head b').textContent, 'きみの'); press('skip'); assert.ok($('#omScene').classList.contains('push')); assert.equal(document.querySelectorAll('.bd-act.in').length, 7);
  press('home'); assert.equal(s.om.turn(), false); assert.equal(memo().seen, undefined, 'とちゅうでやめたら、見終わったことにしない'); s.om.renderHome(); assert.equal($('#omHome').hidden, false);
}));
test('見終わったことのほかは、何も保存しない', () => fast(async () => {
  const s = make(); w.localStorage.setItem('pnt_answers_v1', '[1]'); w.localStorage.setItem('pnt_settings_v1', '{"led":{"a":1}}');
  s.om.check(); press('open'); press('skip'); for (let i = 0; i < O.PUSHES; i++) press('push'); await until(() => $('#omScene').classList.contains('free'), 'さいご');
  assert.equal(w.localStorage.getItem('pnt_answers_v1'), '[1]'); assert.equal(w.localStorage.getItem('pnt_settings_v1'), '{"led":{"a":1}}'); assert.deepEqual(Object.keys(w.localStorage).sort(), ['pnt_answers_v1', 'pnt_omikuji_v1', 'pnt_settings_v1']);
}));
test('ほかの日は、開発者モードだけに見本の入口が出る', () => { const s = make({ day: '2027-02-20', dev: true }); assert.equal(s.om.check(), false); s.om.renderHome(); assert.equal($('#omHome').hidden, false); assert.match($('#omHome').textContent, /見本/); });
