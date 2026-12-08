const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('flipAPI', {
  getState: () => ipcRenderer.invoke('get-state'),
  saveState: (patch) => ipcRenderer.invoke('save-state', patch),
  moveWindow: (dx, dy) => ipcRenderer.send('move-window', { dx, dy }),
  quitApp: () => ipcRenderer.send('quit-app'),
  onDemoCommand: (cb) => ipcRenderer.on('demo-command', (_e, cmd) => cb(cmd))
});
