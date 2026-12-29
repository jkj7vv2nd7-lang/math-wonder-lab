const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const WEB_URL = 'https://jkj7vv2nd7-lang.github.io/math-wonder-lab/';
const NOTE_URL = 'https://note.com/novel_violet9394/n/n85bb8a51d989';

let win = null;
const boundsFile = () => path.join(app.getPath('userData'), 'window-state.json');

function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(boundsFile(), 'utf8'));
    if (b && b.width >= 700 && b.height >= 500) return b;
  } catch (e) {}
  return { width: 1280, height: 860 };
}
function saveBounds() {
  if (!win || win.isDestroyed()) return;
  try {
    const b = win.getBounds();
    fs.writeFileSync(boundsFile(), JSON.stringify({ ...b, maximized: win.isMaximized() }));
  } catch (e) {}
}

function createWindow() {
  const b = loadBounds();
  win = new BrowserWindow({
    width: b.width, height: b.height,
    x: typeof b.x === 'number' ? b.x : undefined,
    y: typeof b.y === 'number' ? b.y : undefined,
    minWidth: 380, minHeight: 520,
    title: '数と形の不思議館 — MATH WONDER LAB',
    icon: path.join(__dirname, '..', 'app', 'icon-512.png'),
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  if (b.maximized) win.maximize();
  win.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
  /* 外部リンクは既定ブラウザへ（アプリ内では開かない） */
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); shell.openExternal(url); }
  });
  let t = null;
  const queueSave = () => { clearTimeout(t); t = setTimeout(saveBounds, 400); };
  win.on('resize', queueSave);
  win.on('move', queueSave);
  win.on('close', saveBounds);
}

function send(js) { if (win) win.webContents.executeJavaScript(js).catch(() => {}); }

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'ファイル',
      submenu: [
        { label: '進捗を書き出す…', accelerator: 'CmdOrCtrl+E', click: () => send('window.__mwDesktop && window.__mwDesktop.doExport()') },
        { label: '進捗を読み込む…', accelerator: 'CmdOrCtrl+Shift+E', click: () => send('window.__mwDesktop && window.__mwDesktop.doImport()') },
        { type: 'separator' },
        { label: '表示中の画面をPDFに保存…', accelerator: 'CmdOrCtrl+P', click: () => send('window.__mwDesktop && window.__mwDesktop.doPdf()') },
        { label: '探究修了証をPDFに保存…', click: () => send('window.__mwDesktop && window.__mwDesktop.doCertPdf()') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit', label: '終了' },
      ],
    },
    {
      label: '表示',
      submenu: [
        { label: '文字を大きく', accelerator: 'CmdOrCtrl+=', click: () => send('window.__mwDesktop && window.__mwDesktop.stepFont(10)') },
        { label: '文字を小さく', accelerator: 'CmdOrCtrl+-', click: () => send('window.__mwDesktop && window.__mwDesktop.stepFont(-10)') },
        { label: '文字サイズを戻す', accelerator: 'CmdOrCtrl+0', click: () => send('window.__mwDesktop && window.__mwDesktop.resetFont()') },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全画面表示' },
        { role: 'reload', label: '再読み込み' },
      ],
    },
    {
      label: 'ヘルプ',
      submenu: [
        { label: '操作マニュアルを開く', click: () => { if (win) win.loadFile(path.join(__dirname, '..', 'app', 'manual.html')); } },
        { label: '不思議館に戻る', click: () => { if (win) win.loadFile(path.join(__dirname, '..', 'app', 'index.html')); } },
        { type: 'separator' },
        { label: 'Web版を開く（ブラウザ）', click: () => shell.openExternal(WEB_URL) },
        { label: 'note紹介記事を開く（ブラウザ）', click: () => shell.openExternal(NOTE_URL) },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle('mw:export-progress', async (_e, name, text) => {
  const r = await dialog.showSaveDialog(win, {
    title: '進捗を書き出す',
    defaultPath: name || 'math_wonder_lab_backup.json',
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (r.canceled || !r.filePath) return { ok: false };
  fs.writeFileSync(r.filePath, String(text), 'utf8');
  return { ok: true };
});

ipcMain.handle('mw:import-progress', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: '進捗を読み込む',
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (r.canceled || !r.filePaths[0]) return { ok: false };
  const st = fs.statSync(r.filePaths[0]);
  if (st.size > 1000000) return { ok: false, error: 'too-large' };
  return { ok: true, text: fs.readFileSync(r.filePaths[0], 'utf8') };
});

ipcMain.handle('mw:save-pdf', async (_e, name) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'PDFに保存',
    defaultPath: name || 'math-wonder-lab.pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (r.canceled || !r.filePath) return { ok: false };
  const data = await win.webContents.printToPDF({
    pageSize: 'A4', printBackground: true,
    margins: { top: 0.5, bottom: 0.5, left: 0.6, right: 0.6 },
  });
  fs.writeFileSync(r.filePath, data);
  return { ok: true };
});

app.whenReady().then(() => { buildMenu(); createWindow(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
