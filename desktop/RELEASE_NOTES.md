# 『数と形の不思議館 — MATH WONDER LAB』デスクトップ版 v1.1.1

Windows / Mac（Appleシリコン・Intel）/ Linux で使える、完全オフラインのデスクトップ版です。無料で公開しています。

## v1.1.1 の修正

- Linux版で読み上げ（「🔊 聞く」）が無音になる不具合を直しました。あわせて、声が見つからない環境ではOS側の読み上げ（Linux: speech-dispatcher / espeak-ng、Mac: say、Windows: System.Speech）を代替として使うようにし、それでも使えない場合は画面に案内を表示します。
- deb版は speech-dispatcher と espeak-ng を一緒に入れるようにしました。

- Web版（無料）: https://jkj7vv2nd7-lang.github.io/math-wonder-lab/
- 紹介記事: https://note.com/novel_violet9394/n/n85bb8a51d989
- 収録内容はWeb版と同じ全12章の数学実験（日英切替）です。インターネット接続のない教室や移動中でも使えます。公式を覚える前に、宇宙のバグを触ってみてください。

## デスクトップ版の機能

- 前回の続きから開く（ウィンドウの位置・大きさと、読んでいた場所を覚えます）
- 文字サイズの調整（A− / A＋、80〜140%）
- 進捗の書き出し・読み込み（JSON。Web版とまったく同じ形式で、データの受け渡しにも使えます）
- 表示中の画面をPDFに保存／探究修了証をPDFに保存

## ダウンロード

- Windows: `math-wonder-lab-1.1.1-win-setup-x64.exe`（インストーラー）/ `math-wonder-lab-1.1.1-win-portable-x64.exe`（ポータブル）
- Mac: `math-wonder-lab-1.1.1-mac-arm64.dmg`（Appleシリコン）/ `math-wonder-lab-1.1.1-mac-x64.dmg`（Intel）
- Linux: `math-wonder-lab-1.1.1-linux-x86_64.AppImage` / `math-wonder-lab-1.1.1-linux-amd64.deb`

## 初回起動の警告について

個人制作のためOSの署名を付けていません。初回起動時に警告が出ることがあります。

- Windows: 「Windows によって PC が保護されました」→「詳細情報」→「実行」
- Mac: アプリを右クリック→「開く」。開けないときはターミナルで `xattr -cr "/Applications/数と形の不思議館.app"` を実行してください。
- Linux: AppImage は実行権限を付けて起動、または deb をインストールしてください。

※ 音声入力（マイクで章へ移動）はデスクトップ版では使えない場合があります。タッチ・マウス・ボタンでの操作は使えます。
※ 読み上げ（「🔊 聞く」）はOSの音声合成を使います。Linuxでは speech-dispatcher と espeak-ng が必要です（deb版をインストールすると一緒に入ります。AppImage版で声が出ないときは、この2つを入れてください）。
※ 進捗・XP・メモ・チェックはご自分のPCの中だけに保存されます。Web版から移る場合は、進捗の書き出し・読み込み（JSON）をお使いください。

不具合が出るかもしれません。実際にご使用の際に不具合がありましたら、note紹介記事のコメント欄からお知らせください。
