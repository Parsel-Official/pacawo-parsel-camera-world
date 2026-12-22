const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("worldViewDesktop", Object.freeze({
  version: process.env.npm_package_version || "0.1.0",
  platform: process.platform,
  backend: Object.freeze({
    status: () => ipcRenderer.invoke("worldview:backend:status"),
    connect: (baseUrl, token) => ipcRenderer.invoke("worldview:backend:connect", { baseUrl, token }),
    sync: () => ipcRenderer.invoke("worldview:backend:sync"),
    createCamera: (input) => ipcRenderer.invoke("worldview:backend:create-camera", input),
    importCameras: (items) => ipcRenderer.invoke("worldview:backend:import-cameras", items),
    updateCamera: (cameraId, input) => ipcRenderer.invoke("worldview:backend:update-camera", cameraId, input),
    deactivateCamera: (cameraId) => ipcRenderer.invoke("worldview:backend:deactivate-camera", cameraId),
    disconnect: () => ipcRenderer.invoke("worldview:backend:disconnect")
  })
}));
