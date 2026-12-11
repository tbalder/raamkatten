const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('catApi', {
  onCommand: (cb) => ipcRenderer.on('cmd', (_event, cmd, data) => cb(cmd, data)),
  setInteractive: (flag) => ipcRenderer.send('interactive', !!flag)
});
