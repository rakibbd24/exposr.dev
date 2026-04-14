const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,

  getVersion:     ()         => ipcRenderer.invoke('get-version'),
  getSettings:    ()         => ipcRenderer.invoke('get-settings'),
  saveSettings:   (settings) => ipcRenderer.invoke('save-settings', settings),
  verifySettings: ()         => ipcRenderer.invoke('verify-settings'),
  fetchAccounts:  (token)    => ipcRenderer.invoke('fetch-accounts', token),
  fetchZones:     (token)    => ipcRenderer.invoke('fetch-zones', token),
  openExternal:     (url) => ipcRenderer.invoke('open-external', url),
  windowMinimize:   ()    => ipcRenderer.invoke('window-minimize'),
  windowMaximize:   ()    => ipcRenderer.invoke('window-maximize'),
  windowClose:      ()    => ipcRenderer.invoke('window-close'),
  windowIsMaximized:()    => ipcRenderer.invoke('window-is-maximized'),

  listTunnels:   ()       => ipcRenderer.invoke('list-tunnels'),
  updateTunnel:  (opts)   => ipcRenderer.invoke('update-tunnel', opts),
  createTunnel:  (opts)   => ipcRenderer.invoke('create-tunnel', opts),
  deleteTunnel:  (id)     => ipcRenderer.invoke('delete-tunnel', id),
  startTunnel:   (tunnel) => ipcRenderer.invoke('start-tunnel', tunnel),
  stopTunnel:    (id)     => ipcRenderer.invoke('stop-tunnel', id),
  getTunnelLogs: (id)     => ipcRenderer.invoke('get-tunnel-logs', id),

  onTunnelStatus: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('tunnel-status', handler);
    return () => ipcRenderer.removeListener('tunnel-status', handler);
  },

  onTunnelLog: (tunnelId, callback) => {
    const handler = (_, entry) => {
      if (entry.tunnelId === tunnelId) callback(entry);
    };
    ipcRenderer.on('tunnel-log', handler);
    return () => ipcRenderer.removeListener('tunnel-log', handler);
  },
});
