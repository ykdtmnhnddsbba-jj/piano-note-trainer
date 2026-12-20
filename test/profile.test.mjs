import test from 'node:test';
import assert from 'node:assert/strict';
import * as PF from '../js/profile.js';

test('ステータス：レベルと練習で伸び、999まで。特徴はレベルで増える', () => {
  const ans = Array.from({ length: 300 }, (_, i) => ({ c: i % 2 ? 'bass' : 'treble', ok: true, ms: 1000, i: 'tap', d: '2026-12-' + String(1 + (i % 10)).padStart(2, '0') }));
  const a = PF.statsOf(5, []), b = PF.statsOf(5, ans), c = PF.statsOf(40, ans);
  for (const k of ['read', 'ear', 'speed', 'grit', 'low', 'kind']) { assert.ok(b[k] >= a[k], k); assert.ok(c[k] >= b[k], k); assert.ok(c[k] <= 999); }
  assert.ok(b.read > a.read && b.low > a.low && b.grit > a.grit);
  assert.ok(PF.traitsAt(1).length < PF.traitsAt(30).length);
  assert.ok(PF.traitsAt(30).some(t => t.name === 'IMP.の保健室'));
  assert.equal(PF.titleOf(1), '見習いの虎');
  assert.equal(PF.skillsOf(ans).find(s => s.id === 'fast').got, true);
});
