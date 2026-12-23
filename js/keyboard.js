/* 答えの鍵盤：出題の音域ぶんの本物の並び（どの高さの鍵盤を押したかまで判定する） */
<<<<<<< HEAD
import { midiOf } from './theory.js?v=202612231009';
=======
import { midiOf } from './theory.js?v=202612231009';
>>>>>>> origin/main

const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);
export const isWhite = m => WHITE.has(((m % 12) + 12) % 12);
export const LOWEST = 21, HIGHEST = 108;  // ピアノの A0〜C8

/* 出題される音（MIDI番号）から、並べる鍵盤の範囲を決める。
 * ♯・♭で半音ずれても入るよう上下に半音ゆとりを取り、さらに白鍵1つぶん外側まで並べる */
export function keyRange(midis, pad = 1) {
  if (!midis.length) return [60, 71];
  let lo = Math.min(...midis) - 1, hi = Math.max(...midis) + 1;
  while (!isWhite(lo)) lo--;
  while (!isWhite(hi)) hi++;
  for (let i = 0; i < pad; i++) {
    do lo--; while (!isWhite(lo));
    do hi++; while (!isWhite(hi));
  }
  return [Math.max(LOWEST, lo), Math.min(HIGHEST, hi)];
}

/* 出題する音の一覧（{note} の配列）から範囲を決める */
export function rangeOfPool(pool) {
  return keyRange(pool.map(p => midiOf(p.note)));
}

/* 白鍵の列と、黒鍵の位置（左から何本目の白鍵の右どなりか） */
export function layoutKeys(lo, hi) {
  const whites = [], blacks = [];
  for (let m = lo; m <= hi; m++) {
    if (isWhite(m)) whites.push(m);
    else if (whites.length) blacks.push({ m, after: whites.length });
  }
  return { whites, blacks };
}

/* 鍵盤の横幅：スマホでも押しやすいよう、白鍵1本の幅は最小 34px。足りなければ横にスクロール */
export const MIN_KEY_PX = 34;
