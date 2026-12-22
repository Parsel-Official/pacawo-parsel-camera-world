const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("worldViewDesktop", Object.freeze({
  version: process.env.npm_package_version || "0.1.0",
  platform: process.platform,
  backend: Object.freeze({
    status: () => ipcRenderer.invoke("worldview:backend:status"),
    connect: (baseUrl, token) => ipcRenderer.invoke("worldview:backend:connect", { baseUrl, token }),
    sync: () => ipcRenderer.invoke("worldview:backend:sync"),
    disconnect: () => ipcRenderer.invoke("worldview:backend:disconnect")
  })
}));
