// 音符の通帳：前と同じ残りになること、値段やもらい方を変えても前の分が動かないこと、2台で使っても二重にならず消えないこと
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/notes.js';
import * as SH from '../js/shop.js';
import * as G from '../js/gachan.js';
import * as QU from '../js/quest.js';
import { mergeAnswers } from '../js/store.js';
import { mergeSettings } from '../js/sync.js';

let seq = 0;
const rec = (d, ok, extra = {}) => ({ id: 'r' + (++seq), t: Date.parse(d + 'T03:00:00Z') + seq, d, ok, ms: 1500, c: 'treble', n: 'E4', ...extra });
const many = (d, n, ok = true) => Array.from({ length: n }, () => rec(d, ok));
const legacyOf = ans => { const old = ans.filter(a => a.d < SH.SWITCH_DAY); return SH.legacyOwned(old.length ? lvOf(old) : 1, old.length ? QU.questStreak(old, SH.SWITCH_DAY).best : 0); };
const lvOf = ans => G.levelOf(G.expOf(ans, { questDays: QU.questDays(ans).length })).level;
const done = (d, list) => QU.questProgress(d, list).complete;
const bal = (st, ans, day = '2026-12-31') => { const legacy = legacyOf(ans); SH.settleNotes(st, ans, { legacy, level: lvOf(ans), day, questDone: done }); return SH.notesNow(st, legacy); };
/* 通帳にする前の版の数え方（切りかえで残りが変わらないことを確かめるため、そのまま写した） */
function oldBalance(st, ans) {
  const legacy = legacyOf(ans), free = new Set([...legacy, ...SH.giftsOwned(st.vis || [])]);
  const per = new Map();
  for (const a of ans) { if (a.v === 'fail' || !a.d) continue; const p = per.get(a.d) || { n: 0, pay: 0 }; p.n++; p.pay += a.ok ? 2 : 1; per.set(a.d, p); }
  let t = 0;
  for (const p of per.values()) t += Math.min(240, p.pay) + (p.n >= 10 ? 20 : 0);
  const v = new Set(st.vis).size;
  t += v * 10 + Math.floor(v / 7) * 50 + QU.questDays(ans).length * 30 + (lvOf(ans) - 1) * 30;
  for (const id of Object.keys(st.own || {})) { const it = SH.ITEM[id]; if (it && typeof it.price === 'number' && !free.has(id)) t -= it.price; }
  return t;
}
let sd = 7;
const rnd = n => { sd = (Math.imul(sd, 1103515245) + 12345) >>> 0; return (sd >>> 8) % n; };

test('切りかえ：いまの記録から通帳を作っても、残りは前の数え方とぴったり同じ', () => {
  for (let k = 0; k < 40; k++) {
    const ans = [], vis = [];
    for (let i = 0; i < 1 + rnd(18); i++) {
      const d = `2026-12-${String(12 + i).padStart(2, '0')}`;
      if (rnd(4)) vis.push(d);
      for (let j = rnd(170); j > 0; j--) ans.push(rec(d, rnd(5) > 0, { c: rnd(2) ? 'bass' : 'treble', ms: 500 + rnd(4000), ...(rnd(20) ? {} : { v: 'fail' }) }));
    }
    const own = {};
    for (const id of ['bowtie', 'beret', 'flowers', 'crown', 'santa', 'pond']) if (!rnd(2)) own[id] = 't';
    const st = { vis, own };
    assert.equal(bal(st, ans), oldBalance(st, ans));
    assert.equal(bal(st, ans), oldBalance(st, ans), 'もう一度開いても同じ');
  }
});

test('通帳：一度書いた分は、もらい方を変えても値段を変えても変わらない', () => {
  const ans = many('2026-12-24', 30);
  const led = N.settle({}, { answers: ans, vis: ['2026-12-24'], own: { beret: 't' }, level: 3, day: '2026-12-24', priceOf: () => 100 });
  const before = N.balance(led);
  assert.equal(before, 60 + 20 + 10 + 60 - 100);
  const cheap = { ...N.PAY, ok: 9, ng: 9, practiceDay: 99, visit: 99, level: 99, quest: 99 };
  const again = N.settle(led, { answers: ans, vis: ['2026-12-24'], own: { beret: 't' }, level: 3, day: '2027-02-01', priceOf: () => 999, steps: [['', cheap]] });
  assert.equal(again, null, '書き足す物はない');
  // 新しい決まりは、はじめる日からだけ。前の日の記録があとから届いても、その日の決まりで数える
  const steps = [['', N.PAY], ['2027-02-01', cheap]];
  const late = N.settle(led, { answers: [...ans, ...many('2026-12-24', 10), ...many('2027-02-01', 1)], vis: ['2026-12-24'], own: { beret: 't' }, level: 3, day: '2027-02-01', priceOf: () => 999, steps });
  assert.equal(N.balance(late), before + 20 + 9);
});

test('1日の上限：2台で同じ日に練習して合わせても、上限と10問の分は1日1回', () => {
  const a = many('2026-12-24', 90), b = many('2026-12-24', 90);
  const A = { vis: ['2026-12-24'], updated_at: '1' }, B = { vis: ['2026-12-24'], updated_at: '2' };
  bal(A, a); bal(B, b);
  assert.deepEqual(A.led['d:2026-12-24'], [200, 90]);
  const all = mergeAnswers(a, b), M = mergeSettings(A, B), M2 = mergeSettings(B, A);
  bal(M, all); bal(M2, all);
  assert.deepEqual(M.led['d:2026-12-24'], [260, 180]);
  assert.deepEqual(M.led, M2.led, 'どちらの端末で合わせても同じ');
  assert.equal(SH.notesNow(M), oldBalance(M, all));
});

test('2台で別々に練習・買い物・ログイン・レベルアップ・おつかいをしても、二重にならず消えない', () => {
  const base = many('2026-12-24', 40);
  const a = [...base, ...many('2026-12-25', 60), ...many('2026-12-26', 60)], b = [...base, ...many('2026-12-25', 50), ...many('2026-12-27', 60)];
  const A = { vis: ['2026-12-24', '2026-12-25', '2026-12-26'], own: {}, updated_at: '1' }, B = { vis: ['2026-12-24', '2026-12-25', '2026-12-27'], own: {}, updated_at: '2' };
  const la = legacyOf(a), lb = legacyOf(b), day = '2026-12-27';
  assert.equal(SH.buy(A, 'beret', { balance: bal(A, a), owned: SH.ownedSet(A, { legacy: la }), day }), null);
  assert.equal(SH.buy(B, 'beret', { balance: bal(B, b), owned: SH.ownedSet(B, { legacy: lb }), day }), null);
  assert.equal(SH.buy(B, 'flowers', { balance: bal(B, b), owned: SH.ownedSet(B, { legacy: lb }), day }), null);
  let sa = A, sb = B, ans = mergeAnswers(a, b);
  for (let i = 0; i < 3; i++) {   // 何回同期しても同じ
    sa = mergeSettings(sa, sb); bal(sa, ans);
    sb = mergeSettings(sb, sa); bal(sb, ans);
    assert.deepEqual(sa.led, sb.led);
    assert.equal(SH.notesNow(sa), oldBalance(sa, ans));
  }
  assert.equal(sa.led['b:beret'], 100, '同じ品は1回だけ払う');
  assert.equal(Object.keys(sa.led).filter(k => k.startsWith('l:')).length, lvOf(ans) - 1);
  assert.equal(Object.keys(sa.led).filter(k => k.startsWith('q:')).length, QU.questDays(ans).length);
});

test('前の版のまま開いている端末と同期しても、通帳も持ち物もこわれない', () => {
  /* 前の版の合わせ方：led を知らない。新しい方の設定が勝つ */
  const oldMerge = (l, r) => { const own = { ...r.own, ...l.own }, vis = [...new Set([...(l.vis || []), ...(r.vis || [])])].sort(); return (r.updated_at || '') > (l.updated_at || '') ? { ...l, ...r, own, vis } : { ...l, own, vis }; };
  const ans = many('2026-12-24', 60);
  const neu = { vis: ['2026-12-24'], own: {}, updated_at: '2' };
  SH.buy(neu, 'beret', { balance: bal(neu, ans), owned: new Set(), day: '2026-12-24' });
  const n0 = bal(neu, ans);
  // 古い版が新しい日時で書きもどす（led は消える）。古い版で買い物もした
  const old = oldMerge({ vis: ['2026-12-24'], own: { flowers: 't' }, updated_at: '3' }, neu);
  assert.equal(old.led, undefined);
  const back = mergeSettings(neu, old);
  assert.equal(bal(back, ans), n0 - 50);
  assert.equal(back.led['b:beret'], 100);
  // 古い版だった端末が新しい版になって、記録から通帳を作っても同じ
  const up = { ...old };
  assert.equal(bal(up, ans), n0 - 50);
  assert.deepEqual(mergeSettings(up, back).led, back.led);
});

test('実績のごほうびは、同じ名前なら1回だけ。知らない行も消さずに足す', () => {
  const a = N.grant(N.grant({}, 'first100', 50), 'first100', 80), b = N.grant({}, 'first100', 50);
  assert.equal(N.balance(a), 50);
  assert.equal(N.balance(N.mergeLedger(a, b)), 50);
  assert.equal(N.balance(N.mergeLedger(a, { 'z:new': 5 })), 55);
});

test('通帳を書いても更新日時は変えない（ほかの端末で変えた服や庭に、勝手に勝たない）', async () => {
  const mem = new Map();
  globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const S = await import('../js/store.js');
  S.keepSettings({ updated_at: 'x', led: { 'v:2026-12-24': 10 } });
  assert.equal(S.loadSettings().updated_at, 'x');
  assert.deepEqual(S.loadSettings().led, { 'v:2026-12-24': 10 });
});
