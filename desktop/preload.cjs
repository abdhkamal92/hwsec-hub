const { contextBridge, ipcRenderer } = require('electron')

// Typed as DesktopBridge in src/lib/http.ts.
contextBridge.exposeInMainWorld('hubDesktop', {
  request: (o) => ipcRenderer.invoke('http', o),
  secret: (op, key, value) => ipcRenderer.invoke('secret', op, key, value),
})
