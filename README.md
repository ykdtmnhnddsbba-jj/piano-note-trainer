# Piano Note Trainer

ピアノのための、まいにちの譜読み・音感トレーニング Web アプリ。

- 五線譜（ト音記号・ヘ音記号・大譜表）に出た音符の音名を、白鍵の形のボタンで答える
- 初級（加線なし）〜発展（広い音域）、音域の個別指定
- まちがえた音・遅い音ほど出やすい出題、まちがえた音だけの復習
- ピアノ音（Salamander Grand Piano の録音、平均律 A4=440Hz に補正）
- 音を聴いて答える音感トレーニング、楽譜と音を同時に出すモード
- 音声回答（Web Speech API、日本語。聞き取れなかった回はまちがいと分けて記録）
- 成績：日別グラフ・鍵盤マップ（88鍵）・モード別・苦手ランキング、苦手克服モード
- Google ドライブ同期（`piano-note-trainer-data.json`）
- ♯・♭・♮（臨時記号）と調号（15調）。黒鍵ボタンで回答、異名同音は同じ鍵盤として正解
- 大譜表で上下同時に2音（上段→下段の順に回答）
- 電子ピアノの鍵盤で回答（Web MIDI API）
- 連続日数・1日の目標
- テーマ3種（夜更けの鍵盤 / レトロ喫茶 / ポップ鍵盤）

公開先：GitHub Pages（`main` ブランチの root）。ビルド不要の静的サイト。

## 構成

| ファイル | 役割 |
|---|---|
| `index.html` / `css/style.css` | 画面 |
| `js/theory.js` | 音楽理論（音名・MIDI・周波数・五線の位置・加線）。すべての音はここを通る |
| `js/staff.js` | VexFlow による五線譜の描画 |
| `js/quiz.js` | 出題候補・重み付きの出題・まとめ |
| `js/audio.js` | ピアノ音源（Web Audio API）。サンプルの選び方と再生速度・音程補正 |
| `samples/piano/` | Salamander Grand Piano V3 の MP3（CC BY 3.0、Alexander Holm） |
| `tools/measure_pitch.py` | サンプルの実際の高さを測る（補正値の出どころ） |
| `js/speech.js` | 音声回答。聞き取った文字 → 音名の言い換え表 |
| `js/stats.js` | 成績の集計（日別・鍵盤マップ・苦手） |
| `js/sync.js` | Google ドライブ同期（`../portal/lib/techo-google.js` を共用、リダイレクト方式。1時間で切れるログインは、共通ファイルが見えない枠で自動更新する） |
| `js/midi.js` | 電子ピアノ（Web MIDI）。メッセージの読み取りと判定 |
| `js/store.js` | 端末への保存（キーは `pnt_` 始まり）・書き出し/読み込み |
| `js/app.js` | 画面の流れ |
| `test/` | `npm test`（Node の test runner）。理論・描画位置（全音域）・出題の検証 |

## 音楽理論の検証

`test/theory.test.mjs` は手で作った正解表（線/間の位置、加線の本数、MIDI 番号、周波数）と照合する。
`test/audio.test.mjs` は88鍵すべてで、出る音の高さが平均律に合うかを確かめる。
`test/render.test.mjs` は VexFlow を Node 上で動かし、ピアノの全音域 A0〜C8 × ト音記号・ヘ音記号で、
符頭の高さが理論モジュールの位置と一致することを確かめる。

```
npm install
npm test
```

## 記録の形式

`pnt_answers_v1`（localStorage）に1問ずつ追記。書き出した JSON の先頭 `_readme` に各項目の意味がある。
同期は id の和集合で合わせるので、記録が消えない。

## 更新するとき

CSS/JS を変えたら `sh tools/bump-version.sh` で読み込みの版番号を付け直す（GitHub Pages は10分キャッシュするため）。

## Google ドライブ同期の準備（Google Cloud Console）

他の手帖サイトと同じ OAuth クライアントID を使う。「承認済みのリダイレクト URI」に
`https://ykdtmnhnddsbba-jj.github.io/piano-note-trainer/` を追加しておくこと（末尾の `/` まで）。

## 今後

- PWA（ホーム画面に追加・オフライン）

## クレジット

- VexFlow（MIT License）
- Salamander Grand Piano V3 — Alexander Holm（CC BY 3.0）。MP3: @audio-samples/piano-mp3-velocity8（Jan Forst）
- Bravura（SIL Open Font License）
- Zen Maru Gothic / DotGothic16（SIL Open Font License）
