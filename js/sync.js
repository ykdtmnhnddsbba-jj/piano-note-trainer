/* Google ドライブ同期
 *
 * ログインとドライブの読み書きは、たろうさんの他のサイトと共通の ../portal/lib/techo-google.js を使う
 * （同じ github.io・同じクライアントIDなので、どれか1つのサイトでログインしていれば、そのまま同期できる）。
 * ログインはポップアップではなくリダイレクト方式（スマホの内蔵ブラウザで画面が白くなる問題を避ける）。
 *
 * ドライブには piano-note-trainer-data.json を1つ置く。回答記録は id の和集合で合わせるので、同期で記録が消えない。
 * 読み込みに失敗したときは保存しない（他の端末の記録を上書きしないため）。
 */
import { mergeAnswers, exportObject } from './store.js?v=202612212306';

export const FILE_NAME = 'piano-note-trainer-data.json';
export const DEFAULT_CLIENT_ID = '568813131190-9pb3hf0f3g3rbiglkq4nbk88g4eltk9p.apps.googleusercontent.com';
const K_DRIVE = 'pnt_drive_v1';

function loadState() {
  try { return Object.assign({ linked: false, fileId: null, lastSync: '' }, JSON.parse(localStorage.getItem(K_DRIVE) || '{}')); } catch (e) { return { linked: false, fileId: null, lastSync: '' }; }
}
function saveState(st) {
  try { localStorage.setItem(K_DRIVE, JSON.stringify(st)); } catch (e) {}
}

/* 設定は更新日時の新しい方を使う */
export function mergeSettings(local, remote) {
  if (!remote || typeof remote !== 'object') return local;
  if ((remote.updated_at || '') > (local.updated_at || '')) {
    return Object.assign({}, local, remote, { custom: Object.assign({}, local.custom, remote.custom || {}) });
  }
  return local;
}

export class DriveSync {
  constructor({ getData, setData, onState }) {
    this.getData = getData;   // () => { settings, answers }
    this.setData = setData;   // ({ settings, answers }) => void
    this.onState = onState || (() => {});
    this.st = loadState();
    this.busy = false;
    this.timer = null;
    this.GA = window.TechoGoogle ? window.TechoGoogle.create({ site: 'piano', clientId: () => DEFAULT_CLIENT_ID }) : null;
    this.state = this.st.linked ? 'need' : 'off';
  }

  get available() { return !!this.GA; }
  get linked() { return this.st.linked; }
  get lastSync() { return this.st.lastSync; }

  set(state, msg) {
    this.state = state;
    this.onState(state, msg);
  }

  hasToken() {
    const t = this.GA && this.GA.token();
    return !!(t && t.e > Date.now() + 60000);
  }

  /* 起動時：Google から戻ってきた直後のエラー表示、トークンがあれば同期、なければ1回だけ無言で再認証 */
  startup() {
    if (!this.GA) return;
    const m = this.GA.message();
    if (m) this.set('bad', m);
    if (this.hasToken()) { if (this.st.linked || /access_token/.test(location.hash) || this.justReturned()) this.sync(false); return; }
    if (!this.st.linked) return;
    if (!this.GA.silentOk()) { this.set('need'); return; }
    this.GA.redirect('none');
  }

  /* アプリに戻ってきたとき（スマホで別のアプリから戻った・タブを開き直した）に、
   * Googleのログインが切れていたら、画面をいったんGoogleへ送って無言で取り直す（5分に1回まで）。
   * Googleにログインしたままなら、画面は一瞬切りかわるだけで、ボタンを押さなくても同期が続く */
  resumeIfNeeded() {
    if (!this.GA || !this.st.linked || this.hasToken() || this.busy) return false;
    if (!this.GA.silentOk()) return false;
    this.GA.redirect('none');
    return true;
  }

  /* トークンの残り時間（ミリ秒）。ないときは 0 */
  tokenLeft() {
    const t = this.GA && this.GA.token();
    return t ? Math.max(0, t.e - Date.now()) : 0;
  }

  justReturned() {
    try { return sessionStorage.getItem('pnt_drive_connecting') === '1'; } catch (e) { return false; }
  }

  /* 「Googleドライブと同期」ボタン */
  async connect() {
    if (!this.GA) throw new Error('ログイン用の共通ファイルを読み込めませんでした。通信を確認して再読み込みしてください');
    if (this.hasToken()) return this.sync(true);
    try { sessionStorage.setItem('pnt_drive_connecting', '1'); } catch (e) {}
    this.st.linked = true; saveState(this.st);
    return this.GA.redirect('');
  }

  disconnect() {
    this.st = { linked: false, fileId: null, lastSync: '' };
    saveState(this.st);
    this.set('off');
  }

  async sync(interactive) {
    if (!this.GA || this.busy) return false;
    if (!this.hasToken()) {
      if (interactive) return this.connect();
      this.set('need');
      return false;
    }
    this.busy = true;
    this.set('busy');
    try {
      const id = await this.GA.syncFile(FILE_NAME, this.st.fileId, async remote => {
        const cur = this.getData();
        const answers = mergeAnswers(cur.answers, Array.isArray(remote.answers) ? remote.answers : []);
        const settings = mergeSettings(cur.settings, remote.settings);
        this.setData({ settings, answers, added: answers.length - cur.answers.length });
      }, () => {
        const cur = this.getData();
        return JSON.stringify(exportObject(cur.settings, cur.answers));
      });
      this.st.fileId = id;
      this.st.linked = true;
      this.st.lastSync = new Date().toISOString();
      saveState(this.st);
      try { sessionStorage.removeItem('pnt_drive_connecting'); } catch (e) {}
      this.set('ok');
      return true;
    } catch (e) {
      if (e && e.forget) { this.st.fileId = null; saveState(this.st); }
      this.set(interactive ? 'bad' : 'need', e && e.message);
      console.warn(e);
      return false;
    } finally {
      this.busy = false;
    }
  }

  /* 練習のあとなどに、少し待ってから同期 */
  schedule() {
    if (!this.st.linked) return;
    this.set('dirty');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (this.hasToken()) this.sync(false); else this.set('need'); }, 2500);
  }
}
