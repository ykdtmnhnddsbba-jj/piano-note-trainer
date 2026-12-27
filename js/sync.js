/* Google ドライブ同期
 *
 * ログインとドライブの読み書きは、たろうさんの他のサイトと共通の ../portal/lib/techo-google.js を使う
 * （同じ github.io・同じクライアントIDなので、どれか1つのサイトでログインしていれば、そのまま同期できる）。
 * ログインはポップアップではなくリダイレクト方式（スマホの内蔵ブラウザで画面が白くなる問題を避ける）。
 *
 * ドライブには piano-note-trainer-data.json を1つ置く。回答記録は id の和集合で合わせるので、同期で記録が消えない。
 * 読み込みに失敗したときは保存しない（他の端末の記録を上書きしないため）。
 */
import { mergeAnswers, exportObject } from './store.js?v=202612272351';
import { mergeTrophies } from './trophy.js?v=202612272351';
import { mergeRecitals } from './recital.js?v=202612272351';
import { mergeShop } from './shop.js?v=202612272351';
import { mergeGuests } from './guests.js?v=202612272351';

export const FILE_NAME = 'piano-note-trainer-data.json';
export const DEFAULT_CLIENT_ID = '568813131190-9pb3hf0f3g3rbiglkq4nbk88g4eltk9p.apps.googleusercontent.com';
const K_DRIVE = 'pnt_drive_v1';

function loadState() {
  try { return Object.assign({ linked: false, fileId: null, lastSync: '' }, JSON.parse(localStorage.getItem(K_DRIVE) || '{}')); } catch (e) { return { linked: false, fileId: null, lastSync: '' }; }
}
function saveState(st) {
  try { localStorage.setItem(K_DRIVE, JSON.stringify(st)); } catch (e) {}
}

/* 読んだ手紙の印。毎朝の手紙（d:日付）は新しい40通、週のおたよりは新しい60通まで残す
 * （まとめて数を切ると、毎朝の手紙に押されて、週のおたよりの印が先に消えてしまう） */
export function trimRead(keys) {
  const all = [...new Set(keys)].sort().reverse(), day = k => k.startsWith('d:');
  return [...all.filter(day).slice(0, 40), ...all.filter(k => !day(k)).slice(0, 60)];
}

/* 設定は更新日時の新しい方を使う */
export function mergeSettings(local, remote) {
  if (!remote || typeof remote !== 'object') return local;
  // 読んだおたよりの週は、どちらの端末で読んだものも残す
  const read = trimRead([...(local.letterRead || []), ...(remote.letterRead || [])]);
  const extra = read.length ? { letterRead: read } : {};
  if (local.trophies || remote.trophies) extra.trophies = mergeTrophies(local.trophies, remote.trophies);
  if (local.recitals || remote.recitals) extra.recitals = mergeRecitals(local.recitals, remote.recitals);   // 発表会の賞状
  // 買った物と、アプリを開いた日（ログインボーナス）と、音符の通帳は、どちらの端末の分も残す
  if (['own', 'vis', 'led'].some(k => local[k] || remote[k])) Object.assign(extra, mergeShop(local, remote));
  if (local.guests || remote.guests) extra.guests = mergeGuests(local.guests, remote.guests);   // お客さんに会った記録も、どちらの分も残す
  // 家の中をまだ飾っていない端末（room がない・null）が、飾った端末の並べ方を消さないように
  if (!local.room !== !remote.room) extra.room = local.room || remote.room;
  if ((remote.updated_at || '') > (local.updated_at || '')) {
    return Object.assign({}, local, remote, { custom: Object.assign({}, local.custom, remote.custom || {}) }, extra);
  }
  return Object.keys(extra).length ? Object.assign({}, local, extra) : local;
}

export class DriveSync {
  constructor({ getData, setData, onState, onBooted }) {
    this.getData = getData;   // () => { settings, answers }
    this.setData = setData;   // ({ settings, answers }) => void
    this.onState = onState || (() => {});
    this.onBooted = onBooted || (() => {});   // 起動時の同期が終わった（booting が false になった）
    this.st = loadState();
    this.busy = false;
    this.timer = null;
    this.GA = window.TechoGoogle ? window.TechoGoogle.create({ site: 'piano', clientId: () => DEFAULT_CLIENT_ID }) : null;
    this.state = this.st.linked ? 'need' : 'off';
    this.booting = !!this.GA && this.st.linked;   // 起動時の同期が終わるまで true（startup）
  }

  get available() { return !!this.GA; }
  get linked() { return this.st.linked; }
  get lastSync() { return this.st.lastSync; }

  set(state, msg) {
    if (this.GA) this.GA.note(state);
    this.state = state;
    this.onState(state, msg);
  }

  hasToken() {
    const t = this.GA && this.GA.token();
    return !!(t && t.e > Date.now() + 60000);
  }

  /* 起動時：Google から戻ってきた直後のエラー表示と同期。
   * Google のログイン（トークン）は1時間で切れるので、切れる前・開いたとき・画面に戻ったときに、
   * 共通ファイルが見えない枠で取り直す（画面は動かない）。残っている変更も、開いている間の見回りで送る */
  startup() {
    if (!this.GA) return;
    const m = this.GA.message();
    if (m) this.set('bad', m);
    if (this.st.linked) this.bootWait(5000);
    const was = this.leaveMark();
    this.GA.boot(() => this.st.linked, () => {
      const p = this.st.linked || this.justReturned() ? this.sync(false) : Promise.resolve(false);
      // このあと boot が、画面ごとのログインの更新（ページが開き直る）をすることがある。始めたかどうかを見てから知らせる
      p.then(() => setTimeout(() => { if (this.booting) { if (this.leaveMark() !== was) this.bootWait(6000); else this.bootEnd(); } }, 0));
      return p;
    });
  }
  /* 起動時の同期が終わるまで booting。画面ごとのログインの更新でページが開き直ると、出したばかりの窓が消えてしまうので、
   * ログインボーナスはこの間は出さない。通信がおそくても、ms たったら待つのをやめる */
  bootWait(ms) {
    this.booting = true;
    clearTimeout(this.bootTimer);
    this.bootTimer = setTimeout(() => this.bootEnd(), ms);
  }
  bootEnd() {
    clearTimeout(this.bootTimer);
    if (!this.booting) return;
    this.booting = false;
    this.onBooted();
  }
  /* 共通ファイルが、画面ごとのログインに出る直前に書く印（変わったら、これからページが動く） */
  leaveMark() { try { return localStorage.getItem('piano_gauth_state'); } catch (e) { return null; } }

  /* 「戻る」などで、止まっていたページがそのまま復元されたとき */
  restored() {
    this.busy = false;
    if (this.st.linked) this.sync(false);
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
    if (this.busy) return false;
    if (await this.GA.ensure(true)) return this.sync(true);   // 画面を動かさずに取り直せたら、そのまま同期
    if (navigator.onLine === false) throw new Error('いまは通信できません。記録はこの端末に残り、つながったら自動で同期します');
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
    this.busy = true;
    this.set('busy');
    if (!(await this.GA.ensure(interactive))) {
      this.busy = false;
      this.set(this.GA.failState());
      return interactive ? this.connect() : false;
    }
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
      this.set(interactive ? 'bad' : this.GA.failState(e), e && e.message);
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
    const go = () => { if (this.busy) { this.timer = setTimeout(go, 1000); return; } this.sync(false); };   // 送っている間の記録は、終わってから送る
    this.timer = setTimeout(go, 2500);
  }
}
