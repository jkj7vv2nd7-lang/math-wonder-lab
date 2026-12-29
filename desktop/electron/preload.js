const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mathWonderDesktop', {
  platform: process.platform,
  exportProgress: (name, text) => ipcRenderer.invoke('mw:export-progress', name, text),
  importProgress: () => ipcRenderer.invoke('mw:import-progress'),
  savePdf: (name) => ipcRenderer.invoke('mw:save-pdf', name),
  ttsSpeak: (text, lang) => ipcRenderer.invoke('mw:tts-speak', text, lang),
  ttsStop: () => ipcRenderer.invoke('mw:tts-stop'),
  onTtsEnded: (cb) => ipcRenderer.on('mw:tts-ended', (_e, payload) => cb(payload || {})),
});
