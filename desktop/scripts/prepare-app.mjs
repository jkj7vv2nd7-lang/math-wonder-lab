// ルートの index.html（Web版）から、オフライン用デスクトップ版 app/index.html を生成する。
// Web版 index.html 自体は変更しない。保存キー math_wonder_lab_v1 等は不変。
// Tailwind CSS / Three.js は Web版HTML内に同梱済みのため、ここでは
// デスクトップ用CSS/JSの差し込みと、manual・アイコンのコピーだけを行う。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const desktopDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const appDir = path.join(desktopDir, 'app');

// リポジトリ内では desktop/ の親がルート。手元の作業フォルダでは
// math-wonder-desktop/ の隣の math-wonder-lab/ がルートになる。
function findRoot() {
  const candidates = [
    process.env.MATH_WONDER_ROOT,
    path.dirname(desktopDir),
    path.join(path.dirname(desktopDir), 'math-wonder-lab'),
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'index.html')) && fs.existsSync(path.join(c, 'icon-512.png'))) return c;
  }
  throw new Error('Web版ルート（index.html / icon-512.png）が見つかりません: ' + candidates.join(', '));
}
const repoRoot = findRoot();
fs.mkdirSync(path.join(appDir, 'assets'), { recursive: true });
fs.mkdirSync(path.join(desktopDir, 'build'), { recursive: true });

// Windowsチェックアウトでは改行がCRLFになるため、置換前にLFへ正規化する
let html = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8').replace(/\r\n?/g, '\n');

for (const key of ['math_wonder_lab_v1', 'math_wonder_curr_v1', 'math_wonder_xp_v1', 'math_wonder_note_v1', 'math_wonder_daily_done']) {
  if (!html.includes(key)) throw new Error('保存キーが見つかりません: ' + key);
}
// 外部通信の入口（外部src/href）が混入していたら止める。og:url等のmetaは対象外。
const external = [...html.matchAll(/(?:src|href)\s*=\s*["'](https?:\/\/[^"']+|\/\/[^"']+)["']/g)].map(m => m[1]);
if (external.length) throw new Error('外部参照が含まれています: ' + external.join(', '));
if (!html.includes('</head>')) throw new Error('</head> が見つかりません');
if (html.includes('assets/desktop.js')) throw new Error('デスクトップ用JSが既に差し込まれています（二重生成の疑い）');

html = html.replace('</head>',
  '  <link rel="stylesheet" href="assets/desktop.css" />\n' +
  '  <script defer src="assets/desktop.js"></script>\n</head>');
fs.writeFileSync(path.join(appDir, 'index.html'), html);

// manual.html: 「アプリを開く」リンク ./ を index.html へ（file:// ではフォルダを開いてしまうため）
let manual = fs.readFileSync(path.join(repoRoot, 'manual.html'), 'utf8').replace(/\r\n?/g, '\n');
manual = manual.replaceAll('href="./"', 'href="index.html"');
fs.writeFileSync(path.join(appDir, 'manual.html'), manual);

for (const icon of ['icon-180.png', 'icon-192.png', 'icon-512.png']) {
  fs.copyFileSync(path.join(repoRoot, icon), path.join(appDir, icon));
}
// electron-builder 用アイコン（既存 icon-512.png をそのまま使う）
fs.copyFileSync(path.join(repoRoot, 'icon-512.png'), path.join(desktopDir, 'build', 'icon.png'));
console.log('prepare-app: app/index.html generated,', html.length, 'chars, root =', repoRoot);
