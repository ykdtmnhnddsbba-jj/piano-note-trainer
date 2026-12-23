import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/letter.js';

const rec = (d, c, n, ok) => ({ d, c, n, ok, t: 0 });
const many = (d, c, n, okN, total) => Array.from({ length: total }, (_, i) => rec(d, c, n, i < okN));

test('週は月曜はじまり', () => {
  assert.equal(L.weekStart('2026-12-22'), '2026-12-21');   // 火曜 → 月曜
  assert.equal(L.weekStart('2026-12-27'), '2026-12-21');   // 日曜 → 同じ週の月曜
  assert.equal(L.weekStart('2026-12-21'), '2026-12-21');
  assert.equal(L.weekLabel('2026-12-14'), '12月14日〜12月20日');
});

test('手紙は、最初に練習した週から、終わった週まで', () => {
  const a = [rec('2026-12-03', 'treble', 'C4', true)];
  assert.deepEqual(L.letterWeeks(a, '2026-12-22'), ['2026-12-14', '2026-12-07', '2026-11-30']);
  assert.deepEqual(L.letterWeeks([rec('2026-12-21', 'treble', 'C4', true)], '2026-12-22'), []);   // まだ週が終わっていない
  assert.deepEqual(L.letterWeeks([], '2026-12-22'), []);
});

test('前の週とくらべられる音だけ「のびた」', () => {
  const a = [
    ...many('2026-12-08', 'treble', 'F5', 2, 6), ...many('2026-12-15', 'treble', 'F5', 6, 6),   // くらべられる：33→100
    ...many('2026-12-08', 'bass', 'A2', 1, 3), ...many('2026-12-15', 'bass', 'A2', 6, 6),       // 前の週が少ない
  ];
  const d = L.letterData(a, '2026-12-14');
  assert.deepEqual(d.grew.map(g => g.key), ['treble:F5']);
  assert.equal(d.grew[0].before, 33);
  assert.equal(d.grew[0].after, 100);
});

test('苦手な音は、その週に何回か答えて正解率が低い音', () => {
  const a = [...many('2026-12-15', 'bass', 'E2', 1, 5), ...many('2026-12-15', 'bass', 'G2', 0, 2), ...many('2026-12-16', 'treble', 'C5', 20, 20)];
  const d = L.letterData(a, '2026-12-14');
  assert.deepEqual(d.weak.map(w => w.key), ['bass:E2']);   // 2回だけの音は入れない
  assert.equal(d.kind, 'normal');
  assert.equal(d.days, 2);
});

test('練習のない週・少ない週も、責めない文になる', () => {
  const a = [rec('2026-12-01', 'treble', 'C4', true)];
  const none = L.letterData(a, '2026-12-14');
  assert.equal(none.kind, 'none');
  const t = L.letterText(none).map(L.blockText).join('');
  assert.match(t, /お休み/);
  assert.doesNotMatch(t, /サボ|さぼ|だめ|ダメ|もっと練習/);
  const few = L.letterData([...many('2026-12-15', 'treble', 'C4', 3, 5)], '2026-12-14');
  assert.equal(few.kind, 'few');
  assert.doesNotMatch(L.letterText(few).map(L.blockText).join(''), /サボ|さぼ|だめ|ダメ|少なすぎ/);
});

test('同じ週なら、いつ開いても同じ文', () => {
  const a = many('2026-12-15', 'treble', 'C4', 18, 25);
  const d = L.letterData(a, '2026-12-14');
  assert.deepEqual(L.letterText(d), L.letterText(d));
});

test('音の名前', () => {
  assert.equal(L.noteLabel('treble:F5'), 'ト音のファ5');
  assert.equal(L.noteLabel('bass:A2'), 'ヘ音のラ2');
});

test('開発者モードの見本は、のびた音と苦手な音が出る', () => {
  const a = L.sampleAnswers('2026-12-22');
  const d = L.letterData(a, '2026-12-14');
  assert.ok(d.grew.length >= 1);
  assert.ok(d.weak.length >= 1);
  assert.ok(a.every(x => x.sample));
});

test('読んだおたよりは、どちらの端末で読んだものも残る', async () => {
  const { mergeSettings } = await import('../js/sync.js');
  const m = mergeSettings({ updated_at: '1', letterRead: ['2026-12-07'] }, { updated_at: '2', letterRead: ['2026-12-14'] });
  assert.deepEqual(m.letterRead, ['2026-12-14', '2026-12-07']);
});

test('おたよりの宛名', () => {
  assert.equal(L.toLine(''), 'きみへ');
  assert.equal(L.toLine('  たろう \n'), 'たろうへ');
  assert.equal(L.toLine('<b>たろう</b>'), '<b>たろう</b>へ');   // 文字のまま（画面には textContent で入れる）
  assert.equal([...L.cleanName('あ'.repeat(40))].length, 20);
});

test('毎朝の手紙：きのう練習した・1日空いた・何日も空いた・はじめて', () => {
  const day = '2026-12-22';
  const did = L.dailyData([...many('2026-12-20', 'treble', 'C4', 5, 5), ...many('2026-12-21', 'treble', 'F5', 8, 12)], day);
  assert.equal(did.kind, 'did'); assert.equal(did.total, 12); assert.equal(did.streak, 2); assert.equal(did.miss.key, 'treble:F5');
  const m1 = L.dailyData(many('2026-12-20', 'treble', 'C4', 5, 5), day);
  assert.equal(m1.kind, 'miss1'); assert.equal(m1.gap, 1);
  const g = L.dailyData(many('2026-12-18', 'treble', 'C4', 5, 5), day);
  assert.equal(g.kind, 'gap'); assert.equal(g.gap, 3);
  assert.match(L.dailyText(g).join(''), /3日間|3日も|3日間、/);
  const lg = L.dailyData(many('2026-12-01', 'treble', 'C4', 5, 5), day);
  assert.equal(lg.kind, 'long'); assert.match(L.dailyText(lg).join(''), /久しぶり/); assert.match(L.dailyText(lg).join(''), /21日ぶり/);
  const first = L.dailyData([], day);
  assert.equal(first.kind, 'first');
  assert.match(L.dailyText(first).join(''), /はじめまして/);
  assert.doesNotMatch(L.dailyText(first).join(''), /やってくれなかった/);
  // 今日の練習は、今日の手紙には入れない
  assert.equal(L.dailyData(many(day, 'treble', 'C4', 1, 1), day).kind, 'first');
});

test('毎朝の手紙：同期がまだのときは、空いた日のことを書かない', () => {
  const g = L.dailyData(many('2026-12-18', 'treble', 'C4', 5, 5), '2026-12-22');
  const t = L.dailyText(g, { uncertain: true }).join('');
  assert.doesNotMatch(t, /やってくれなかった|会えなかった|待ってた|久しぶり/);
});

test('毎朝の手紙：日によって文が変わる', () => {
  const texts = new Set();
  for (let i = 10; i < 30; i++) { const day = `2026-11-${i}`; texts.add(L.dailyText(L.dailyData(many(L.addDays(day, -2), 'treble', 'C4', 1, 1), day))[0]); }
  assert.ok(texts.size >= 3);
});

test('毎朝の手紙の一覧', () => {
  assert.deepEqual(L.dailyDays([], '2026-12-22'), ['2026-12-22']);
  assert.deepEqual(L.dailyDays([rec('2026-12-20', 'treble', 'C4', true)], '2026-12-22'), ['2026-12-22', '2026-12-21']);
  assert.equal(L.dailyDays([rec('2026-11-01', 'treble', 'C4', true)], '2026-12-22').length, 7);
});

test('月曜の手紙は、先週のおたよりといっしょ', () => {
  assert.equal(L.dailyData([rec('2026-12-15', 'treble', 'C4', true)], '2026-12-21').monday, true);
  assert.equal(L.dailyData([rec('2026-12-15', 'treble', 'C4', true)], '2026-12-22').monday, false);
});

test('追伸：どの場面にもIMP.の曲名が入り、つづけて同じ文にならない', async () => {
  const LT = await import('../js/letter.js');
  const { songOf } = await import('../js/gachan-lines.js');
  for (const k of LT.PS_KEYS) for (const t of LT.psList(k)) assert.ok(songOf(t) || /IMP\.の/.test(t), k + ':' + t);
  const a = LT.impPS('did', '2026-12-21'), b = LT.impPS('did', '2026-12-22');
  assert.notEqual(a, b);
  assert.ok(a.startsWith('P.S. '));
  assert.notEqual(LT.impPS('week', '2026-12-14', true), LT.impPS('week', '2026-12-21', true));
});

test('曲名のひとこと：練習中の言葉は短く、曲名を見つけられる', async () => {
  const { LINES, songOf, IMP_SONGS } = await import('../js/gachan-lines.js');
  for (const t of LINES.p_ok.concat(LINES.p_ng)) assert.ok(t.length <= 24, t);
  assert.equal(songOf('ここでPeriod。'), 'Period');
  assert.equal(songOf('『PERIOD.』は'), 'PERIOD.');
  assert.equal(songOf('IMP.のみんな'), null);
  assert.ok(IMP_SONGS.length >= 35);
});

test('毎朝の手紙をたくさん読んでも、週のおたよりを読んだ印は消えない', async () => {
  const { trimRead } = await import('../js/sync.js');
  const days = Array.from({ length: 90 }, (_, i) => 'd:' + new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
  const r = trimRead(['2026-01-05', ...days, '2026-01-12', '2026-01-05']);
  assert.ok(r.includes('2026-01-05') && r.includes('2026-01-12') && r.includes(days[89]));
  assert.equal(r.length, 42);
});
