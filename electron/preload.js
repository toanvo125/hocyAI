const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  renderXray: (params) => ipcRenderer.invoke('render-xray', params),
  getProjections: () => ipcRenderer.invoke('get-projections'),
});
