const { Tray, Menu, app, nativeImage } = require('electron');
const path = require('path');

let tray = null;

function createTray(mainWindow) {
  const iconPath = path.join(__dirname, '..', 'renderer', 'assets', 'icons', 'icon.png');
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });

  tray = new Tray(icon);
  tray.setToolTip('番茄钟');

  updateMenu(mainWindow, 'IDLE', '25:00');

  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
    }
  });

  return tray;
}

function updateMenu(mainWindow, state, timeDisplay) {
  const isRunning = state === 'RUNNING';
  const isPaused = state === 'PAUSED';
  const canStart = state === 'IDLE' || state === 'COMPLETED';

  const startPauseLabel = isRunning ? '暂停' : (canStart ? '开始' : '继续');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: `剩余时间: ${timeDisplay}`,
      enabled: false,
    },
    { type: 'separator' },
    {
      label: mainWindow.isVisible() ? '隐藏窗口' : '显示窗口',
      click: () => {
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
        }
      },
    },
    {
      label: startPauseLabel,
      click: () => {
        mainWindow.webContents.send('tray:action', 'toggle');
      },
    },
    {
      label: '重置',
      click: () => {
        mainWindow.webContents.send('tray:action', 'reset');
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function updateTray(state, timeDisplay) {
  if (!tray) return;

  tray.setToolTip(`番茄钟 - ${timeDisplay}`);

  // We need the mainWindow reference to update the menu properly.
  // This is a limitation — we rebuild the menu without mainWindow.
  // The caller (ipc.js) will call updateMenu directly.
}

module.exports = { createTray, updateMenu, updateTray };
