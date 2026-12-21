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

test('許可が切れていたら、ホームに戻ったときに一度だけ無言でつなぎ直す', () => {
  const { s } = device([], {});
  let calls = [], ok = true;
  s.GA = { token: () => ({ t: 'old', e: Date.now() - 1000 }), silentOk: () => ok, redirect: p => { calls.push(p); } };
  s.st.linked = false;
  assert.equal(s.resumeIfNeeded(), false, '未連携なら何もしない');
  s.st.linked = true;
  assert.equal(s.resumeIfNeeded(), true);
  assert.deepEqual(calls, ['none']);
  ok = false;
  assert.equal(s.resumeIfNeeded(), false, '5分以内は繰り返さない');
  s.GA.token = () => ({ t: 'new', e: Date.now() + 3600e3 });
  ok = true;
  assert.equal(s.resumeIfNeeded(), false, '許可が残っていれば何もしない');
  assert.ok(s.tokenLeft() > 3500e3);
});
