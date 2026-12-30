const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn, execFile } = require('child_process');

/* LinuxのChromium系は、このスイッチが無いと speech-dispatcher を使わず、
   speechSynthesis の声が空になって読み上げが無音になる（v1.1.0の不具合）。 */
if (process.platform === 'linux') app.commandLine.appendSwitch('enable-speech-dispatcher');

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


/* --- 読み上げの代替（OSのコマンド経由） ---
   Web側の speechSynthesis で対応する声が無いときに使う。
   Linux: spd-say / espeak-ng / espeak、Mac: say、Windows: System.Speech。
   どれも無い環境では ok:false を返し、画面側で案内を表示する。 */
let ttsProc = null;
let ttsEngine = '';
let macVoiceCache = null;

function findCmd(names) {
  const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  for (const name of names) {
    for (const dir of dirs) {
      const full = path.join(dir, name);
      try { fs.accessSync(full, fs.constants.X_OK); return full; } catch (e) {}
    }
  }
  return null;
}
function stopTts() {
  if (ttsProc) {
    ttsProc.__mwStopped = true;
    try { ttsProc.kill('SIGTERM'); } catch (e) {}
    ttsProc = null;
  }
  if (ttsEngine === 'spd-say') {
    /* spd-say のクライアントを止めても daemon 側が話し続けることがある */
    const spd = findCmd(['spd-say']);
    if (spd) execFile(spd, ['-C'], () => {});
  }
  ttsEngine = '';
}
function macVoice(lang) {
  if (macVoiceCache === null) {
    macVoiceCache = {};
    try {
      const out = require('child_process').execFileSync('say', ['-v', '?'], { encoding: 'utf8', timeout: 5000 });
      for (const line of out.split('\n')) {
        const m = line.match(/^(.+?)\s{2,}([a-z]{2})[_-][A-Z]{2}\b/);
        if (m && !macVoiceCache[m[2]]) macVoiceCache[m[2]] = m[1].trim();
      }
    } catch (e) {}
  }
  return macVoiceCache[lang.slice(0, 2)] || null;
}
/* Linuxの日本語は Open JTalk が最も聞き取りやすい（espeak系の日本語は
   聞き取りにくい）。deb版では open-jtalk 一式を一緒に入れる。
   使えない環境では spd-say → espeak の順に落とす。 */
function openJtalkSpec(text) {
  const cmd = findCmd(['open_jtalk']);
  if (!cmd) return null;
  const voice = '/usr/share/hts-voice/nitech-jp-atr503-m001/nitech_jp_atr503_m001.htsvoice';
  const dic = '/var/lib/mecab/dic/open-jtalk/naist-jdic';
  if (!fs.existsSync(voice) || !fs.existsSync(dic)) return null;
  const player = findCmd(['paplay', 'pw-play', 'aplay']);
  if (!player) return null;
  return { engine: 'open-jtalk', jtalk: { cmd, voice, dic, player, text } };
}
function ttsCommands(text, lang) {
  const short = lang.slice(0, 2);
  if (process.platform === 'darwin') {
    const voice = macVoice(lang);
    const rate = '175';
    const args = voice ? ['-v', voice, '-r', rate, text] : ['-r', rate, text];
    return [{ cmd: 'say', engine: 'say', args }];
  }
  if (process.platform === 'win32') {
    const script = [
      'Add-Type -AssemblyName System.Speech;',
      '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;',
      '$v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like ($env:MW_TTS_LANG.Substring(0,2) + "*") } | Select-Object -First 1;',
      'if ($v) { $s.SelectVoice($v.VoiceInfo.Name) } elseif ($env:MW_TTS_LANG -like "ja*") { exit 3 };',
      '$s.Volume = 100; $s.Rate = 0; $s.Speak($env:MW_TTS_TEXT);',
    ].join(' ');
    return [{
      cmd: 'powershell.exe', engine: 'System.Speech',
      args: ['-NoProfile', '-NonInteractive', '-Command', script],
      env: { MW_TTS_TEXT: text, MW_TTS_LANG: lang },
    }];
  }
  const specs = [];
  if (short === 'ja') { const j = openJtalkSpec(text); if (j) specs.push(j); }
  const spd = findCmd(['spd-say']);
  /* 速さ・高さは既定の自然な値にする。以前の少しゆっくり・低めの設定は
     遅く低く、おばけのような声になっていた。-w で読み終わるまで待ち、
     daemon側に残った声と次の読み上げが重ならないようにする */
  if (spd) specs.push({ cmd: spd, engine: 'spd-say', args: ['-w', '-l', short, '-r', '0', '-p', '0', text] });
  const espeak = findCmd(['espeak-ng', 'espeak']);
  if (espeak) specs.push({ cmd: espeak, engine: path.basename(espeak), args: ['-v', short, '-s', '160', '-p', '50', text] });
  return specs;
}
function runTtsSpec(spec) {
  if (spec.jtalk) return runOpenJtalk(spec);
  return new Promise((resolve) => {
    let proc;
    try {
      proc = spawn(spec.cmd, spec.args, {
        env: { ...process.env, ...(spec.env || {}) },
        stdio: ['ignore', 'ignore', 'pipe'],
      });
    } catch (e) { resolve({ ok: false, error: 'spawn-failed' }); return; }
    ttsProc = proc;
    ttsEngine = spec.engine;
    let resolved = false;
    let started = false;
    const finish = (r) => { if (!resolved) { resolved = true; resolve(r); } };
    proc.on('error', () => {
      if (ttsProc === proc) { ttsProc = null; ttsEngine = ''; }
      finish({ ok: false, error: 'spawn-failed', engine: spec.engine, started });
    });
    proc.on('exit', (code) => {
      const stopped = !!proc.__mwStopped;
      if (ttsProc === proc) { ttsProc = null; ttsEngine = ''; }
      if (!resolved) {
        /* すぐ終わった場合：正常終了なら読み上げ完了、異常なら代替失敗として返す。
           話し始める前の失敗だけ、次のエンジンへの切り替えを許す */
        if (code === 0) { finish({ ok: true, engine: spec.engine, started: true }); notifyTtsEnded(null); }
        else finish({ ok: false, error: 'tts-exit-' + code, engine: spec.engine, started });
      } else if (!stopped) {
        notifyTtsEnded(code === 0 ? null : 'tts-exit-' + code);
      }
    });
    /* 400ms生きていれば話し始めたとみなす */
    setTimeout(() => { started = true; finish({ ok: true, engine: spec.engine, started }); }, 400);
  });
}
function runOpenJtalk(spec) {
  const { cmd, voice, dic, player, text } = spec.jtalk;
  const wav = path.join(app.getPath('temp'), 'mw-tts-' + process.pid + '.wav');
  return new Promise((resolve) => {
    let proc;
    try {
      proc = spawn(cmd, ['-x', dic, '-m', voice, '-r', '1.0', '-ow', wav], {
        stdio: ['pipe', 'ignore', 'pipe'],
      });
    } catch (e) { resolve({ ok: false, error: 'spawn-failed', engine: spec.engine }); return; }
    ttsProc = proc;
    ttsEngine = spec.engine;
    let resolved = false;
    const finish = (r) => { if (!resolved) { resolved = true; resolve(r); } };
    proc.on('error', () => finish({ ok: false, error: 'spawn-failed', engine: spec.engine }));
    proc.on('exit', (code) => {
      if (proc.__mwStopped) { finish({ ok: false, error: 'stopped', engine: spec.engine }); return; }
      if (code !== 0) { finish({ ok: false, error: 'tts-exit-' + code, engine: spec.engine }); return; }
      let play;
      try {
        play = spawn(player, [wav], { stdio: ['ignore', 'ignore', 'pipe'] });
      } catch (e) { finish({ ok: false, error: 'spawn-failed', engine: spec.engine, started: false }); return; }
      ttsProc = play;
      /* 再生を始めた後は、失敗しても別エンジンで読み直さない（速さ・声が途中で変わるため） */
      play.on('error', () => {
        if (ttsProc === play) { ttsProc = null; ttsEngine = ''; }
        finish({ ok: false, error: 'spawn-failed', engine: spec.engine, started: true });
      });
      play.on('exit', (pcode) => {
        const stopped = !!play.__mwStopped;
        if (ttsProc === play) { ttsProc = null; ttsEngine = ''; }
        try { fs.unlinkSync(wav); } catch (e) {}
        if (!resolved) {
          if (pcode === 0) { finish({ ok: true, engine: spec.engine, started: true }); notifyTtsEnded(null); }
          else finish({ ok: false, error: 'tts-exit-' + pcode, engine: spec.engine, started: true });
        } else if (!stopped) {
          notifyTtsEnded(pcode === 0 ? null : 'tts-exit-' + pcode);
        }
      });
      setTimeout(() => finish({ ok: true, engine: spec.engine, started: true }), 400);
    });
    try { proc.stdin.end(text + '\n'); } catch (e) {}
  });
}
ipcMain.handle('mw:tts-speak', async (_e, text, lang) => {
  stopTts();
  const specs = ttsCommands(String(text || '').slice(0, 1000), String(lang || 'ja-JP'));
  if (!specs.length) return { ok: false, error: 'no-tts-engine' };
  let last = null;
  for (const spec of specs) {
    last = await runTtsSpec(spec);
    /* 話し始めたエンジンで最後まで通す。途中で別エンジンに切り替えると
       速さと声が変わって聞き取りにくくなるため、切り替えは開始前の失敗だけ */
    if (last.ok || last.error === 'stopped' || last.started) return last;
  }
  return last;
});
function notifyTtsEnded(error) {
  if (win && !win.isDestroyed()) win.webContents.send('mw:tts-ended', { error: error || null });
}
ipcMain.handle('mw:tts-stop', async () => { stopTts(); return { ok: true }; });
app.on('before-quit', stopTts);

app.whenReady().then(() => { buildMenu(); createWindow(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
