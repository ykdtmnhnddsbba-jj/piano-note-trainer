import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOMS, TROPHIES, PIANOS, RAINBOW } from '../js/trophy-data.js';
import { measure, statusOf, award, mergeTrophies, ledgerRows, nextUp, summary, goalText, ALL } from '../js/trophy.js';
import { grant, balance, mergeLedger } from '../js/notes.js';
import { mergeAnswers } from '../js/store.js';

/* day 日目（2026-12-01 から）の hour 時に、n 問 */
let seq = 0;
function ans(day, hour, n, o = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = new Date(2026, 11, day, hour, 0, i * 4).getTime();
    const dt = new Date(t), p = x => String(x).padStart(2, '0');
    out.push({ id: `${t.toString(36)}-${o.dev || 'aaaaaa'}-${(seq++).toString(36)}`, t, d: `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`, m: 'see', l: 'single', c: 'treble', n: ['E4', 'C5', 'F4', 'D5'][i % 4], a: 2, ok: true, ms: 1500, i: 'tap', lv: 'beginner', ...o });
  }
  return out;
}

test('一覧：7部屋に8つずつ、IDは1つずつ、数字は小さい順', () => {
  assert.equal(ROOMS.length, 7);
  for (const r of ROOMS) assert.equal(TROPHIES.filter(t => t.room === r.id).length, 8, r.name);
  assert.equal(new Set(ALL.map(t => t.id)).size, 64);
  for (const t of TROPHIES) {
    assert.ok(t.tiers[0] < t.tiers[1] && t.tiers[1] < t.tiers[2], t.id);
    assert.ok(t.goal.includes('{n}') && t.name && t.why, t.id);
  }
  const m = measure([], {});
  for (const t of TROPHIES) assert.ok(t.id in m, '判定がない: ' + t.id);
  assert.deepEqual(Object.keys(m).filter(k => !TROPHIES.some(t => t.id === k)), []);
});

test('画面の言葉にメンバーの名前を出さない', () => {
  const src = fs.readFileSync(new URL('../js/trophy-data.js', import.meta.url), 'utf8');
  for (const n of ['影山', '佐藤', '基俊', '鈴木', '大河', '松井', '横原', '椿', '泰我']) assert.ok(!src.includes(n), n);
});

test('まっさらなら何も取っていない', () => {
  const st = statusOf(measure([], {}));
  assert.equal(summary(st).got, 0);
  assert.deepEqual(award(st, {}, '2026-12-24').news, []);
});

test('はじめの日の練習で、すぐいくつか取れる', () => {
  const st = statusOf(measure(ans(1, 8, 30), { vis: ['2026-12-01'] }));
  for (const id of ['don', 'sunrise', 'winkheart', 'cup', 'film', 'baseball', 'wings', 'cassette', 'zabuton', 'camera']) assert.ok(st[id].tier >= 1, id);
  assert.equal(st.flame.tier, 0);
  assert.equal(st.flame.next, 3);
});

test('つづけた日・週・もどってきた・土日', () => {
  const a = [1, 2, 3, 4, 5, 9, 10].flatMap(d => ans(d, 12, 3));       // 12/1 は火曜
  const m = measure(a);
  assert.equal(m.flame, 5); assert.equal(m.mic, 7); assert.equal(m.pot, 1); assert.equal(m.flag, 1);
  assert.equal(m.bento, 1);                                             // 12/5 土
});

test('連続・はやさ・まちがえた音のやり直し', () => {
  const a = ans(1, 12, 12); a[5].ok = false;
  const m = measure(a);
  assert.equal(m.baseball, 6); assert.equal(m.harisen, 1); assert.equal(m.bandage, 1); assert.equal(m.zabuton, 0); assert.equal(m.cassette, 2);
});

test('いろいろな読み方', () => {
  const mel = ans(1, 12, 4, { qt: 'mel', qg: 'x1' }), chd = ans(1, 12, 3, { qt: 'chd', qg: 'x2' });
  const m = measure([...mel, ...chd, ...ans(1, 13, 10, { c: 'bass', n: 'A2' }), ...ans(1, 14, 2, { c: 'ear', m: 'hear' }), ...ans(1, 15, 2, { i: 'voice', v: 'ok' }), ...ans(1, 16, 2, { lv: 'weak' }), ...ans(1, 17, 2, { l: 'grand', du: 1, ks: 'G', n: 'F#4' }), ...ans(1, 18, 1, { v: 'fail', ok: false })]);
  assert.equal(m.lyric, 1); assert.equal(m.koma, 1); assert.equal(m.speaker, 1); assert.equal(m.lownote, 10); assert.equal(m.record, 2);
  assert.equal(m.bubble, 2); assert.equal(m.firstaid, 2); assert.equal(m.harmony, 2); assert.equal(m.globe, 2); assert.equal(m.mirrorball, 2);
  assert.equal(m.pad, 9); assert.equal(m.harisen, 0);
});

test('一度取ったら、数が小さくなっても消えない', () => {
  const st = statusOf(measure(ans(1, 12, 10)), { baseball: ['2026-12-01', '2026-12-02'] });
  assert.equal(st.baseball.tier, 2);
  assert.ok(!award(st, { baseball: ['2026-12-01', '2026-12-02'] }, '2026-12-05').news.some(n => n.id === 'baseball'));
});

test('記録がふえて、取った物がへることはない', () => {
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const all = [];
  for (let d = 1; d <= 20; d++) if (rnd() < .8) all.push(...ans(d, 6 + Math.floor(rnd() * 15), 5 + Math.floor(rnd() * 40)).map(a => ({ ...a, ok: rnd() < .85, ms: 800 + rnd() * 3000, c: rnd() < .5 ? 'treble' : 'bass' })));
  let prev = statusOf(measure([]));
  for (let i = 0; i <= all.length; i += 7) {
    const st = statusOf(measure(all.slice(0, i)));
    for (const t of ALL) assert.ok(st[t.id].tier >= prev[t.id].tier, `${t.id} ${i}`);
    prev = st;
  }
});

test('2台で取っても音符は二重にならず、日付は早い方', () => {
  const x = ans(1, 12, 30, { dev: 'aaaaaa' }), y = ans(2, 12, 30, { dev: 'bbbbbb' });
  const led = s => ledgerRows(s).reduce((l, [k, n]) => grant(l, k, n), {});
  const A = award(statusOf(measure(x)), {}, '2026-12-01').saved, B = award(statusOf(measure(y)), {}, '2026-12-02').saved;
  const M = mergeTrophies(A, B);
  assert.deepEqual(M, mergeTrophies(B, A));
  assert.equal(M.don[0], '2026-12-01');
  const L = mergeLedger(led(A), led(B));
  assert.equal(balance(L), balance(led(M)));
  const both = award(statusOf(measure(mergeAnswers(x, y)), M), M, '2026-12-02');
  assert.ok(!both.news.some(n => n.id === 'don'));
  assert.deepEqual(ledgerRows(both.saved).reduce((l, [k, n]) => grant(l, k, n), led(both.saved)), led(both.saved));
});

test('連続の数は、別の端末の記録が間に入ってもこわれない', () => {
  const x = ans(1, 12, 10, { dev: 'aaaaaa' }), y = ans(1, 12, 10, { dev: 'bbbbbb', ok: false });
  assert.equal(measure(mergeAnswers(x, y)).baseball, 10);
});

test('部屋がそろうとピアノ、全部そろうと7色のピアノ', () => {
  const m = Object.fromEntries(TROPHIES.map(t => [t.id, t.room === 'b' ? t.tiers[1] : 0]));
  let st = statusOf(m);
  assert.equal(st['piano-b'].tier, 2); assert.equal(st['piano-r'].tier, 0); assert.equal(st['piano-all'].tier, 0);
  st = statusOf(Object.fromEntries(TROPHIES.map(t => [t.id, t.tiers[2]])));
  assert.equal(st[RAINBOW.id].tier, 3);
  assert.equal(summary(st).tiers, 192);
  assert.equal(award(st, {}, '2026-12-24').news.length, 192);
  assert.deepEqual(nextUp(st), []);
});

test('開発者モードは全部見られる。目標の文', () => {
  assert.equal(summary(statusOf(measure([]), {}, { all: true })).got, 64);
  assert.equal(goalText(TROPHIES[0], 1), '3日つづけて練習');
  assert.ok(goalText(PIANOS[0], 2).includes('銀'));
  assert.equal(nextUp(statusOf(measure(ans(1, 12, 9)))).length, 3);
});

test('はやさ：2万問でも重くない', () => {
  const big = []; for (let d = 1; d <= 100; d++) big.push(...ans(d, 12, 200));
  const t0 = performance.now(); measure(big); assert.ok(performance.now() - t0 < 1500);
});

test('画面：絵が全部そろっている・部屋に9つ・お知らせ', async () => {
  const U = await import('../js/trophy-ui.js');
  const st = statusOf(measure(ans(1, 12, 30), { vis: ['2026-12-01'] }));
  let html = U.listHtml(st) + U.headHtml(st) + U.roomTabs(st, 'r');
  for (const r of ROOMS) { const h = U.roomHtml(r.id, st, { fig: 'x' }); assert.equal((h.match(/data-tr=/g) || []).length, 9); html += h; }
  for (const all of [false, true]) { const s = statusOf(measure([]), {}, { all }); for (const t of ALL) html += U.detailHtml(t.id, s); }
  const a = award(st, {}, '2026-12-01'); const w = U.awardHtml(a.news); html += w.html;
  assert.ok(w.ids.length > 6 && w.html.includes('ほか'));
  html += U.awardHtml([{ id: 'mic', tier: 2, notes: 40 }]).html;
  assert.ok(!/undefined|NaN|\{n\}/.test(html));
  for (const [, f] of html.matchAll(/src="(img\/trophy\/[^?"]+)/g)) assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f);
});
