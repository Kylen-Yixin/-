const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');
const path = require('path');
const { registerIpcHandlers } = require('./ipc');
const { createTray } = require('./tray');

const WINDOW_SIZES = {
  standard: { width: 460, height: 680 },
  mini: { width: 260, height: 68 },
};

let mainWindow = null;
let tray = null;
let windowMode = 'standard';
let isAlwaysOnTop = false;
let windowOpacity = 1.0;

function createWindow() {
  const size = WINDOW_SIZES.standard;

  mainWindow = new BrowserWindow({
    width: size.width,
    height: size.height,
    resizable: false,
    maximizable: false,
    title: 'Foco',
    icon: path.join(__dirname, '..', 'renderer', 'assets', 'icons', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, '..', '..', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    alwaysOnTop: isAlwaysOnTop,
    opacity: windowOpacity,
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  mainWindow.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  // Track window position for edge snap
  let snapTimeout = null;
  mainWindow.on('move', () => {
    if (snapTimeout) clearTimeout(snapTimeout);
    snapTimeout = setTimeout(checkEdgeSnap, 200);
  });

  return mainWindow;
}

function checkEdgeSnap() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const pos = mainWindow.getPosition();
  const size = mainWindow.getSize();
  const { screen } = require('electron');
  const displays = screen.getAllDisplays();
  const snapThreshold = 20;
  const triggerArea = 8;

  for (const display of displays) {
    const bounds = display.workArea;
    let snapped = false;

    // Left edge
    if (pos[0] <= bounds.x + snapThreshold) {
      mainWindow.setPosition(bounds.x - size[0] + triggerArea, pos[1]);
      snapped = true;
    }
    // Right edge
    else if (pos[0] + size[0] >= bounds.x + bounds.width - snapThreshold) {
      mainWindow.setPosition(bounds.x + bounds.width - triggerArea, pos[1]);
      snapped = true;
    }
    // Top edge
    if (pos[1] <= bounds.y + snapThreshold) {
      // Don't snap to top in mini mode
      if (windowMode !== 'mini') {
        // For simplicity, just track — full snap logic can be refined
      }
    }

    if (snapped) {
      mainWindow.webContents.send('window:snapped', true);
    }
  }
}

function setWindowMode(mode) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mode !== 'standard' && mode !== 'mini') return;

  windowMode = mode;
  const size = WINDOW_SIZES[mode];
  mainWindow.setSize(size.width, size.height, false);

  // In mini mode, center at top-right of screen
  if (mode === 'mini') {
    const { screen } = require('electron');
    const cursor = screen.getCursorScreenPoint();
    const display = screen.getDisplayNearestPoint(cursor);
    const bounds = display.workArea;
    mainWindow.setPosition(
      bounds.x + bounds.width - size.width - 40,
      bounds.y + 20
    );
  }

  mainWindow.webContents.send('window:mode-changed', { mode });
}

app.whenReady().then(() => {
  createWindow();
  tray = createTray(mainWindow);
  registerIpcHandlers(mainWindow, tray);

  // Register global shortcuts
  globalShortcut.register('CmdOrCtrl+Shift+P', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) mainWindow.hide();
      else mainWindow.show();
    }
  });

  app.on('activate', () => {
    if (mainWindow) mainWindow.show();
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  app.isQuitting = true;
});

// IPC handlers for window management
ipcMain.handle('window:set-always-on-top', (_, flag) => {
  isAlwaysOnTop = flag;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setAlwaysOnTop(flag);
  }
  return flag;
});

ipcMain.handle('window:set-opacity', (_, value) => {
  windowOpacity = Math.max(0.6, Math.min(1.0, value));
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setOpacity(windowOpacity);
  }
  return windowOpacity;
});

ipcMain.handle('window:set-mode', (_, mode) => {
  setWindowMode(mode);
  return { mode };
});

ipcMain.handle('window:get-mode', () => {
  return { mode: windowMode };
});
