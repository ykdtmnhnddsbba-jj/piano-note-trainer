import test from 'node:test';
import assert from 'node:assert/strict';
import { weakMap } from '../js/stats.js';

const rec = (n, ok, extra = {}) => ({ c: 'treble', n, ok, ms: 1500, i: 'tap', ...extra });
test('苦手マップ：鍵盤ごとのまちがえやすさと、答えがちな音', () => {
  const ans = [
    rec('E5', false, { ap: 5 }), rec('E5', false, { ap: 5 }), rec('E5', true), rec('E5', false, { ap: 7 }),
    rec('G4', true), rec('G4', true),
    rec('F#4', false, { ap: 5 }), rec('Gb4', true),
    rec('C3', false, { c: 'bass' }),
  ];
  const m = weakMap(ans, 'treble');
  const e5 = m.keys.get(76);
  assert.equal(e5.n, 4); assert.equal(e5.ng, 3); assert.equal(e5.confuse.pc, 5);
  assert.equal(m.keys.get(66).n, 2);         // F#4 と Gb4 は同じ鍵盤
  assert.equal(m.keys.get(67).ng, 0);
  assert.equal(m.worst[0].midi, 76);
  assert.ok(!m.keys.has(48));                 // ヘ音の記録は入らない
});
test('苦手マップ：直近12回だけで数える（克服すると薄くなる）', () => {
  const ans = [...Array(10).fill(0).map(() => rec('A4', false)), ...Array(12).fill(0).map(() => rec('A4', true))];
  const k = weakMap(ans, 'treble').keys.get(69);
  assert.equal(k.rate, 0); assert.equal(k.total, 22);
});
