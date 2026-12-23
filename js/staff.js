/* 五線譜の描画（VexFlow）。音の位置は VexFlow に「c/4」の形で渡し、音部記号に合わせて VexFlow が置く。
 * 理論モジュールの staffStep と VexFlow の実際の位置が一致することは test/render.test.mjs で全音域検証済み。
 *
 * renderQuestion(VF, el, opts)
 *   VF     : VexFlow（ブラウザでは window.VexFlow）
 *   el     : 描画先の要素（中身は置き換える）
 *   opts.layout : 'single'（1段）| 'grand'（大譜表：上段ト音・下段ヘ音）
 *   opts.clef   : 'treble' | 'bass'（出題する段。single ではその音部記号の1段を描く）
 *   opts.note   : 理論モジュールの note
 *   opts.notes  : [{clef, note, shown, color}] で上下両段に同時に音符を置く（shown は臨時記号 '#','b','n'）
 *   opts.keySig : 調号（'G'、'Bb' など。'C' か省略で調号なし）
 *   opts.ink / opts.noteColor : 色
 */
<<<<<<< HEAD
import { vexKey } from './theory.js?v=202612231009';
=======
import { vexKey } from './theory.js?v=202612231009';
>>>>>>> origin/main

const W = 250;
const LINE = 10; // 線の間隔（VexFlow 既定）

/* 発展レベル（ト音 A3〜C7、ヘ音 C1〜E4）の端の音まで収まる余白 */
const LAYOUTS = {
  single: { width: W, height: 200, staves: { treble: 80, bass: 80 } },          // 値は第5線（いちばん上の線）の y
  grand: { width: W, height: 300, staves: { treble: 75, bass: 185 } },
};

/* 表示する縦の範囲。出題範囲（clef → [低い音の step, 高い音の step]）に合わせて余白を切り詰め、
 * 五線を大きく見せる。1回の練習の間は同じ範囲を使うので、五線の位置は動かない */
export function viewFor(layout, ranges) {
  const L = layoutFor(layout);
  const clefs = layout === 'grand' ? ['treble', 'bass'] : Object.keys(ranges || {}).slice(0, 1);
  if (!clefs.length) return { top: 0, bottom: L.height };
  let top = Infinity, bottom = -Infinity;
  for (const c of clefs) {
    const topLine = L.staves[c];
    const r = (ranges && ranges[c]) || [0, 8];
    const hi = Math.max(8, r[1]), lo = Math.min(0, r[0]);
    top = Math.min(top, topLine - (hi - 8) * LINE / 2 - 22);     // ト音記号の飾りと符頭の分の余白
    bottom = Math.max(bottom, topLine + 4 * LINE + (0 - lo) * LINE / 2 + 22);
  }
  return { top: Math.max(0, top), bottom: Math.min(L.height, bottom) };
}

export function layoutFor(layout) {
  return LAYOUTS[layout] || LAYOUTS.single;
}

export function renderQuestion(VF, el, opts) {
  const { Renderer, Stave, StaveNote, Voice, Formatter, StaveConnector, Accidental } = VF;
  const L = layoutFor(opts.layout);
  const ink = opts.ink || '#1d1d22';
  el.innerHTML = '';
  const renderer = new Renderer(el, Renderer.Backends.SVG);
  renderer.resize(L.width, L.height);
  const ctx = renderer.getContext();
  ctx.setFillStyle(ink);
  ctx.setStrokeStyle(ink);

  const clefs = opts.layout === 'grand' ? ['treble', 'bass'] : [opts.clef];
  const staves = {};
  for (const c of clefs) {
    // Stave の y は「第5線の y − 4線分」（VexFlow 既定で五線の上に4線分の余白がある）
    const s = new Stave(opts.layout === 'grand' ? 16 : 6, L.staves[c] - 4 * LINE, L.width - (opts.layout === 'grand' ? 22 : 12));
    s.addClef(c);
    if (opts.keySig && opts.keySig !== 'C') s.addKeySignature(opts.keySig);  // 調号
    staves[c] = s;
  }
  if (opts.layout === 'grand' && Stave.formatBegModifiers) Stave.formatBegModifiers([staves.treble, staves.bass]);
  for (const c of clefs) staves[c].setContext(ctx).draw();

  if (opts.layout === 'grand' && StaveConnector) {
    for (const type of ['brace', 'singleLeft', 'singleRight']) {
      const con = new StaveConnector(staves.treble, staves.bass);
      con.setType(type);
      con.setContext(ctx).draw();
    }
  }

  // メロディ（横に並べる）・和音（縦に重ねる）
  if ((opts.kind === 'melody' || opts.kind === 'chord') && opts.notes && opts.notes.length) {
    const clef = opts.notes[0].clef;
    const stave = staves[clef];
    const tickables = [];
    const color = p => p.color || opts.noteColor || ink;
    if (opts.kind === 'melody') {
      for (const p of opts.notes) {
        const sn = new StaveNote({ keys: [vexKey(p.note)], duration: p.dur || 'q', clef, autoStem: true });
        if (p.shown && Accidental) sn.addModifier(new Accidental(p.shown), 0);
        sn.setStyle({ fillStyle: color(p), strokeStyle: color(p) });
        if (sn.setLedgerLineStyle) sn.setLedgerLineStyle({ strokeStyle: ink, lineWidth: 1.4 });
        sn.setStave(stave);
        tickables.push(sn);
      }
    } else {
      // 下の音から順に渡す（臨時記号・色の番号をそろえるため）
      const sn = new StaveNote({ keys: opts.notes.map(p => vexKey(p.note)), duration: 'w', clef });
      opts.notes.forEach((p, i) => {
        if (p.shown && Accidental) sn.addModifier(new Accidental(p.shown), i);
        if (sn.setKeyStyle) sn.setKeyStyle(i, { fillStyle: color(p), strokeStyle: color(p) });
      });
      if (sn.setLedgerLineStyle) sn.setLedgerLineStyle({ strokeStyle: ink, lineWidth: 1.4 });
      sn.setStave(stave);
      tickables.push(sn);
    }
    const voice = new Voice({ numBeats: Math.max(4, tickables.length), beatValue: 4 });
    if (voice.setMode && Voice.Mode) voice.setMode(Voice.Mode.SOFT);
    voice.addTickables(tickables);
    const startX = stave.getNoteStartX(), endX = stave.getNoteEndX();
    new Formatter().joinVoices([voice]).format([voice], Math.max(40, endX - startX - 18));
    if (opts.kind === 'chord') { const tc = tickables[0].getTickContext(); if (tc) tc.setX((endX - startX) * 0.42); }
    // いま答える音符のうしろに、うすい丸（まちがえた音符・正解の音符とひと目で分かるように）
    if (opts.kind === 'melody') opts.notes.forEach((p, i) => {
      if (!p.halo) return;
      try {
        const t = tickables[i];
        const x = (t.getNoteHeadBeginX() + t.getNoteHeadEndX()) / 2, y = t.getYs()[0];
        ctx.save && ctx.save();
        ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2, false);
        ctx.setFillStyle(p.halo); ctx.fill();
        ctx.restore && ctx.restore();
        ctx.setFillStyle(ink); ctx.setStrokeStyle(ink);
      } catch (e) { /* 位置が取れないときは丸なし */ }
    });
    voice.draw(ctx, stave);
    if (opts.kind === 'melody') opts.notes.forEach((p, i) => { p.y = tickables[i].getYs()[0]; });
    else { const ys = tickables[0].getYs(); opts.notes.forEach((p, i) => { p.y = ys[i]; }); }
  }
  const placed = opts.kind === 'melody' || opts.kind === 'chord' ? [] : (opts.notes || [{ clef: opts.clef, note: opts.note }]);
  let noteY = null;
  let noteX = null;
  for (const p of placed) {
    if (!p.note || !staves[p.clef]) continue;
    const stave = staves[p.clef];
    const sn = new StaveNote({ keys: [vexKey(p.note)], duration: 'w', clef: p.clef });
    const color = p.color || opts.noteColor || ink;
    // 臨時記号（♯ ♭ ♮）。調号どおりの音には付けない
    if (p.shown && Accidental) sn.addModifier(new Accidental(p.shown), 0);
    sn.setStyle({ fillStyle: color, strokeStyle: color });
    if (sn.setLedgerLineStyle) sn.setLedgerLineStyle({ strokeStyle: ink, lineWidth: 1.4 });
    sn.setStave(stave);
    const voice = new Voice({ numBeats: 4, beatValue: 4 });
    voice.addTickables([sn]);
    new Formatter().joinVoices([voice]).format([voice], 60);
    // 音符を五線の中央あたりへ
    const startX = stave.getNoteStartX();
    const endX = stave.getNoteEndX();
    const target = startX + (endX - startX) * 0.46;
    const tc = sn.getTickContext();
    if (tc) tc.setX(target - startX);
    voice.draw(ctx, stave);
    if (noteY === null) {
      noteY = sn.getYs()[0];
      try { noteX = sn.getAbsoluteX(); } catch (e) { noteX = target; }
    }
    p.y = sn.getYs()[0];
  }

  // VexFlow は描画先の div にも固定の幅・高さを付けるので外す（枠いっぱいに広げるため）
  el.style.width = '';
  el.style.height = '';
  const svg = el.querySelector('svg');
  if (svg) {
    const v = opts.view || { top: 0, bottom: L.height };
    svg.setAttribute('viewBox', `0 ${v.top} ${L.width} ${v.bottom - v.top}`);
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.style.width = '100%';     // VexFlow が付ける固定サイズを外して、枠いっぱいに拡大する
    svg.style.height = 'auto';
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '五線譜の問題');
  }

  const topLineY = {};
  for (const c of clefs) topLineY[c] = staves[c].getYForLine(0);
  return { noteY, noteX, topLineY, lineSpacing: LINE, staveCount: clefs.length, width: L.width, height: L.height };
}
