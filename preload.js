const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pomodoroAPI', {
  // Timer
  startTimer: (type, duration) => ipcRenderer.invoke('timer:start', type, duration),
  pauseTimer: () => ipcRenderer.invoke('timer:pause'),
  resumeTimer: () => ipcRenderer.invoke('timer:resume'),
  resetTimer: () => ipcRenderer.invoke('timer:reset'),
  skipBreak: () => ipcRenderer.invoke('timer:skip-break'),

  onTick: (callback) => {
    const handler = (_e, data) => callback(data);
    ipcRenderer.on('timer:tick', handler);
    return () => ipcRenderer.removeListener('timer:tick', handler);
  },
  onTimerComplete: (callback) => {
    const handler = (_e, data) => callback(data);
    ipcRenderer.on('timer:complete', handler);
    return () => ipcRenderer.removeListener('timer:complete', handler);
  },
  onTimerStateChange: (callback) => {
    const handler = (_e, data) => callback(data);
    ipcRenderer.on('timer:state-change', handler);
    return () => ipcRenderer.removeListener('timer:state-change', handler);
  },

  // Tasks
  getTasks: () => ipcRenderer.invoke('tasks:get'),
  addTask: (text) => ipcRenderer.invoke('tasks:add', text),
  toggleTask: (id) => ipcRenderer.invoke('tasks:toggle', id),
  deleteTask: (id) => ipcRenderer.invoke('tasks:delete', id),

  // Stats
  getTodayStats: () => ipcRenderer.invoke('stats:get-today'),
  getWeekStats: () => ipcRenderer.invoke('stats:get-week'),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (s) => ipcRenderer.invoke('settings:save', s),

  // Sound
  getSoundFiles: () => ipcRenderer.invoke('sounds:get-files'),

  // Window management
  setAlwaysOnTop: (flag) => ipcRenderer.invoke('window:set-always-on-top', flag),
  setOpacity: (value) => ipcRenderer.invoke('window:set-opacity', value),
  setWindowMode: (mode) => ipcRenderer.invoke('window:set-mode', mode),
  getWindowMode: () => ipcRenderer.invoke('window:get-mode'),
  onWindowModeChange: (callback) => {
    const handler = (_e, data) => callback(data);
    ipcRenderer.on('window:mode-changed', handler);
    return () => ipcRenderer.removeListener('window:mode-changed', handler);
  },

  // App
  minimizeToTray: () => ipcRenderer.send('app:minimize-to-tray'),
  quit: () => ipcRenderer.send('app:quit'),
});
