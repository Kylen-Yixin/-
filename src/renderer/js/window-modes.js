let isPinned = false;

function initWindowModes() {
  // Pin toggle
  dom.btnPin.addEventListener('click', togglePin);

  // Mode switch (standard <-> mini)
  dom.btnModeSwitch.addEventListener('click', toggleWindowMode);

  // Listen for mode changes from main process
  window.pomodoroAPI.onWindowModeChange((data) => {
    state.windowMode = data.mode;
    updateModeUI();
  });
}

async function togglePin() {
  isPinned = !isPinned;
  dom.btnPin.classList.toggle('active', isPinned);
  dom.btnPin.textContent = isPinned ? '📍' : '📌';
  await window.pomodoroAPI.setAlwaysOnTop(isPinned);
}

async function toggleWindowMode() {
  const nextMode = state.windowMode === 'standard' ? 'mini' : 'standard';
  switchWindowMode(nextMode);

  // Save preference
  if (state.settings) {
    state.settings.windowMode = nextMode;
    window.pomodoroAPI.saveSettings(state.settings);
  }
}

function updateModeUI() {
  const isMini = state.windowMode === 'mini';
  dom.btnModeSwitch.textContent = isMini ? '⬜' : '🗕';
  dom.btnModeSwitch.title = isMini ? '切换标准模式' : '切换迷你模式';
}
