# 『数と形の不思議館 — MATH WONDER LAB』デスクトップ版 v1.1.1

Windows / Mac / Linux で使える、完全オフラインのデスクトップ版です。無料で公開しています。

- ダウンロード: https://github.com/jkj7vv2nd7-lang/math-wonder-lab/releases
- Web版（無料）: https://jkj7vv2nd7-lang.github.io/math-wonder-lab/
- 紹介記事: https://note.com/novel_violet9394/n/n85bb8a51d989
- 収録内容はWeb版と同じ全12章の数学実験（日英切替）です。公式を覚える前に、宇宙のバグを触ってみてください。

## デスクトップ版の機能

- 前回の続きから開く（ウィンドウの位置・大きさと、読んでいた場所を覚えます）
- 文字サイズの調整（左下の A− / A＋、80〜140%。メニューと Ctrl/⌘ + ＋/−/0 でも）
- 進捗の書き出し・読み込み（JSON。Web版とまったく同じ形式なので、Web版との受け渡しにも使えます）
- 表示中の画面をPDFに保存（左下の PDF ボタン／メニュー）。探究修了証のPDF保存もメニューから
- メニューバー（ファイル／表示／ヘルプ）。外部リンクは既定のブラウザで開きます

## 初回起動の警告について

個人制作のためOSの署名を付けていません。初回起動時に警告が出ることがあります。

- Windows: 「Windows によって PC が保護されました」→「詳細情報」→「実行」
- Mac: アプリを右クリック→「開く」。開けないときはターミナルで `xattr -cr "/Applications/数と形の不思議館.app"` を実行してください。
- Linux: AppImage は実行権限を付けて起動、または deb をインストールしてください。

※ 音声入力（マイクで章へ移動）はデスクトップ版では使えない場合があります。タッチ・マウス・ボタンでの操作は使えます。
※ 読み上げ（「🔊 聞く」）はOSの音声合成を使います。Linuxでは speech-dispatcher と espeak-ng が必要です（deb版をインストールすると一緒に入ります。AppImage版で声が出ないときは、この2つを入れてください）。
※ 進捗・XP・メモ・チェックはご自分のPCの中だけに保存されます（保存キー `math_wonder_lab_v1` 等。Web版と同じキーです）。
※ インターネット接続なしで使えます（外部通信はありません）。

不具合が出るかもしれません。実際にご使用の際に不具合がありましたら、note紹介記事のコメント欄からお知らせください。

## ビルド

```sh
cd desktop
npm install
npm run prepare     # ルートの index.html からオフライン版 app/index.html を生成
npm run dist:linux  # または dist:win / dist:mac
```

Web版 `index.html` 自体は変更しません。デスクトップ版は生成時に
`app/assets/desktop.css` / `desktop.js` を差し込むだけです。
