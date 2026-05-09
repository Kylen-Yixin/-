let audioElement = null;
let currentSound = 'none';

function initSounds() {
  dom.btnSound.addEventListener('click', openSoundModal);

  $('btnSoundClose').addEventListener('click', closeSoundModal);
  $('soundModal').addEventListener('click', (e) => {
    if (e.target === $('soundModal')) closeSoundModal();
  });

  $('soundVolume').addEventListener('input', (e) => {
    if (audioElement) {
      audioElement.volume = e.target.value / 100;
    }
    if (state.settings) {
      state.settings.soundVolume = parseInt(e.target.value);
    }
  });
}

async function openSoundModal() {
  const soundList = $('soundList');
  soundList.innerHTML = '';

  const sounds = [
    { id: 'none', label: '无', icon: '🔇' },
    { id: 'rain', label: '雨声', icon: '🌧️' },
    { id: 'forest', label: '森林', icon: '🌲' },
    { id: 'cafe', label: '咖啡馆', icon: '☕' },
    { id: 'ocean', label: '海浪', icon: '🌊' },
  ];

  const current = state.settings?.sound || 'none';

  sounds.forEach((s) => {
    const div = document.createElement('div');
    div.className = `sound-item ${s.id === current ? 'sound-item-active' : ''}`;
    div.dataset.sound = s.id;
    div.innerHTML = `<span>${s.icon}</span><span>${s.label}</span>`;

    div.addEventListener('click', () => selectSound(s.id));

    soundList.appendChild(div);
  });

  // Show volume control if sound is not 'none'
  $('volumeControl').style.display = current !== 'none' ? 'block' : 'none';
  $('soundVolume').value = state.settings?.soundVolume || 50;

  $('soundModal').classList.add('active');
}

function closeSoundModal() {
  $('soundModal').classList.remove('active');
}

function selectSound(soundId) {
  state.settings.sound = soundId;
  window.pomodoroAPI.saveSettings(state.settings);

  // Update active state
  document.querySelectorAll('.sound-item').forEach((el) => {
    el.classList.toggle('sound-item-active', el.dataset.sound === soundId);
  });

  $('volumeControl').style.display = soundId !== 'none' ? 'block' : 'none';

  playSound(soundId);
}

function playSound(soundId) {
  if (audioElement) {
    audioElement.pause();
    audioElement = null;
  }

  if (soundId === 'none') return;

  audioElement = new Audio(`assets/sounds/${soundId}.mp3`);
  audioElement.loop = true;
  audioElement.volume = (state.settings?.soundVolume || 50) / 100;

  audioElement.play().catch(() => {
    // Autoplay blocked — user interaction needed
  });
}

function pauseSound() {
  if (audioElement) {
    audioElement.pause();
  }
}

function resumeSound() {
  if (audioElement && state.settings?.sound !== 'none') {
    audioElement.play().catch(() => {});
  }
}

function stopSound() {
  if (audioElement) {
    audioElement.pause();
    audioElement.currentTime = 0;
  }
}
