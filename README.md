# 数と形の不思議館 — MATH WONDER LAB

素数・確率・フーリエ・カオスなど、12章の数学実験を触って・動かして・描いて・聴いて楽しめる、日英切替のWebアプリです。

Math Wonder Lab is a bilingual (Japanese / English) web app with twelve hands-on mathematics labs — primes, probability, Fourier drawing, chaos and more — to touch, move, draw and listen to.

## 内容 / What's inside

- 12章の実験：素数螺旋、三平方の定理とモンテカルロ法によるπ、モンティ・ホール問題、2次関数、フーリエ描画、微分・積分、2×2行列、マンデルブロ集合とジュリア集合、黄金角のひまわり、オイラーの等式、二重振り子、ライフゲーム
- 解説レベル切替「難易度レンズ（直感／しくみ／深淵）」— Intuition / How It Works / Deep Dive
- 大人の日常ラボ（72の法則、重ね引き、検査の陽性的中率）、誕生日DNA（素因数分解・コラッツ予想・πの中の月日）、聴く数学（オルゴール）
- 系統マップ（Topic Map）、ミニドリル、今日の1問、3D立体ラボ、探究修了証の印刷、進捗JSONの書き出し・読み込み
- ガイド「パイくん（Pi）」の読み上げと、対応ブラウザでの音声入力による章移動

## 使い方 / How to use

- 右上の **EN / 日本語** ボタンで言語を切り替えられます。Use the **EN / 日本語** button at the top right to switch languages.
- まずは「直感（Intuition）」レンズで各章の実験を触ってみてください。Start with the Intuition lens and play with each experiment.
- 詳しくは [manual.html](manual.html) をご覧ください。See [manual.html](manual.html) for the full manual.

## 技術・プライバシー / Technical notes & privacy

- 単一HTML（`index.html`）で動作します。Tailwind CSS と Three.js はファイル内に同梱しているため、ページを開いた後の外部通信はありません（フォントも端末標準のものを使います）。
- 進捗・XP・メモ・チェックは、この端末のブラウザ内（localStorage）にだけ保存されます。サーバーへ送信されることはありません。
- ただし音声認識はブラウザと端末の機能を使うため、ブラウザによっては音声が外部の音声認識サービスで処理される場合があります。音声入力を使わなければ、この処理は行われません。
- 音声認識・読み上げの可否と声質は、ブラウザと端末に依存します。使えない環境でも、すべての実験はタッチとボタンで楽しめます。
- ページを開くにはインターネット接続が必要です（ファイルを保存して開く場合を除きます）。

- The app runs from a single HTML file (`index.html`). Tailwind CSS and Three.js are bundled inside the file, so after the page loads it makes no external requests; fonts are your device's system fonts.
- Progress, XP, notes and checks are stored only in your browser (localStorage) on your device and are never sent to a server.
- Voice recognition, however, uses your browser's built-in feature; depending on the browser, your voice may be processed by an external speech service. If you never use voice input, this never happens.
- Speech recognition and read-aloud depend on your browser and device. Every experiment works fully with touch and buttons alone.
- An internet connection is needed to open the page (unless you save the file and open it locally).

## 注意 / Please note

- 不具合が出るかもしれません。実際にご使用の際に不具合がありましたらコメント欄からお知らせください。
- There may be bugs. If you run into one while using the app, please let us know in the comments.

## ライセンス / Licences

- Tailwind CSS 3.4.17 (MIT License), Three.js r128 (MIT License) — both inlined in `index.html` with licence notes.
- アイコン・OG画像は自前生成のオリジナル画像です。Icons and the OG image are original, self-generated artwork.
