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

test('調号と臨時記号があっても、符頭の高さは五線の位置どおり', () => {
  for (const key of ['D', 'Bb', 'C#', 'Cb']) {
    for (const [clef, id, shown] of [['treble', 'F#4', null], ['treble', 'F4', 'n'], ['bass', 'Bb2', 'b'], ['bass', 'C#3', '#']]) {
      const div = document.createElement('div');
      const n = T.parseNote(id);
      const r = renderQuestion(VF, div, { layout: 'single', clef, note: n, keySig: key, notes: [{ clef, note: n, shown }] });
      const step = T.staffStep(n, clef);
      assert.ok(Math.abs(r.noteY - (r.topLineY[clef] + (8 - step) * r.lineSpacing / 2)) < 0.01, `${key} ${clef} ${id}`);
    }
  }
});

test('大譜表の上下同時：2つの音符がそれぞれの段に置かれる', () => {
  const div = document.createElement('div');
  const up = { clef: 'treble', note: T.parseNote('E5') }, lo = { clef: 'bass', note: T.parseNote('G2') };
  const r = renderQuestion(VF, div, { layout: 'grand', clef: 'treble', note: up.note, notes: [up, lo] });
  assert.ok(Math.abs(up.y - (r.topLineY.treble + (8 - T.staffStep(up.note, 'treble')) * 5)) < 0.01);
  assert.ok(Math.abs(lo.y - (r.topLineY.bass + (8 - T.staffStep(lo.note, 'bass')) * 5)) < 0.01);
});

test('メロディと和音の描画：符頭の高さが理論どおり（全部の音）', async () => {
  const Q = await import('../js/quiz.js');
  const { staffStep } = await import('../js/theory.js');
  const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rng = seeded(11);
  for (const qtype of ['melody', 'chord']) {
    for (const score of ['treble', 'bass']) {
      const cfg = { level: 'expert', score, accidentals: 'sfn', keySig: 4, custom: {}, qtype, melodyLen: 8 };
      const pool = Q.buildPool(cfg);
      for (let k = 0; k < 6; k++) {
        const q = Q.makeQuestion(pool, cfg, { rng });
        const el = document.createElement('div');
        document.body.appendChild(el);
        const notes = q.parts.map(p => ({ clef: p.clef, note: p.note, shown: p.shown }));
        const r = renderQuestion(VF, el, { layout: 'single', clef: notes[0].clef, notes, kind: qtype, keySig: q.ks });
        const top = r.topLineY[notes[0].clef];
        for (const n of notes) assert.equal(Math.round(n.y), Math.round(top + (8 - staffStep(n.note, n.clef)) * 5), `${qtype} ${score}`);
        assert.ok(el.querySelector('svg'));
        el.remove();
      }
    }
  }
});
