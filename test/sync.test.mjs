// ドライブ同期：他の端末の記録と合わさり、どちらの記録も消えないこと。読み込み失敗時は保存しないこと。
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location = { hash: '', pathname: '/piano-note-trainer/', origin: 'https://x.github.io' };
let driveFile = null, writes = 0, failRead = false;
globalThis.window = {
  TechoGoogle: {
    create: () => ({
      token: () => ({ t: 'tok', e: Date.now() + 3600e3 }),
      message: () => '', silentOk: () => true, redirect: () => new Promise(() => {}),
      ensure: async () => true, note() {}, boot() {}, failState: e => (e && e.status >= 500 ? 'dirty' : 'need'),
      // portal/lib/techo-google.js の syncFile と同じ流れ（読めなければ例外 → 書かない）
      async syncFile(name, id, onRemote, getBody) {
        if (driveFile) {
          if (failRead) { const e = new Error('Driveの読み込みに失敗。保存は中止しました (500)'); e.status = 500; throw e; }
          await onRemote(JSON.parse(driveFile));
        }
        driveFile = getBody(); writes++;
        return 'file1';
      },
    }),
  },
};
const { DriveSync, mergeSettings } = await import('../js/sync.js');

function device(answers, settings) {
  const d = { settings, answers };
  const s = new DriveSync({ getData: () => d, setData: x => { d.settings = x.settings; d.answers = x.answers; } });
  return { d, s };
}

test('2台の端末の記録が合わさり、消えない', async () => {
  const pc = device([{ id: 'a', t: 1 }, { id: 'b', t: 2 }], { theme: 'night', updated_at: '2026-12-19T10:00:00Z' });
  const phone = device([{ id: 'c', t: 3 }], { theme: 'pop', updated_at: '2026-12-19T11:00:00Z' });
  assert.equal(await pc.s.sync(false), true);
  assert.equal(await phone.s.sync(false), true);
  assert.deepEqual(phone.d.answers.map(x => x.id), ['a', 'b', 'c']);
  assert.equal(phone.d.settings.theme, 'pop'); // 新しい方の設定
  assert.equal(await pc.s.sync(false), true);
  assert.deepEqual(pc.d.answers.map(x => x.id), ['a', 'b', 'c']);
  assert.equal(pc.d.settings.theme, 'pop');
  assert.deepEqual(JSON.parse(driveFile).answers.map(x => x.id), ['a', 'b', 'c']);
  assert.ok(JSON.parse(driveFile)._readme.length > 20);
});

test('記録が空の端末で同期しても、ドライブの記録は消えない', async () => {
  const fresh = device([], { theme: 'night', updated_at: '' });
  await fresh.s.sync(false);
  assert.deepEqual(JSON.parse(driveFile).answers.map(x => x.id), ['a', 'b', 'c']);
  assert.equal(fresh.d.answers.length, 3);
});

test('ドライブを読めないときは保存しない', async () => {
  const before = driveFile, w = writes;
  failRead = true;
  const x = device([{ id: 'z', t: 9 }], { updated_at: '' });
  assert.equal(await x.s.sync(false), false);
  assert.equal(driveFile, before);
  assert.equal(writes, w);
  failRead = false;
});

test('設定の合わせ方', () => {
  assert.equal(mergeSettings({ theme: 'a', updated_at: '2' }, { theme: 'b', updated_at: '1' }).theme, 'a');
  assert.equal(mergeSettings({ theme: 'a', updated_at: '1', custom: { treble: ['C4', 'C5'] } }, { theme: 'b', updated_at: '2' }).custom.treble[0], 'C4');
});

test('ログインが切れていたら取り直してから同期し、だめなら記録を残して「再接続」', async () => {
  const { s, d } = device([{ id: 'q', t: 5 }], { updated_at: '' });
  s.st.linked = true;
  const real = s.GA, calls = [];
  let renewed = false;
  s.GA = Object.assign({}, real, { token: () => null, ensure: async () => renewed, redirect: p => { calls.push(p); return Promise.resolve(); } });
  const w = writes;
  assert.equal(await s.sync(false), false);
  assert.equal(s.state, 'need');
  assert.equal(writes, w, '取り直せないときは書かない');
  assert.deepEqual(calls, [], '勝手に画面を移動しない');
  await s.connect();
  assert.deepEqual(calls, [''], '押したときだけ Google の画面へ');
  renewed = true;
  assert.equal(await s.connect(), true);
  assert.equal(s.state, 'ok');
  assert.ok(d.answers.some(x => x.id === 'q') && JSON.parse(driveFile).answers.some(x => x.id === 'q'));
});

test('ほかのサイトでログインずみでも、つないでいない端末では自動で同期しない', async () => {
  const { s } = device([], {});
  let sync = null;
  s.st.linked = false;
  s.GA = Object.assign({}, s.GA, { boot: (linked, fn) => { sync = fn; } });
  s.startup();
  const w = writes;
  assert.equal(await sync(), false);
  assert.equal(writes, w);
});
