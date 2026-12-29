# 『数と形の不思議館 — MATH WONDER LAB』デスクトップ版 v1.1.0

Windows / Mac（Appleシリコン・Intel）/ Linux で使える、完全オフラインのデスクトップ版です。無料で公開しています。

- Web版（無料）: https://jkj7vv2nd7-lang.github.io/math-wonder-lab/
- 紹介記事: https://note.com/novel_violet9394/n/n85bb8a51d989
- 収録内容はWeb版と同じ全12章の数学実験（日英切替）です。インターネット接続のない教室や移動中でも使えます。公式を覚える前に、宇宙のバグを触ってみてください。

## デスクトップ版の機能

- 前回の続きから開く（ウィンドウの位置・大きさと、読んでいた場所を覚えます）
- 文字サイズの調整（A− / A＋、80〜140%）
- 進捗の書き出し・読み込み（JSON。Web版とまったく同じ形式で、データの受け渡しにも使えます）
- 表示中の画面をPDFに保存／探究修了証をPDFに保存

## ダウンロード

- Windows: `math-wonder-lab-1.1.0-win-setup-x64.exe`（インストーラー）/ `math-wonder-lab-1.1.0-win-portable-x64.exe`（ポータブル）
- Mac: `math-wonder-lab-1.1.0-mac-arm64.dmg`（Appleシリコン）/ `math-wonder-lab-1.1.0-mac-x64.dmg`（Intel）
- Linux: `math-wonder-lab-1.1.0-linux-x86_64.AppImage` / `math-wonder-lab-1.1.0-linux-amd64.deb`

## 初回起動の警告について

個人制作のためOSの署名を付けていません。初回起動時に警告が出ることがあります。

- Windows: 「Windows によって PC が保護されました」→「詳細情報」→「実行」
- Mac: アプリを右クリック→「開く」。開けないときはターミナルで `xattr -cr "/Applications/数と形の不思議館.app"` を実行してください。
- Linux: AppImage は実行権限を付けて起動、または deb をインストールしてください。

※ 音声入力（マイクで章へ移動）はデスクトップ版では使えない場合があります。読み上げと、タッチ・マウス・ボタンでの操作は使えます。
※ 進捗・XP・メモ・チェックはご自分のPCの中だけに保存されます。Web版から移る場合は、進捗の書き出し・読み込み（JSON）をお使いください。

不具合が出るかもしれません。実際にご使用の際に不具合がありましたら、note紹介記事のコメント欄からお知らせください。
