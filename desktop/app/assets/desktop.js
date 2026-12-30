/* 『数と形の不思議館 — MATH WONDER LAB』デスクトップ版の追加機能。
   本体の保存キー（math_wonder_lab_v1 等）は変更しない。
   進捗JSONはWeb版とまったく同じ5キーの形式で書き出し・読み込みする。
   デスクトップ用設定は別キー math_wonder_desktop_prefs_v1 に保存する。 */
(function () {
  'use strict';
  var PREFS_KEY = 'math_wonder_desktop_prefs_v1';
  var BACKUP_KEYS = ['math_wonder_lab_v1', 'math_wonder_curr_v1', 'math_wonder_xp_v1', 'math_wonder_note_v1', 'math_wonder_daily_done'];
  var bridge = window.mathWonderDesktop || null;

  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch (e) { return {}; }
  }
  var prefs = loadPrefs();
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }
  function isEn() {
    try { return window.__mwLang === 'en' || localStorage.getItem('math_wonder_lang_v1') === 'en'; }
    catch (e) { return false; }
  }
  function toast(msg) {
    var el = document.getElementById('toast');
    var text = document.getElementById('toastText');
    if (!el || !text) return;
    text.textContent = msg;
    el.classList.add('show');
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  /* --- 文字サイズ（80〜140%） --- */
  var fontScale = Math.min(140, Math.max(80, prefs.fontScale || 100));
  function applyFont() {
    document.documentElement.style.fontSize = (16 * fontScale / 100) + 'px';
  }
  applyFont();
  function stepFont(d) {
    fontScale = Math.min(140, Math.max(80, fontScale + d));
    prefs.fontScale = fontScale; savePrefs();
    /* 本体の二値トグル（font-lg）と競合しないよう、段階調整側に寄せる */
    document.documentElement.classList.remove('font-lg');
    try { localStorage.setItem('math_wonder_fontlg', '0'); } catch (e) {}
    var btn = document.getElementById('fontToggleBtn');
    if (btn) btn.textContent = 'A+';
    applyFont();
    toast((isEn() ? 'Text size ' : '文字サイズ ') + fontScale + '%');
  }
  function resetFont() { stepFont(100 - fontScale); }

  /* --- 進捗の書き出し / 読み込み（Web版と同じ形式） --- */
  function exportData() {
    var dump = {};
    BACKUP_KEYS.forEach(function (k) {
      try { dump[k] = localStorage.getItem(k); } catch (e) { dump[k] = null; }
    });
    return JSON.stringify(dump, null, 2);
  }
  function importData(text) {
    if (text.length > 1000000) throw new Error('too-large');
    var data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('invalid');
    var applied = 0;
    BACKUP_KEYS.forEach(function (k) {
      var v = data[k];
      if (v === null || v === undefined) return;
      if (typeof v !== 'string') v = JSON.stringify(v);
      if (v.length > 200000) return;
      if (k === 'math_wonder_xp_v1') {
        var n = parseInt(v, 10);
        if (!Number.isFinite(n)) return;
        v = String(Math.min(100000, Math.max(0, n)));
      }
      if (k === 'math_wonder_lab_v1' || k === 'math_wonder_curr_v1') {
        try {
          var o = JSON.parse(v);
          if (!o || typeof o !== 'object' || Array.isArray(o)) return;
        } catch (e) { return; }
      }
      localStorage.setItem(k, v);
      applied++;
    });
    if (!applied) throw new Error('invalid');
  }
  function doExport() {
    var name = 'math_wonder_lab_backup.json';
    if (bridge && bridge.exportProgress) {
      bridge.exportProgress(name, exportData()).then(function (r) {
        if (r && r.ok) toast(isEn() ? 'Progress backup saved.' : '進捗バックアップを保存しました');
      }).catch(function () {});
      return;
    }
    var blob = new Blob([exportData()], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast(isEn() ? 'Progress backup saved.' : '進捗バックアップを保存しました');
  }
  function confirmAndImport(text) {
    var msg = isEn()
      ? 'Replace your current progress, XP and notes with the file contents?'
      : 'いまの進捗・XP・メモを、ファイルの内容で置き換えます。よろしいですか？';
    if (!window.confirm(msg)) return;
    try {
      importData(text);
      toast(isEn() ? 'Progress restored. Reloading…' : '進捗を復元しました。再読み込みします');
      setTimeout(function () { location.reload(); }, 700);
    } catch (e) {
      toast(isEn() ? 'That file could not be read.' : 'そのファイルは読み込めませんでした');
    }
  }
  function doImport() {
    if (bridge && bridge.importProgress) {
      bridge.importProgress().then(function (r) {
        if (!r || !r.ok) {
          if (r && r.error === 'too-large') toast(isEn() ? 'That file is too large.' : 'ファイルが大きすぎます');
          return;
        }
        confirmAndImport(r.text);
      }).catch(function () {});
      return;
    }
    var input = document.createElement('input');
    input.type = 'file'; input.accept = 'application/json,.json';
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      if (!f) return;
      if (f.size > 1000000) { toast(isEn() ? 'That file is too large.' : 'ファイルが大きすぎます'); return; }
      f.text().then(confirmAndImport);
    });
    input.click();
  }

  /* --- PDF保存 --- */
  function currentSection() {
    var mid = window.innerHeight / 2;
    var best = null, bestDist = Infinity;
    document.querySelectorAll('section').forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.height === 0) return;
      var dist = (r.top <= mid && r.bottom >= mid) ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
      if (dist < bestDist) { bestDist = dist; best = s; }
    });
    return best;
  }
  function savePdfWithClass(bodyClass, target, name, doneMsg) {
    if (target) target.classList.add('mw-print-target');
    document.body.classList.add(bodyClass);
    var done = function () {
      document.body.classList.remove(bodyClass);
      if (target) target.classList.remove('mw-print-target');
    };
    /* レイアウト反映を待ってから印刷する */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (bridge && bridge.savePdf) {
          bridge.savePdf(name).then(function (r) {
            done();
            if (r && r.ok) toast(doneMsg);
          }).catch(done);
        } else {
          setTimeout(function () { window.print(); done(); }, 60);
        }
      });
    });
  }
  function doPdf() {
    var target = currentSection();
    var id = (target && target.id) ? target.id.replace(/[^a-zA-Z0-9_-]/g, '') : 'screen';
    savePdfWithClass('mw-print-screen', target, 'math-wonder-lab-' + id + '.pdf',
      isEn() ? 'PDF saved.' : '表示中の画面をPDFに保存しました');
  }
  function doCertPdf() {
    /* 修了証は本体の印刷CSS（修了証だけを1ページ）がそのまま効く */
    savePdfWithClass('mw-print-cert', null, 'math-wonder-lab-certificate.pdf',
      isEn() ? 'Certificate PDF saved.' : '探究修了証をPDFに保存しました');
  }

  /* --- 前回の続き（スクロール位置） --- */
  var saveScrollTimer = null;
  function queueSaveScroll() {
    clearTimeout(saveScrollTimer);
    saveScrollTimer = setTimeout(function () {
      prefs.scrollY = Math.round(window.scrollY);
      var s = currentSection();
      prefs.sectionId = s ? s.id : '';
      savePrefs();
    }, 500);
  }
  function restoreScroll() {
    if (location.hash) return;
    var y = prefs.scrollY || 0;
    if (y < 400) return;
    setTimeout(function () {
      window.scrollTo(0, y);
      toast(isEn() ? 'Welcome back — reopened where you left off.' : '前回の続きから開きました');
    }, 450);
  }

  /* --- ツールバー（左下） --- */
  function buildToolbar() {
    if (document.getElementById('mw-toolbar')) return;
    var bar = document.createElement('div');
    bar.id = 'mw-toolbar';
    bar.className = 'no-print';
    bar.innerHTML =
      '<button type="button" id="mw-font-down" title="文字を小さく / Smaller text">A−</button>' +
      '<button type="button" id="mw-font-up" title="文字を大きく / Larger text">A＋</button>' +
      '<button type="button" id="mw-export" title="進捗をファイルに書き出す / Export progress">⇩<span class="mw-label"> 書き出し</span></button>' +
      '<button type="button" id="mw-import" title="書き出した進捗ファイルを読み込む / Import progress">⇧<span class="mw-label"> 読み込み</span></button>' +
      '<button type="button" id="mw-pdf" title="表示中の画面をPDFに保存 / Save this screen as PDF">PDF</button>';
    document.body.appendChild(bar);
    document.getElementById('mw-font-down').addEventListener('click', function () { stepFont(-10); });
    document.getElementById('mw-font-up').addEventListener('click', function () { stepFont(10); });
    document.getElementById('mw-export').addEventListener('click', doExport);
    document.getElementById('mw-import').addEventListener('click', doImport);
    document.getElementById('mw-pdf').addEventListener('click', doPdf);
  }

  /* 本体の既存ボタンも、デスクトップ版ではネイティブダイアログ／段階調整に寄せる */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#fontToggleBtn')) {
      e.preventDefault(); e.stopPropagation();
      stepFont(fontScale >= 140 ? -40 : 10);
      return;
    }
    if (!bridge) return;
    if (t.closest('#exportJsonBtn')) {
      e.preventDefault(); e.stopPropagation(); doExport();
    } else if (t.closest('#printCertBtn')) {
      e.preventDefault(); e.stopPropagation(); doCertPdf();
    } else {
      var label = t.closest('label');
      if (label && label.querySelector('#importJsonInput')) {
        e.preventDefault(); e.stopPropagation(); doImport();
      }
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); stepFont(10); }
    else if (e.key === '-') { e.preventDefault(); stepFont(-10); }
    else if (e.key === '0') { e.preventDefault(); resetFont(); }
  });

  /* --- 読み上げの代替（OSのコマンド経由） ---
     本体の speakText が、対応する声が無いとき・失敗したときに呼ぶ。 */
  if (bridge && bridge.ttsSpeak) {
    window.__mwTtsPlatform = bridge.platform || '';
    var ttsCallbacks = null;
    var ttsToken = 0;
    if (bridge.onTtsEnded) {
      bridge.onTtsEnded(function (payload) {
        var entry = ttsCallbacks;
        ttsCallbacks = null;
        if (!entry) return;
        var cb = entry.cb;
        if (payload && payload.error) cb.onerror && cb.onerror(payload.error);
        else cb.onend && cb.onend();
      });
    }
    window.__mwDesktopSpeak = function (text, lang, callbacks) {
      var my = ++ttsToken;
      ttsCallbacks = { token: my, cb: callbacks || {} };
      bridge.ttsSpeak(text, lang).then(function (r) {
        /* 前の読み上げの遅れた結果で、今の読み上げを切り替えない */
        if (!ttsCallbacks || ttsCallbacks.token !== my) return;
        if (r && r.ok) {
          if (ttsCallbacks.cb.onstart) ttsCallbacks.cb.onstart();
        } else {
          var cb = ttsCallbacks.cb;
          ttsCallbacks = null;
          if (cb.onerror) cb.onerror((r && r.error) || 'tts-unavailable');
        }
      }).catch(function () {
        if (!ttsCallbacks || ttsCallbacks.token !== my) return;
        var cb = ttsCallbacks.cb;
        ttsCallbacks = null;
        if (cb.onerror) cb.onerror('tts-unavailable');
      });
      return true;
    };
    window.__mwDesktopStop = function () {
      ttsToken++;
      ttsCallbacks = null;
      if (bridge.ttsStop) bridge.ttsStop().catch(function () {});
    };
  }

  window.__mwDesktop = {
    stepFont: stepFont, resetFont: resetFont,
    doExport: doExport, doImport: doImport, doPdf: doPdf, doCertPdf: doCertPdf,
  };

  function init() {
    buildToolbar();
    restoreScroll();
    window.addEventListener('scroll', queueSaveScroll, { passive: true });
    window.addEventListener('beforeunload', function () {
      prefs.scrollY = Math.round(window.scrollY);
      savePrefs();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
