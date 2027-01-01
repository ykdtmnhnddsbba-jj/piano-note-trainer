/* 本物の index.html と app.js を動かして、画面の切りかえ・下のメニュー・端末の「戻る」を確かめる */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: 'https://example.com/', pretendToBeVisual: true });
const w = dom.window;
w.matchMedia = () => ({ matches: true });
w.scrollTo = () => {};
w.HTMLElement.prototype.scrollIntoView = () => {};
for (const k of ['document', 'localStorage', 'location', 'history', 'getComputedStyle', 'matchMedia', 'Image', 'Event', 'Blob', 'FileReader', 'requestAnimationFrame']) globalThis[k] = k === 'getComputedStyle' || k === 'requestAnimationFrame' ? w[k].bind(w) : w[k];
globalThis.window = w;
Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true });

const p2 = n => String(n).padStart(2, '0'), d = new Date();
const today = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
/* 前の日の記録：まちがいの多い音が2つ（苦手克服が開くように） */
const t0 = d.getTime() - 86400000, dy = new Date(t0), yest = `${dy.getFullYear()}-${p2(dy.getMonth() + 1)}-${p2(dy.getDate())}`;
localStorage.setItem('pnt_answers_v1', JSON.stringify(Array.from({ length: 40 }, (_, i) => ({ id: `${(t0 + i * 3000).toString(36)}-abcdef-${i}`, t: t0 + i * 3000, d: yest, m: 'see', l: 'single', c: 'treble', n: ['E4', 'F4', 'G4', 'A4'][i % 4], a: 2, ok: i % 4 > 1, ms: 1500, i: 'tap', lv: 'beginner' }))));
/* 1年に何日かだけ出る窓（お祝いの日・お正月）は、もう見終わった年にしておく。このテストをその日に動かしても、同じ結果になる */
for (const k of ['pnt_party_v1', 'pnt_omikuji_v1']) localStorage.setItem(k, JSON.stringify({ seen: String(d.getFullYear()) }));
await import('../js/app.js');

const $ = s => document.querySelector(s);
const click = s => { const el = $(s); assert.ok(el && !el.hidden, `押せない：${s}`); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const on = () => { const l = [...document.querySelectorAll('.screen.on')].map(s => s.id); assert.equal(l.length, 1, '出ている画面は1つだけ'); return l[0]; };
const lit = () => [...document.querySelectorAll('#menu [aria-current]')].map(b => b.id).join();
const wait = ms => new Promise(r => setTimeout(r, ms));
const back = async () => { history.back(); await wait(60); };
const settings = () => JSON.parse(localStorage.getItem('pnt_settings_v1'));
const PAGES = { btnSetup: 'setupOverlay', btnWeak: 'inputOverlay', btnTrophy: 'trophyOverlay', btnStats: 'statsOverlay', btnSettings: 'settingsOverlay' };

test('はじめはホームで、ログインボーナスが上に重なって出る。「受け取る」でだけ閉じて、その時に記録する', async () => {
  const got = () => ((settings() || {}).vis || []).includes(today), open = () => !$('#bonusOverlay').hidden;
  assert.equal(on(), 'home'); assert.equal(lit(), 'btnGoHome');
  assert.ok(open()); assert.equal(got(), false, '出ただけでは、受け取ったことにしない');
  click('#btnBonusOk');
  assert.ok(open(), '出たしゅんかんのタップでは閉じない');
  await wait(550);
  $('#bonusOverlay').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.ok(open(), '外側のタップと Esc では閉じない'); assert.equal(got(), false);
  assert.equal($('#letterArrive').hidden, true, '手紙のお知らせは、受け取ったあと');
  assert.deepEqual(JSON.parse(localStorage.getItem('pnt_bonus_wait_v1')), [today], '閉じても、次に開いた時にまた出せる');
  click('#btnBonusOk');
  assert.equal(open(), false); assert.ok(got());
  assert.equal(settings().led['v:' + today], 10);
  $('#btnBonusOk').click();   // 二度おし
  assert.equal(settings().vis.filter(d => d === today).length, 1);
  assert.deepEqual(JSON.parse(localStorage.getItem('pnt_bonus_wait_v1')), []);
  assert.equal($('#letterArrive').hidden, false);
});
test('メニューのどの画面からどの画面へも移れて、メニューはいつも出ている', async () => {
  for (const a of Object.keys(PAGES)) for (const b of Object.keys(PAGES)) {
    click('#' + a); click('#' + b);
    assert.equal(on(), PAGES[b]); assert.equal(lit(), b); assert.equal($('#menu').hidden, false);
  }
  click('#btnGoHome'); await wait(60);
  assert.equal(on(), 'home'); assert.equal(lit(), 'btnGoHome');
  assert.equal(history.state, null, 'ホームでは、履歴を足したままにしない');
});
test('端末の「戻る」は、どの画面からでもホームへ', async () => {
  for (const [b, id] of [...Object.entries(PAGES), ['btnShop', 'gcStatusOverlay'], ['btnGcLetter', 'letterOverlay'], ['btnAbout', 'aboutOverlay'], ['btnStart', 'inputOverlay']]) {
    $('#btnGcLetter').hidden = false;
    click('#' + b); assert.equal(on(), id); assert.equal($('#menu').hidden, false);
    await back(); assert.equal(on(), 'home', b);
  }
  // 画面をいくつ移っても、1回でホームへ
  click('#btnStats'); click('#btnSettings'); click('#btnTrophy');
  await back(); assert.equal(on(), 'home');
  // ホームにもどってすぐ次を開いても、ずれない
  click('#btnStats'); click('#btnGoHome'); click('#btnSettings'); await wait(60);
  assert.equal(on(), 'settingsOverlay');
  await back(); assert.equal(on(), 'home');
});
test('成績から「苦手な音を練習する」を開いたら、成績へもどれる', async () => {
  click('#btnStats'); assert.equal($('#statsOverlay [data-back]').hidden, true);
  click('#btnWeak2'); assert.equal(on(), 'inputOverlay');
  click('#inputOverlay [data-back]'); assert.equal(on(), 'statsOverlay');
  click('#btnWeak2'); await back(); assert.equal(on(), 'statsOverlay');
  await back(); assert.equal(on(), 'home');
});
test('着がえ・もようがえ：メニューで出ても変えた分は残る。「かえずにもどる」でもとにもどる', async () => {
  click('#btnWear');
  const card = [...document.querySelectorAll('#gsBody [data-act="pick"]')].find(b => b.dataset.id);
  const before = JSON.stringify(settings().wear ?? null);
  if (card) {
    card.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    const after = JSON.stringify(settings().wear);
    assert.notEqual(after, before);
    click('#btnSettings');
    assert.match($('#toast').textContent, /そのまま残っています/);
    assert.equal(JSON.stringify(settings().wear), after);
    click('#btnGoHome'); click('#btnWear');
    [...document.querySelectorAll('#gsBody [data-act="pick"]')].find(b => b.dataset.id).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert.notEqual(JSON.stringify(settings().wear), after);
    click('#gsFoot [data-act="undo"]');
    assert.equal(JSON.stringify(settings().wear), after);
  } else click('#gsFoot [data-act="done"]');
  assert.equal(on(), 'home');
  click('#btnGarden'); assert.equal(on(), 'gcStatusOverlay');
  click('#gsFoot [data-act="done"]'); assert.equal(on(), 'home');
  await wait(60);
});
test('練習中はメニューを出さない。「戻る」は✕と同じ', async () => {
  click('#btnStart'); click('#btnGo');
  assert.equal(on(), 'play'); assert.equal($('#menu').hidden, true);
  await back(); assert.equal(on(), 'home'); assert.equal($('#menu').hidden, false);
  assert.equal(JSON.parse(localStorage.getItem('pnt_answers_v1')).length, 40);
});
test('Esc は1つ前へ', async () => {
  click('#btnStats');
  document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(on(), 'home');
  await wait(60);
});
test('おわり', () => { setTimeout(() => process.exit(process.exitCode || 0), 200).unref(); });
