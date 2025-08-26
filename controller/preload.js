const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("controllerApi", {
  // placeholder for future ipc
});


