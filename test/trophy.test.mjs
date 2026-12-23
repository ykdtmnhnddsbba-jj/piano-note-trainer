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

test('一覧：7部屋に10個ずつ、IDは1つずつ、数字は小さい順', () => {
  assert.equal(ROOMS.length, 7);
  for (const r of ROOMS) assert.equal(TROPHIES.filter(t => t.room === r.id).length, 10, r.name);
  assert.equal(new Set(ALL.map(t => t.id)).size, 78);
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

test('つづけた日・週・土日', () => {
  const a = [1, 2, 3, 4, 5, 9, 10].flatMap(d => ans(d, 12, 3));       // 12/1 は火曜
  const m = measure(a);
  assert.equal(m.flame, 5); assert.equal(m.mic, 7); assert.equal(m.flag, 1);
  assert.equal(m.bento, 1);                                             // 12/5 土
});

test('1週間に100問：月曜はじまりの週ごとに数える', () => {
  assert.equal(measure([1, 2, 3].flatMap(d => ans(d, 12, 33))).pot, 0);                    // 99問
  assert.equal(measure([...ans(1, 12, 60), ...ans(6, 12, 40)]).pot, 1);                     // 火と日は同じ週
  assert.equal(measure([...ans(6, 12, 60), ...ans(7, 12, 40)]).pot, 0);                     // 日と月は別の週
  assert.equal(measure([...ans(1, 12, 100), ...ans(8, 12, 120)]).pot, 2);
});

test('その月の自己ベスト：こえた日だけ数え、月がかわると新しく始まる', () => {
  const days = L => L.flatMap(([d, n]) => ans(d, 12, n));
  assert.equal(measure(days([[1, 10]])).record, 0);                                          // はじめの日は、もとの記録
  assert.equal(measure(days([[1, 10], [2, 10], [3, 12], [4, 5], [5, 13]])).record, 2);       // 同じ数はこえていない
  const jan = days([[1, 50]]), feb = days([[1, 5], [2, 6]]).map(a => ({ ...a, id: 'f' + a.id, d: a.d.replace('2026-12', '2027-01'), t: a.t + 31 * 864e5 }));
  assert.equal(measure([...jan, ...feb]).record, 1);
});

test('音を聴く練習をしなくても、全部の種類の実績が金まで届く', () => {
  const A = [ans(1, 9, 1), ans(1, 10, 1, { c: 'bass' }), ans(1, 11, 1, { l: 'grand' }), ans(1, 12, 1, { qt: 'mel', qg: 'a' }), ans(1, 13, 1, { qt: 'chd', qg: 'b' }), ans(1, 14, 1, { i: 'voice', v: 'ok' }), ans(1, 15, 1, { lv: 'weak' }), ans(1, 16, 1, { l: 'grand', du: 1 })].flat();
  const pad = TROPHIES.find(t => t.id === 'pad'), m = measure(A);
  assert.ok(m.pad >= pad.tiers[2]); assert.equal(m.ramen, 1);
  assert.ok(!TROPHIES.some(t => /聴|休んだ|もどって/.test(t.goal + t.name)));
});

test('条件を入れかえた2つ：前に取った段階・日付・音符はそのままで、二重に入らない', () => {
  const old = { pot: ['2026-12-01', '2026-12-10'], record: ['2026-12-02'] }, led = s => ledgerRows(s).reduce((l, [k, n]) => grant(l, k, n), {});
  const A = award(statusOf(measure([]), old), old, '2026-12-24');
  assert.deepEqual(A.saved, old); assert.deepEqual(A.news, []);
  const w = [...ans(1, 12, 100), ...ans(8, 12, 120)], B = award(statusOf(measure(w), old), old, '2026-12-24');
  assert.deepEqual(B.saved.pot, old.pot); assert.deepEqual(B.saved.record, old.record);
  assert.ok(!B.news.some(n => n.id === 'pot' || n.id === 'record'));
  assert.equal(balance(ledgerRows(old).reduce((l, [k, n]) => grant(l, k, n), led(old))), balance(led(old)));
});

test('連続・はやさ・まちがえた音のやり直し', () => {
  const a = ans(1, 12, 12); a[5].ok = false;
  const m = measure(a);
  assert.equal(m.baseball, 6); assert.equal(m.harisen, 1); assert.equal(m.bandage, 1); assert.equal(m.zabuton, 0); assert.equal(m.cassette, 2);
});

test('いろいろな読み方', () => {
  const mel = ans(1, 12, 4, { qt: 'mel', qg: 'x1' }), chd = ans(1, 12, 3, { qt: 'chd', qg: 'x2' });
  const m = measure([...mel, ...chd, ...ans(1, 13, 10, { c: 'bass', n: 'A2' }), ...ans(1, 14, 2, { c: 'ear', m: 'hear' }), ...ans(1, 15, 2, { i: 'voice', v: 'ok' }), ...ans(1, 16, 2, { lv: 'weak' }), ...ans(1, 17, 2, { l: 'grand', du: 1, ks: 'G', n: 'F#4' }), ...ans(1, 18, 1, { v: 'fail', ok: false })]);
  assert.equal(m.lyric, 1); assert.equal(m.koma, 1); assert.equal(m.speaker, 1); assert.equal(m.lownote, 10);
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
  assert.equal(summary(st).tiers, 234);
  assert.equal(award(st, {}, '2026-12-24').news.length, 234);
  assert.deepEqual(nextUp(st), []);
});

test('開発者モードは全部見られる。目標の文', () => {
  assert.equal(summary(statusOf(measure([]), {}, { all: true })).got, 78);
  assert.equal(goalText(TROPHIES[0], 1), '3日つづけて練習');
  assert.ok(goalText(PIANOS[0], 2).includes('銀'));
  assert.equal(nextUp(statusOf(measure(ans(1, 12, 9)))).length, 3);
});

test('はやさ：2万問でも重くない', () => {
  const big = []; for (let d = 1; d <= 100; d++) big.push(...ans(d, 12, 200));
  const t0 = performance.now(); measure(big); assert.ok(performance.now() - t0 < 1500);
});

test('画面：絵が全部そろっている・部屋に11・お知らせ', async () => {
  const U = await import('../js/trophy-ui.js');
  const st = statusOf(measure(ans(1, 12, 30), { vis: ['2026-12-01'] }));
  let html = U.listHtml(st) + U.headHtml(st) + U.roomTabs(st, 'r');
  for (const r of ROOMS) { const h = U.roomHtml(r.id, st, { fig: 'x' }); assert.equal((h.match(/data-tr=/g) || []).length, 11); html += h; }
  for (const all of [false, true]) { const s = statusOf(measure([]), {}, { all }); for (const t of ALL) html += U.detailHtml(t.id, s); }
  const a = award(st, {}, '2026-12-01'); const w = U.awardHtml(a.news); html += w.html;
  assert.ok(w.ids.length > 6 && w.html.includes('ほか'));
  html += U.awardHtml([{ id: 'mic', tier: 2, notes: 40 }]).html;
  for (const t of ALL) for (const n of [0, 1, 2, 3]) html += U.trophyPic(t.id, n);
  assert.ok(!/undefined|NaN|\{n\}/.test(html));
  for (const [, f] of html.matchAll(/src="(img\/trophy\/[^?"]+)/g)) assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f);
});

test('画面：木は色つきの絵のまま。銀と金は別の絵で、その段階の分だけ読む', async () => {
  const { trophyPic } = await import('../js/trophy-ui.js');
  const f = n => trophyPic('sushi', n).match(/trophy\/(sushi[^.]*)/g).join();
  assert.deepEqual([0, 1, 2, 3].map(f), ['trophy/sushi', 'trophy/sushi', 'trophy/sushi-2', 'trophy/sushi-3']);
  assert.ok(ALL.some(t => t.name === '黄色いグランドピアノ') && ALL.some(t => t.name === '赤い色のグランドピアノ'));
});

test('同期：どちらの設定が新しくても、トロフィーと音符は両方の分が残り、二重にならない', async () => {
  const { mergeSettings } = await import('../js/sync.js');
  const a = { updated_at: '1', trophies: { mic: ['2026-12-03'], don: ['2026-12-05'] }, led: { 'a:tr:mic:1': 20, 'a:tr:don:1': 20 } };
  const b = { updated_at: '2', trophies: { mic: ['2026-12-01', '2026-12-20'] }, led: { 'a:tr:mic:1': 20, 'a:tr:mic:2': 40 } };
  for (const m of [mergeSettings(a, b), mergeSettings(b, a), mergeSettings(mergeSettings(a, b), a)]) {
    assert.deepEqual(m.trophies, { mic: ['2026-12-01', '2026-12-20'], don: ['2026-12-05'] });
    assert.equal(balance(m.led), 80);
  }
  // 古い版の画面（トロフィーを知らない）で保存された設定と合わせても、消えない
  assert.ok(mergeSettings(a, { updated_at: '9', theme: 'pop' }).trophies.mic);
});

test('ポーカー：ちがう音5つにつづけて正解。同じ音やまちがいで集め直す', () => {
  const play = ns => measure(ns.map((n, i) => ({ ...ans(1, 12, 1)[0], id: `x${i}-aaaaaa-${i}`, t: 1e12 + i * 4000, n: n.replace('!', ''), ok: !n.endsWith('!') }))).poker;
  assert.equal(play(['C4', 'D4', 'E4', 'F4', 'G4']), 1);
  assert.equal(play(['C4', 'D4', 'C4', 'E4', 'F4', 'G4']), 1);
  assert.equal(play(['C4', 'D4', 'E4!', 'F4', 'G4', 'A4', 'B4']), 0);
  assert.equal(play(['C4', 'C4', 'C4', 'C4', 'C4', 'D4']), 0);
});

test('足した実績：分けて練習・15分・時刻・直した日・お昼と夕方・前の日より・月のはじめ・ひと月後', () => {
  const at = (d, h, mi, o = {}) => { const [x] = ans(d, h, 1, o); return { ...x, t: x.t + mi * 60e3 }; };
  let m = measure([at(1, 11, 0), at(1, 11, 40), at(1, 18, 0), ...ans(2, 12, 5)]);
  assert.equal(m.chopper, 1); assert.equal(m.hamburg, 1); assert.equal(m.delivery, 2); assert.equal(m.cat, 3); assert.equal(m.whitetee, 1); assert.equal(m.tomato, 1);
  assert.equal(measure(Array.from({ length: 9 }, (_, i) => at(1, 12, i * 2))).bottle, 1);
  assert.equal(measure(Array.from({ length: 7 }, (_, i) => at(1, 12, i * 2))).bottle, 0);
  const a = ans(1, 12, 8); for (const i of [0, 1, 2]) a[i].ok = false;              // E4 C5 F4 をまちがえて、あとで3つとも正解
  m = measure(a); assert.equal(m.spray, 1); assert.equal(m.dolphin, 1);
  assert.equal(measure(a.slice(0, 6)).spray, 0);
  assert.equal(measure(ans(1, 12, 40)).race, 2); assert.equal(measure(ans(1, 12, 40, { ms: 2500 })).race, 0); assert.equal(measure(ans(1, 12, 6, { ms: 900 })).sushi, 6);
  assert.equal(measure([...ans(1, 12, 1), ...ans(31, 12, 1)]).tv, 30);
  assert.equal(measure([...ans(1, 12, 1, { c: 'bass' }), ...ans(1, 12, 1), ...ans(1, 12, 1, { lv: 'weak' })]).ramen, 1);
});
