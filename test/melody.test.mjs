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
            // とびは6度まで。最後の音は2分音符
            for (let i = 1; i < len; i++) assert.ok(Math.abs(T.diatonicIndex(q.parts[i].note) - T.diatonicIndex(q.parts[i - 1].note)) <= 5);
            assert.equal(q.parts[len - 1].dur, 'h');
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
        assert.ok(q.arp, '分散和音');
        assert.ok(q.parts.length >= 3 && q.parts.length <= 6);
        const d = q.chord.map(p => T.diatonicIndex(p.note));
        assert.ok(d[0] < d[1] && d[1] < d[2]);
        const gaps = [d[1] - d[0], d[2] - d[1]].join(',');
        if (level === 'beginner' || level === 'intermediate') assert.equal(gaps, '2,2');
        else assert.ok(['2,2', '2,3', '3,2'].includes(gaps), gaps);
        const allowed = new Set([...d, d[0] + 7]);   // 和音の音か、いちばん下の音のオクターブ上
        for (const p of q.parts) assert.ok(allowed.has(T.diatonicIndex(p.note)));
        assert.ok(new Set(q.parts.map(p => T.diatonicIndex(p.note))).size >= 3);
        for (const p of q.parts) {
          assert.equal(p.shown, null);   // 調の中の和音なので臨時記号なし
          assert.equal(p.note.acc, T.keyAccidental(p.note.letter, q.ks));
        }
        assert.equal(new Set(q.parts.map(p => p.clef)).size, 1);
      }
    }
  }
});

test('メロディらしさ：上がったり下がったりして、同じ向きは長く続かず、主音で終わることが多い', () => {
  const rng = seeded(11);
  let ups = 0, downs = 0, endTonic = 0, total = 0, longRun = 0;
  for (let k = 0; k < 400; k++) {
    const cfg = { level: 'intermediate', score: 'treble', accidentals: 'none', keySig: 2, custom: {}, qtype: 'melody', melodyLen: 8 };
    const q = Q.makeQuestion(Q.buildPool(cfg), cfg, { rng });
    const d = q.parts.map(p => T.diatonicIndex(p.note));
    let run = 0, last = 0;
    for (let i = 1; i < d.length; i++) {
      const mv = Math.sign(d[i] - d[i - 1]);
      if (mv > 0) ups++; if (mv < 0) downs++;
      if (mv !== 0) { run = mv === last ? run + 1 : 1; last = mv; if (run > 4) longRun++; }
    }
    if (q.parts[7].note.letter === 'CDEFGAB'.indexOf(q.ks[0])) endTonic++;
    total++;
  }
  assert.ok(ups > 0.3 * (ups + downs) && downs > 0.3 * (ups + downs), `${ups} ${downs}`);
  assert.ok(endTonic / total > 0.8, String(endTonic / total));
  assert.equal(longRun, 0);
});
