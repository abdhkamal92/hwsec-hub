const { contextBridge, ipcRenderer } = require('electron')

// Typed as DesktopBridge in src/lib/http.ts.
contextBridge.exposeInMainWorld('hubDesktop', {
  request: (o) => ipcRenderer.invoke('http', o),
  onAuthUrl: (f) => {
    const pull = async () => { const url = await ipcRenderer.invoke('auth-url'); if (url) f(url) }
    ipcRenderer.on('auth-url', pull)
    void pull() // the sign-in may have started the app
  },
  secret: (op, key, value) => ipcRenderer.invoke('secret', op, key, value),
})
