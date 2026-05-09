function initShortcuts() {
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        toggleTimer();
        break;
      case 'KeyR':
        resetTimer();
        break;
      case 'KeyN':
        dom.taskInput.focus();
        break;
      case 'KeyT':
        toggleTheme();
        break;
      case 'KeyS':
        if (dom.settingsModal.classList.contains('active')) {
          closeSettings();
        } else {
          openSettings();
        }
        break;
      case 'KeyP':
        togglePin();
        break;
      case 'Escape':
        closeSettings();
        closeSoundModal();
        $('shortcutModal').classList.remove('active');
        break;
      case 'KeyM':
        window.pomodoroAPI.minimizeToTray();
        break;
      case 'Slash':
        if (e.shiftKey) {
          $('shortcutModal').classList.toggle('active');
        }
        break;
    }
  });
}

// Bootstrap — this is the last script loaded
document.addEventListener('DOMContentLoaded', async () => {
  Object.assign(dom, {
    phaseLabel: $('phaseLabel'),
    timeDisplay: $('timeDisplay'),
    sessionLabel: $('sessionLabel'),
    progressRing: $('progressRing'),
    glowRing: $('glowRing'),
    btnStart: $('btnStart'),
    btnReset: $('btnReset'),
    todayCount: $('todayCount'),
    weekCount: $('weekCount'),
    streakCount: $('streakCount'),
    taskList: $('taskList'),
    taskInput: $('taskInput'),
    taskCount: $('taskCount'),
    btnAddTask: $('btnAddTask'),
    btnSettings: $('btnSettings'),
    btnTheme: $('btnTheme'),
    btnSound: $('btnSound'),
    btnMinimize: $('btnMinimize'),
    btnPin: $('btnPin'),
    btnModeSwitch: $('btnModeSwitch'),
    btnShortcutHelp: $('btnShortcutHelp'),
    settingsModal: $('settingsModal'),
    soundModal: $('soundModal'),
    timerSection: $('timerSection'),
    miniSection: $('miniSection'),
    miniTime: $('miniTime'),
    miniProgress: $('miniProgress'),
    statsSection: $('statsSection'),
    tasksSection: $('tasksSection'),
    toolbar: $('toolbar'),
    finishOverlay: $('finishOverlay'),
    finishParticle: $('finishParticle'),
  });

  initApp();
});
