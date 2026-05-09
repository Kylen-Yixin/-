function initSettings() {
  dom.btnSettings.addEventListener('click', openSettings);
  dom.btnSettingsClose.addEventListener('click', closeSettings);
  dom.settingsModal.addEventListener('click', (e) => {
    if (e.target === dom.settingsModal) closeSettings();
  });
  $('btnSettingsSave').addEventListener('click', saveSettings);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dom.settingsModal.classList.contains('active')) {
      closeSettings();
    }
  });

  // Preset buttons
  initPresets('presetWork', 'settingWork');
  initPresets('presetShortBreak', 'settingShortBreak');
  initPresets('presetLongBreak', 'settingLongBreak');

  // Opacity range
  $('settingOpacity').addEventListener('input', (e) => {
    $('opacityValue').textContent = `${e.target.value}%`;
  });
}

function initPresets(presetId, inputId) {
  const container = $(presetId);
  if (!container) return;
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('.preset-btn');
    if (!btn) return;
    container.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('preset-active'));
    btn.classList.add('preset-active');
    $(inputId).value = btn.dataset.value;
  });
}

async function openSettings() {
  const s = state.settings || await window.pomodoroAPI.getSettings();

  $('settingWork').value = s.workDuration || 25;
  $('settingShortBreak').value = s.shortBreakDuration || 5;
  $('settingLongBreak').value = s.longBreakDuration || 15;
  $('settingSessionLimit').value = s.sessionsUntilLongBreak || 4;
  $('settingNotification').checked = s.notificationsEnabled !== false;
  $('settingAutoStart').checked = s.autoStartNext !== false;
  $('settingOpacity').value = Math.round((s.windowOpacity || 1.0) * 100);
  $('opacityValue').textContent = `${$('settingOpacity').value}%`;

  // Sync preset buttons
  syncPreset('presetWork', s.workDuration || 25);
  syncPreset('presetShortBreak', s.shortBreakDuration || 5);
  syncPreset('presetLongBreak', s.longBreakDuration || 15);

  dom.settingsModal.classList.add('active');
}

function syncPreset(presetId, value) {
  const container = $(presetId);
  if (!container) return;
  container.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('preset-active', parseInt(btn.dataset.value) === value);
  });
}

function closeSettings() {
  dom.settingsModal.classList.remove('active');
}

async function saveSettings() {
  const opacityVal = parseInt($('settingOpacity').value) / 100;
  const settings = {
    workDuration: parseInt($('settingWork').value) || 25,
    shortBreakDuration: parseInt($('settingShortBreak').value) || 5,
    longBreakDuration: parseInt($('settingLongBreak').value) || 15,
    sessionsUntilLongBreak: parseInt($('settingSessionLimit').value) || 4,
    theme: state.settings?.theme || 'light',
    sound: state.settings?.sound || 'none',
    soundVolume: state.settings?.soundVolume || 50,
    notificationsEnabled: $('settingNotification').checked,
    autoStartNext: $('settingAutoStart').checked,
    windowOpacity: opacityVal,
    windowMode: state.settings?.windowMode || 'standard',
    alwaysOnTop: state.settings?.alwaysOnTop || false,
    currentTag: state.settings?.currentTag || '',
  };

  await window.pomodoroAPI.saveSettings(settings);

  // Apply opacity immediately
  window.pomodoroAPI.setOpacity(opacityVal);

  state.settings = settings;
  closeSettings();
}
