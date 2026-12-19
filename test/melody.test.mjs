import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../js/quiz.js';
import * as T from '../js/theory.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('小節の中の臨時記号：前に♯がついた音と同じ位置の音を元に戻すには♮', () => {
  const n = (id, acc) => ({ ...T.parseNote(id), acc });
  const parts = [
    { clef: 'treble', note: n('F4', 1), shown: '#', ks: 'C' },
    { clef: 'treble', note: n('G4', 0), shown: null, ks: 'C' },
    { clef: 'treble', note: n('F4', 0), shown: null, ks: 'C' },   // ♮が必要
    { clef: 'treble', note: n('F5', 0), shown: null, ks: 'C' },   // ちがうオクターブには効かない
  ];
  Q.fixBarAccidentals(parts);
  assert.deepEqual(parts.map(p => p.shown), ['#', null, 'n', null]);
  // ト長調で、ファに♮をつけたあと、またファ♯にするなら♯を書く
  const g = [
    { clef: 'treble', note: n('F4', 0), shown: 'n', ks: 'G' },
    { clef: 'treble', note: n('F4', 1), shown: null, ks: 'G' },
  ];
  Q.fixBarAccidentals(g);
  assert.deepEqual(g.map(p => p.shown), ['n', '#']);
});

test('メロディ：4〜8音、1つの段、書いてある記号どおりに読むと出題の高さになる（全レベル・調号・♯♭）', () => {
  const rng = seeded(7);
  for (const level of ['beginner', 'intermediate', 'advanced', 'expert']) {
    for (const score of ['treble', 'bass', 'grand']) {
      for (const accidentals of ['none', 'sf', 'sfn']) {
        for (const keySig of [0, 2, 4, 7]) {
          const cfg = { level, score, accidentals, keySig, custom: {}, qtype: 'melody' };
          const pool = Q.buildPool(cfg);
          for (const len of [4, 6, 8]) {
            const q = Q.makeQuestion(pool, { ...cfg, melodyLen: len }, { rng });
            assert.equal(q.type, 'melody');
            assert.equal(q.parts.length, len);
            assert.equal(new Set(q.parts.map(p => p.clef)).size, 1);
            const read = Q.readBar(q.parts);
            q.parts.forEach((p, i) => assert.equal(read[i], p.note.acc || 0, `${level} ${score} ${accidentals} ${q.ks} ${q.parts.map(x => T.toId(x.note) + (x.shown || '')).join(' ')}`));
            // ほとんど隣の音へ進む（とびは5度まで）
            for (let i = 1; i < len; i++) assert.ok(Math.abs(T.diatonicIndex(q.parts[i].note) - T.diatonicIndex(q.parts[i - 1].note)) <= 4);
          }
        }
      }
    }
  }
});

test('和音：3度ずつ重なった3つの音（転回形は上級から）、調号どおり、下から順', () => {
  const rng = seeded(3);
  for (const level of ['beginner', 'intermediate', 'advanced', 'expert']) {
    for (const keySig of [0, 4]) {
      const cfg = { level, score: 'grand', accidentals: 'sf', keySig, custom: {}, qtype: 'chord' };
      const pool = Q.buildPool(cfg);
      for (let k = 0; k < 40; k++) {
        const q = Q.makeQuestion(pool, cfg, { rng });
        assert.equal(q.type, 'chord');
        assert.equal(q.parts.length, 3);
        const d = q.parts.map(p => T.diatonicIndex(p.note));
        assert.ok(d[0] < d[1] && d[1] < d[2]);
        const gaps = [d[1] - d[0], d[2] - d[1]].join(',');
        if (level === 'beginner' || level === 'intermediate') assert.equal(gaps, '2,2');
        else assert.ok(['2,2', '2,3', '3,2'].includes(gaps), gaps);
        for (const p of q.parts) {
          assert.equal(p.shown, null);   // 調の中の和音なので臨時記号なし
          assert.equal(p.note.acc, T.keyAccidental(p.note.letter, q.ks));
        }
        assert.equal(new Set(q.parts.map(p => p.clef)).size, 1);
      }
    }
  }
});
