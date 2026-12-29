// デスクトップ版 app/index.html の検証（PC1280 / スマホ390・実座標タッチ）
// 実行: node tests/verify.mjs   （要: playwright-core と Chromium）
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch (e) {
  ({ chromium } = await import(process.env.HOME + '/workspace/kyosu-math/node_modules/playwright-core/index.mjs'));
}
const exe = process.env.CHROME_EXE ||
  process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const url = 'file://' + path.join(root, 'app', 'index.html');
fs.mkdirSync(path.join(root, 'shots'), { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
const results = {};
for (const [name, vp, touch] of [
  ['pc1280', { width: 1280, height: 860 }, false],
  ['mobile390', { width: 390, height: 844 }, true],
]) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const errors = [], external = [], failed = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) external.push(r.url()); });
  page.on('requestfailed', r => failed.push(r.url() + ' ' + (r.failure()?.errorText || '')));
  page.on('dialog', d => d.accept());
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const info = await page.evaluate(() => ({
    title: document.title,
    toolbar: !!document.getElementById('mw-toolbar'),
    hero: document.querySelector('h1')?.innerText.replace(/\s+/g, ' '),
    progress: document.getElementById('progressCount')?.textContent,
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    bridge: typeof window.mathWonderDesktop,
  }));
  await page.screenshot({ path: path.join(root, 'shots', name + '-home.png') });
  results[name] = { info, errors, external, failed };

  if (name === 'pc1280') {
    await page.click('#mw-font-up'); await page.click('#mw-font-up');
    results.fontAfter2Up = await page.evaluate(() => ({
      rootPx: document.documentElement.style.fontSize,
      prefs: localStorage.getItem('math_wonder_desktop_prefs_v1'),
    }));
    await page.evaluate(() => {
      localStorage.setItem('math_wonder_lab_v1', JSON.stringify({ lens: 'kids', stamps: { ch1: true, ch2: true } }));
      localStorage.setItem('math_wonder_xp_v1', '300');
      localStorage.setItem('math_wonder_note_v1', 'テストメモ');
    });
    const dlPromise = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await page.click('#mw-export');
    const dl = await dlPromise;
    if (dl) { await dl.saveAs('/tmp/mw-export.json'); results.exportFile = fs.readFileSync('/tmp/mw-export.json', 'utf8'); }
    await page.evaluate(() => {
      ['math_wonder_lab_v1', 'math_wonder_xp_v1', 'math_wonder_note_v1'].forEach(k => localStorage.removeItem(k));
    });
    const fcPromise = page.waitForEvent('filechooser', { timeout: 5000 });
    await page.click('#mw-import');
    const fc = await fcPromise;
    await fc.setFiles('/tmp/mw-export.json');
    await page.waitForTimeout(2500);
    results.afterImport = await page.evaluate(() => ({
      lab: localStorage.getItem('math_wonder_lab_v1'),
      xp: localStorage.getItem('math_wonder_xp_v1'),
      note: localStorage.getItem('math_wonder_note_v1'),
      progress: document.getElementById('progressCount')?.textContent,
    }));
    // 前回の続き（スクロール復元）
    await page.evaluate(() => document.getElementById('ch2').scrollIntoView());
    await page.waitForTimeout(1200);
    results.scrollSaved = await page.evaluate(() => ({
      y: Math.round(window.scrollY),
      prefs: localStorage.getItem('math_wonder_desktop_prefs_v1'),
    }));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2000);
    results.scrollRestored = await page.evaluate(() => ({
      y: Math.round(window.scrollY),
      toast: document.getElementById('toastText')?.textContent,
    }));
    await page.screenshot({ path: path.join(root, 'shots', 'pc1280-restored.png') });
    // 表示中画面PDFの印刷CSS（printメディアで対象章だけ残るか）
    await page.evaluate(() => {
      const t = document.getElementById('ch2');
      t.classList.add('mw-print-target');
      document.body.classList.add('mw-print-screen');
    });
    await page.emulateMedia({ media: 'print' });
    results.printScreen = await page.evaluate(() => ({
      ch2: getComputedStyle(document.getElementById('ch2')).display,
      ch1: getComputedStyle(document.getElementById('ch1')).display,
      header: getComputedStyle(document.querySelector('header')).display,
      toolbar: getComputedStyle(document.getElementById('mw-toolbar')).display,
    }));
    await page.pdf({ path: path.join(root, 'shots', 'pc1280-print-ch2.pdf'), format: 'A4', printBackground: true });
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => {
      document.getElementById('ch2').classList.remove('mw-print-target');
      document.body.classList.remove('mw-print-screen');
      window.scrollTo(0, 0);
    });
    results.pcErrorsFinal = errors; results.pcExternalFinal = external; results.pcFailedFinal = failed;
  } else {
    // 実座標タッチでEN切替
    const box = await page.locator('#langToggleBtn').boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(1500);
    results.mobileEn = await page.evaluate(() => ({
      title: document.title,
      langBtn: document.getElementById('langToggleBtn')?.textContent,
      toolbar: !!document.getElementById('mw-toolbar'),
    }));
    await page.screenshot({ path: path.join(root, 'shots', 'mobile390-en.png') });
    results.mobileErrorsFinal = errors; results.mobileExternalFinal = external;
  }
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(results, null, 2));
