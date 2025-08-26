const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 500,
    height: 640,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  mainWindow.loadFile(path.join(__dirname, "index.html"));
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// Input injection via robotjs (native)
let robot = null;
try { robot = require("robotjs"); } catch { robot = null; }

ipcMain.on("inject-input", (_e, payload) => {
  const { type, x, y, button, dx, dy, key, modifiers } = payload || {};
  try {
    if (robot) {
      if (type === "mousemove" && typeof x === "number" && typeof y === "number") {
        robot.moveMouse(x, y);
      } else if (type === "mouseclick") {
        robot.mouseClick(button === "right" ? "right" : "left");
      } else if (type === "scroll") {
        robot.scrollMouse(dx || 0, dy || 0);
      } else if (type === "keydown" && key) {
        robot.keyToggle(String(key).toLowerCase(), "down");
      } else if (type === "keyup" && key) {
        robot.keyToggle(String(key).toLowerCase(), "up");
      }
      return;
    }
    // Fallback: keyboard via AppleScript (requires Accessibility permission)
    if ((type === "keydown" || type === "keyup") && key) {
      const isDown = type === "keydown";
      const mods = Array.isArray(modifiers) ? modifiers : [];
      const modStr = mods.length ? ` using {${mods.map(m => m + " down").join(", ")}}` : "";
      const escKey = String(key).length === 1 ? String(key) : key; // basic mapping
      const script = `tell application \"System Events\" to keystroke \"${escKey}\"${modStr}`;
      spawn("osascript", ["-e", script]);
    }
  } catch {}
});


