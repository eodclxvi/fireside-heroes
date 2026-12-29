// The only functions the page can call. It has no other access to the computer.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridge', {
  start: () => ipcRenderer.invoke('start'),
  save: text => ipcRenderer.invoke('save', text),
  exportFile: (name, text) => ipcRenderer.invoke('export', name, text),
  chooseRules: () => ipcRenderer.invoke('rules'),
  openFolder: () => ipcRenderer.invoke('folder'),
});
