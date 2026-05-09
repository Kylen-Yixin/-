const fs = require('fs/promises');
const path = require('path');
const { app } = require('electron');

const DATA_DIR = path.join(app.getPath('userData'), 'pomodoro-data');

const DEFAULTS = {
  settings: {
    workDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    sessionsUntilLongBreak: 4,
    theme: 'light',
    sound: 'none',
    soundVolume: 0.5,
    notificationsEnabled: true,
    autoStartNext: true,
    windowMode: 'standard',
    windowOpacity: 1.0,
    alwaysOnTop: false,
    currentTag: '',
  },
  stats: [],
  tasks: [],
};

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function read(key) {
  try {
    const data = await fs.readFile(path.join(DATA_DIR, `${key}.json`), 'utf-8');
    return JSON.parse(data);
  } catch {
    return JSON.parse(JSON.stringify(DEFAULTS[key]));
  }
}

async function write(key, data) {
  await ensureDir();
  await fs.writeFile(
    path.join(DATA_DIR, `${key}.json`),
    JSON.stringify(data, null, 2),
    'utf-8',
  );
}

module.exports = { read, write };
