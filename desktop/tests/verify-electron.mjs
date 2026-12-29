// ビルド済み Electron アプリの起動検証
// 実行: node tests/verify-electron.mjs <実行ファイルのパス>
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
let electron;
try {
  ({ _electron: electron } = await import('playwright-core'));
} catch (e) {
  ({ _electron: electron } = await import(process.env.HOME + '/workspace/kyosu-math/node_modules/playwright-core/index.mjs'));
}
const exe = process.argv[2];
if (!exe) { console.error('usage: node tests/verify-electron.mjs <executable>'); process.exit(2); }
const app = await electron.launch({ executablePath: exe, args: ['--no-sandbox', '--disable-gpu'] });
const win = await app.firstWindow();
const errors = [], external = [];
win.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
win.on('pageerror', e => errors.push(e.message));
win.on('request', r => { if (/^https?:/.test(r.url())) external.push(r.url()); });
await win.waitForTimeout(3500);
const info = await win.evaluate(() => ({
  title: document.title,
  bridge: typeof window.mathWonderDesktop,
  toolbar: !!document.getElementById('mw-toolbar'),
  hero: document.querySelector('h1')?.innerText.replace(/\s+/g, ' '),
  progress: document.getElementById('progressCount')?.textContent,
}));
await win.screenshot({ path: path.join(root, 'shots', 'electron-linux.png') });
console.log(JSON.stringify({ info, errors, external }, null, 2));
await app.close();
