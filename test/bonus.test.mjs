/* ログインボーナスとドライブ同期：開いた直後に、ログインの更新でページが開き直っても、出したばかりの窓が消えないこと */
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
let ga;
globalThis.window = { TechoGoogle: { create: () => ga } };
const { DriveSync } = await import('../js/sync.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
/* 共通ファイル（techo-google.js）の boot と同じ順：同期 → だめなら、画面ごとのログインの更新に出る */
const fake = ({ ok, leaves }) => ({
  note() {}, message: () => '', token: () => null, failState: () => 'need', ensure: async () => ok,
  syncFile: async () => 'F',
  boot: (linked, sync) => { Promise.resolve(sync()).then(r => { if (!r && leaves) localStorage.setItem('piano_gauth_state', 'new'); }); },
});
const start = opt => {
  store.clear(); if (opt.linked !== false) store.set('pnt_drive_v1', JSON.stringify({ linked: true }));
  ga = fake(opt); let n = 0;
  const d = new DriveSync({ getData: () => ({ settings: {}, answers: [] }), setData() {}, onBooted: () => n++ });
  return { d, booted: () => n };
};

test('つないでいる端末では、起動時の同期が終わってから知らせる', async () => {
  const { d, booted } = start({ ok: true });
  assert.equal(d.booting, true, '画面を最初に描く時から、待つ');
  d.startup(); await wait(20);
  assert.equal(d.booting, false); assert.equal(booted(), 1);
});
test('ページが開き直る時は、知らせない（窓を出さない）', async () => {
  const { d, booted } = start({ ok: false, leaves: true });
  d.startup(); await wait(20);
  assert.equal(d.booting, true); assert.equal(booted(), 0);
  clearTimeout(d.bootTimer);
});
test('同期できなくても、開き直らないなら知らせる。つないでいない端末は待たない', async () => {
  const a = start({ ok: false });
  a.d.startup(); await wait(20);
  assert.equal(a.d.booting, false); assert.equal(a.booted(), 1);
  assert.equal(start({ ok: true, linked: false }).d.booting, false);
});
