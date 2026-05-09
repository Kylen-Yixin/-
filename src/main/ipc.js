const { ipcMain } = require('electron');
const storage = require('./storage');
const notification = require('./notification');
const { updateMenu } = require('./tray');

class Timer {
  constructor(mainWindow, tray) {
    this.mainWindow = mainWindow;
    this.tray = tray;
    this.state = 'IDLE';
    this.type = 'work';
    this.remainingSeconds = 25 * 60;
    this.totalSeconds = 25 * 60;
    this.interval = null;
    this.endTime = null;
    this.sessionCount = 0;
    this.settings = null;
  }

  async loadSettings() {
    this.settings = await storage.read('settings');
  }

  getDurationForType(type) {
    const s = this.settings;
    switch (type) {
      case 'work': return s.workDuration * 60;
      case 'shortBreak': return s.shortBreakDuration * 60;
      case 'longBreak': return s.longBreakDuration * 60;
      default: return s.workDuration * 60;
    }
  }

  emitState() {
    const data = {
      state: this.state,
      type: this.type,
      remainingSeconds: this.remainingSeconds,
      totalSeconds: this.totalSeconds,
      sessionCount: this.sessionCount,
    };
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('timer:state-change', data);
    }
    updateMenu(this.mainWindow, this.state, this.formatTime());
  }

  formatTime() {
    const m = Math.floor(this.remainingSeconds / 60);
    const s = this.remainingSeconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  start(type) {
    if (this.state === 'RUNNING') return;
    this.type = type;
    this.totalSeconds = this.getDurationForType(type);
    this.remainingSeconds = this.totalSeconds;
    this.state = 'RUNNING';
    this.endTime = Date.now() + this.remainingSeconds * 1000;

    this.interval = setInterval(() => this.tick(), 100);
    this.emitState();
  }

  pause() {
    if (this.state !== 'RUNNING') return;
    this.state = 'PAUSED';
    clearInterval(this.interval);
    this.interval = null;
    this.emitState();
  }

  resume() {
    if (this.state !== 'PAUSED') return;
    this.state = 'RUNNING';
    this.endTime = Date.now() + this.remainingSeconds * 1000;
    this.interval = setInterval(() => this.tick(), 100);
    this.emitState();
  }

  reset() {
    clearInterval(this.interval);
    this.interval = null;
    this.state = 'IDLE';
    this.totalSeconds = this.getDurationForType(this.type);
    this.remainingSeconds = this.totalSeconds;
    this.emitState();
  }

  skipBreak() {
    if (this.state !== 'IDLE' && this.state !== 'COMPLETED') return;
    if (this.type === 'work') return;
    this.start('work');
  }

  tick() {
    const now = Date.now();
    const diff = this.endTime - now;
    if (diff <= 0) {
      this.remainingSeconds = 0;
      this.emitTick();
      this.complete();
      return;
    }
    this.remainingSeconds = Math.ceil(diff / 1000);
    this.emitTick();
  }

  emitTick() {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('timer:tick', {
        remainingSeconds: this.remainingSeconds,
        totalSeconds: this.totalSeconds,
        type: this.type,
        state: this.state,
      });
    }
  }

  async complete() {
    clearInterval(this.interval);
    this.interval = null;
    this.state = 'COMPLETED';

    if (this.type === 'work') {
      this.sessionCount++;
      notification.showWorkComplete();

      const stats = await storage.read('stats');
      stats.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        type: 'work',
        completedAt: new Date().toISOString(),
        durationMinutes: this.settings.workDuration,
        tag: this.settings.currentTag || '',
      });
      await storage.write('stats', stats);
    } else {
      notification.showBreakComplete();
    }

    this.emitState();

    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('timer:complete', { type: this.type });
    }

    // Auto-transition after 5 seconds (if enabled)
    if (this.settings && this.settings.autoStartNext !== false) {
      setTimeout(async () => {
        if (this.state !== 'COMPLETED') return;
        if (this.type === 'work') {
          const s = this.settings;
          const isLongBreak = this.sessionCount % s.sessionsUntilLongBreak === 0;
          const nextType = isLongBreak ? 'longBreak' : 'shortBreak';
          this.start(nextType);
        } else {
          this.start('work');
        }
      }, 5000);
    }
  }

  getState() {
    return {
      state: this.state,
      type: this.type,
      remainingSeconds: this.remainingSeconds,
      totalSeconds: this.totalSeconds,
      sessionCount: this.sessionCount,
    };
  }

  destroy() {
    clearInterval(this.interval);
    this.interval = null;
  }
}

function registerIpcHandlers(mainWindow, tray) {
  const timer = new Timer(mainWindow, tray);

  // Initialize timer settings
  timer.loadSettings().then(() => {
    timer.totalSeconds = timer.getDurationForType('work');
    timer.remainingSeconds = timer.totalSeconds;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('timer:state-change', timer.getState());
    }
  });

  // Timer handlers
  ipcMain.handle('timer:start', async (_, type) => {
    await timer.loadSettings();
    timer.start(type || 'work');
    return timer.getState();
  });

  ipcMain.handle('timer:pause', () => {
    timer.pause();
    return timer.getState();
  });

  ipcMain.handle('timer:resume', () => {
    timer.resume();
    return timer.getState();
  });

  ipcMain.handle('timer:reset', () => {
    timer.reset();
    return timer.getState();
  });

  ipcMain.handle('timer:skip-break', () => {
    timer.skipBreak();
    return timer.getState();
  });

  // Settings handlers
  ipcMain.handle('settings:get', async () => {
    return await storage.read('settings');
  });

  ipcMain.handle('settings:save', async (_, settings) => {
    // Validate
    const s = settings;
    if (typeof s.workDuration === 'number') {
      s.workDuration = Math.max(1, Math.min(120, Math.round(s.workDuration)));
    }
    if (typeof s.shortBreakDuration === 'number') {
      s.shortBreakDuration = Math.max(1, Math.min(60, Math.round(s.shortBreakDuration)));
    }
    if (typeof s.longBreakDuration === 'number') {
      s.longBreakDuration = Math.max(1, Math.min(60, Math.round(s.longBreakDuration)));
    }
    await storage.write('settings', s);
    timer.settings = s;
    if (timer.state === 'IDLE' || timer.state === 'COMPLETED') {
      timer.totalSeconds = timer.getDurationForType(timer.type);
      timer.remainingSeconds = timer.totalSeconds;
      timer.emitState();
    }
    return { success: true };
  });

  // Tasks handlers
  ipcMain.handle('tasks:get', async () => {
    return await storage.read('tasks');
  });

  ipcMain.handle('tasks:add', async (_, text) => {
    const tasks = await storage.read('tasks');
    const task = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    tasks.unshift(task);
    await storage.write('tasks', tasks);
    return tasks;
  });

  ipcMain.handle('tasks:toggle', async (_, id) => {
    const tasks = await storage.read('tasks');
    const task = tasks.find((t) => t.id === id);
    if (task) {
      task.completed = !task.completed;
      task.completedAt = task.completed ? new Date().toISOString() : null;
    }
    await storage.write('tasks', tasks);
    return tasks;
  });

  ipcMain.handle('tasks:delete', async (_, id) => {
    let tasks = await storage.read('tasks');
    tasks = tasks.filter((t) => t.id !== id);
    await storage.write('tasks', tasks);
    return tasks;
  });

  // Stats handlers
  ipcMain.handle('stats:get-today', async () => {
    const allStats = await storage.read('stats');
    const today = new Date().toDateString();
    return allStats.filter((s) => {
      const d = new Date(s.completedAt);
      return d.toDateString() === today;
    });
  });

  ipcMain.handle('stats:get-week', async () => {
    const allStats = await storage.read('stats');
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return allStats.filter((s) => new Date(s.completedAt) >= weekAgo);
  });

  // Sound handlers
  ipcMain.handle('sounds:get-files', async () => {
    const fs = require('fs');
    const path = require('path');
    const soundsDir = path.join(__dirname, '..', 'renderer', 'assets', 'sounds');
    try {
      const files = fs.readdirSync(soundsDir).filter((f) => f.endsWith('.mp3'));
      return files;
    } catch {
      return [];
    }
  });

  // App handlers
  ipcMain.on('app:minimize-to-tray', () => {
    mainWindow.hide();
  });

  ipcMain.on('app:quit', () => {
    const { app } = require('electron');
    app.isQuitting = true;
    app.quit();
  });

  // Tray action relay
  ipcMain.on('tray:action', async (_, action) => {
    if (action === 'toggle') {
      const state = timer.getState();
      if (state.state === 'RUNNING') {
        timer.pause();
      } else if (state.state === 'PAUSED') {
        timer.resume();
      } else {
        await timer.loadSettings();
        timer.start('work');
      }
    } else if (action === 'reset') {
      timer.reset();
    }
  });
}

module.exports = { registerIpcHandlers };
