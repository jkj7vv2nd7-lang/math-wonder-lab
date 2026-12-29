const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mathWonderDesktop', {
  exportProgress: (name, text) => ipcRenderer.invoke('mw:export-progress', name, text),
  importProgress: () => ipcRenderer.invoke('mw:import-progress'),
  savePdf: (name) => ipcRenderer.invoke('mw:save-pdf', name),
});
