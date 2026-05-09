const CIRCUMFERENCE = 2 * Math.PI * 130;

// Timer state
const state = {
  phase: 'work',
  timeRemaining: 25 * 60,
  timeTotal: 25 * 60,
  timerState: 'IDLE',
  sessionCount: 0,
  settings: null,
  windowMode: 'standard',
};

const $ = (id) => document.getElementById(id);
const dom = {};

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatTimeShort(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function updateRing(remaining, total) {
  const progress = total > 0 ? remaining / total : 0;
  const offset = CIRCUMFERENCE * (1 - progress);
  dom.progressRing.style.strokeDashoffset = offset;
  dom.glowRing.style.strokeDashoffset = offset;
}

function setRingColor(isWork) {
  const color = isWork ? 'var(--color-primary)' : 'var(--color-break)';
  const glow = isWork ? 'var(--color-primary-glow)' : 'var(--color-break-glow)';
  dom.progressRing.style.stroke = color;
  dom.glowRing.style.stroke = color;
  dom.glowRing.style.filter = `drop-shadow(0 0 6px ${glow})`;
  // Mini mode
  if (dom.miniProgress) {
    dom.miniProgress.style.background = color;
  }
}

function playFinishAnimation() {
  const overlay = dom.finishOverlay;
  overlay.classList.add('active');
  // Re-trigger animation
  const particle = dom.finishParticle;
  particle.style.animation = 'none';
  void particle.offsetHeight;
  particle.style.animation = '';
  setTimeout(() => overlay.classList.remove('active'), 1200);
}

async function initApp() {
  state.settings = await window.pomodoroAPI.getSettings();
  document.documentElement.dataset.theme = state.settings.theme;

  // Set initial window mode
  if (state.settings.windowMode === 'mini') {
    state.windowMode = 'mini';
    switchWindowMode('mini');
  }

  initTimer();
  initTasks();
  initStats();
  initSettings();
  initSounds();
  initWindowModes();
  initShortcuts();

  refreshStats();

  // Theme toggle
  dom.btnTheme.addEventListener('click', toggleTheme);

  // Minimize
  dom.btnMinimize.addEventListener('click', () => {
    window.pomodoroAPI.minimizeToTray();
  });

  // Shortcut help
  dom.btnShortcutHelp.addEventListener('click', () => {
    $('shortcutModal').classList.add('active');
  });
  $('btnShortcutClose').addEventListener('click', () => {
    $('shortcutModal').classList.remove('active');
  });
  $('shortcutModal').addEventListener('click', (e) => {
    if (e.target === $('shortcutModal')) $('shortcutModal').classList.remove('active');
  });
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme;
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  dom.btnTheme.textContent = next === 'dark' ? '☀️' : '🌙';
  if (state.settings) {
    state.settings.theme = next;
    window.pomodoroAPI.saveSettings(state.settings);
  }
}

function switchWindowMode(mode) {
  state.windowMode = mode;
  const isMini = mode === 'mini';

  dom.timerSection.style.display = isMini ? 'none' : '';
  dom.miniSection.style.display = isMini ? 'flex' : 'none';
  dom.statsSection.style.display = isMini ? 'none' : '';
  dom.tasksSection.style.display = isMini ? 'none' : '';
  dom.toolbar.style.display = isMini ? 'none' : '';
  dom.btnModeSwitch.textContent = isMini ? '⬜' : '🗕';
  dom.btnModeSwitch.title = isMini ? '切换标准模式' : '切换迷你模式';

  window.pomodoroAPI.setWindowMode(mode);
}
