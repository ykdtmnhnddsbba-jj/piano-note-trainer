// 描画の検証：VexFlow が描いた符頭の高さが、理論モジュールの「線/間の位置」と一致するか、
// ピアノの全音域（A0〜C8）× ト音記号・ヘ音記号で確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';
import * as T from '../js/theory.js';

const require = createRequire(import.meta.url);
const dom = new JSDOM('<!DOCTYPE html><div id="o"></div>', { pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
const origErr = console.error; console.error = () => {}; // jsdom の canvas 未実装の警告を黙らせる
const VF = require('vexflow/bravura');
const { renderQuestion, layoutFor } = await import('../js/staff.js');
console.error = origErr;

test('全音域で符頭の高さが五線の位置と一致する', () => {
  const all = T.naturalRange('A0', 'C8');
  for (const clef of ['treble', 'bass']) {
    for (const x of all) {
      const div = document.createElement('div');
      const r = renderQuestion(VF, div, { layout: 'single', clef, note: x });
      const step = T.staffStep(x, clef);
      const expectedY = r.topLineY[clef] + (8 - step) * (r.lineSpacing / 2);
      assert.ok(Math.abs(r.noteY - expectedY) < 0.01, `${clef} ${T.toId(x)} y=${r.noteY} expected=${expectedY}`);
    }
  }
});

test('大譜表：上段はト音記号、下段はヘ音記号で、両方の段が描かれる', () => {
  const div = document.createElement('div');
  const r = renderQuestion(VF, div, { layout: 'grand', clef: 'bass', note: T.parseNote('C3') });
  assert.ok(r.topLineY.treble < r.topLineY.bass, '上段がト音記号');
  const step = T.staffStep(T.parseNote('C3'), 'bass');
  assert.ok(Math.abs(r.noteY - (r.topLineY.bass + (8 - step) * r.lineSpacing / 2)) < 0.01);
  const svg = div.querySelector('svg');
  assert.ok(svg, 'SVG が出力される');
  assert.equal(r.staveCount, 2);
});

test('発展レベルの最も遠い音も描画領域に収まる', () => {
  for (const layout of ['single', 'grand']) {
    for (const clef of ['treble', 'bass']) {
      const [lo, hi] = T.LEVELS.expert[clef];
      for (const id of [lo, hi]) {
        const div = document.createElement('div');
        const r = renderQuestion(VF, div, { layout, clef, note: T.parseNote(id) });
        const L = layoutFor(layout);
        assert.ok(r.noteY > 4 && r.noteY < L.height - 4, `${layout} ${clef} ${id} y=${r.noteY} h=${L.height}`);
      }
    }
  }
});
