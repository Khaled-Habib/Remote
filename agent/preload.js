const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("agentApi", {
  sendInput: (evt) => ipcRenderer.send("inject-input", evt),
});


