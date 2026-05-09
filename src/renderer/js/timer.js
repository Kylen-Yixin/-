function initTimer() {
  window.pomodoroAPI.onTimerStateChange((data) => {
    state.phase = data.type;
    state.timeRemaining = data.remainingSeconds;
    state.timeTotal = data.totalSeconds;
    state.timerState = data.state;
    state.sessionCount = data.sessionCount;
    renderTimer();
  });

  window.pomodoroAPI.onTick((data) => {
    state.timeRemaining = data.remainingSeconds;
    state.timeTotal = data.totalSeconds;
    updateTimerDisplay();
  });

  window.pomodoroAPI.onTimerComplete((data) => {
    refreshStats();
    if (data.type === 'work') {
      playFinishAnimation();
    }
  });

  dom.btnStart.addEventListener('click', toggleTimer);
  dom.btnReset.addEventListener('click', resetTimer);

  renderTimer();
}

async function toggleTimer() {
  switch (state.timerState) {
    case 'IDLE':
    case 'COMPLETED':
      await window.pomodoroAPI.startTimer('work');
      break;
    case 'RUNNING':
      await window.pomodoroAPI.pauseTimer();
      break;
    case 'PAUSED':
      await window.pomodoroAPI.resumeTimer();
      break;
  }
}

async function resetTimer() {
  await window.pomodoroAPI.resetTimer();
}

function renderTimer() {
  const labels = {
    work: '专注工作',
    shortBreak: '短休息',
    longBreak: '长休息',
  };

  const phaseColor = state.phase === 'work' ? 'var(--color-primary)' : 'var(--color-break)';
  dom.phaseLabel.textContent = labels[state.phase] || '专注工作';
  dom.phaseLabel.style.color = phaseColor;
  dom.sessionLabel.textContent = `第 ${state.sessionCount} 个番茄`;

  // Breathing glow - active only during RUNNING
  const ringContainer = dom.progressRing.closest('.timer-ring-container');
  ringContainer.classList.toggle('breathe', state.timerState === 'RUNNING');

  setRingColor(state.phase === 'work');
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const timeStr = formatTime(state.timeRemaining);
  dom.timeDisplay.textContent = timeStr;
  dom.miniTime.textContent = formatTimeShort(state.timeRemaining);

  updateRing(state.timeRemaining, state.timeTotal);

  // Mini mode progress bar
  const progress = state.timeTotal > 0 ? state.timeRemaining / state.timeTotal : 0;
  dom.miniProgress.style.width = `${(1 - progress) * 100}%`;

  // Button text
  if (state.timerState === 'RUNNING') {
    dom.btnStart.textContent = '暂停';
  } else if (state.timerState === 'PAUSED') {
    dom.btnStart.textContent = '继续';
  } else {
    dom.btnStart.textContent = '开始';
  }
}
