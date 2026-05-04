// main.js
document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const landingPage = document.getElementById('landing-page');
  const appPage = document.getElementById('app-page');
  const launchBtn = document.getElementById('launch-btn');
  const backBtn = document.getElementById('back-btn');
  const startCamBtn = document.getElementById('start-cam-btn');
  const noCamOverlay = document.getElementById('no-cam-overlay');
  
  const videoEl = document.getElementById('webcam-video');
  const canvasEl = document.getElementById('diff-canvas');
  const motionMeterBar = document.getElementById('motion-meter-bar');
  const motionValue = document.getElementById('motion-value');
  const detectionFlash = document.getElementById('detection-flash');
  const activityLog = document.getElementById('activity-log');
  const clearLogBtn = document.getElementById('clear-log-btn');
  
  const sensitivitySlider = document.getElementById('sensitivity-slider');
  const sensitivityVal = document.getElementById('sensitivity-val');
  const volumeSlider = document.getElementById('volume-slider');
  const volumeVal = document.getElementById('volume-val');
  const flashToggle = document.getElementById('flash-toggle');
  const cctvFilterToggle = document.getElementById('cctv-filter-toggle');
  const cameraSelect = document.getElementById('camera-select');
  const overlayEffects = document.querySelector('.overlay-effects');
  
  const statDetections = document.getElementById('stat-detections');
  const statSession = document.getElementById('stat-session');
  
  const camStatusDot = document.getElementById('cam-status-dot');
  const camStatusLabel = document.getElementById('cam-status-label');
  const recDot = document.getElementById('rec-dot');
  const vidTimestamp = document.getElementById('vid-timestamp');
  const liveTime = document.getElementById('live-time');
  
  const proModal = document.getElementById('pro-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const soundBtns = document.querySelectorAll('.sound-btn');
  
  // State
  let selectedSound = 'soda-can';
  let detectionsCount = 0;
  let sessionStartTime = null;
  let sessionTimer = null;
  
  // Init systems
  ScannerSys.init(videoEl, canvasEl);
  ScannerSys.setThreshold(parseInt(sensitivitySlider.value));
  
  AudioSys.init();
  AudioSys.setVolume(parseInt(volumeSlider.value));
  
  if (window.DashboardSys) DashboardSys.init();
  
  // Event Listeners
  launchBtn.addEventListener('click', () => {
    landingPage.classList.add('hidden');
    appPage.classList.remove('hidden');
    AudioSys.init();
    sessionStartTime = Date.now();
    startSessionTimer();
  });
  
  backBtn.addEventListener('click', () => {
    appPage.classList.add('hidden');
    landingPage.classList.remove('hidden');
    ScannerSys.stop();
    updateCamUI(false);
    clearInterval(sessionTimer);
    noCamOverlay.classList.remove('hidden');
  });
  
  startCamBtn.addEventListener('click', async () => {
    startCamBtn.textContent = 'STARTING...';
    const facingMode = document.getElementById('camera-select') ? document.getElementById('camera-select').value : 'environment';
    const success = await ScannerSys.start(facingMode);
    if (success) {
      noCamOverlay.classList.add('hidden');
      updateCamUI(true);
    } else {
      startCamBtn.textContent = 'CAMERA FAILED';
      setTimeout(() => startCamBtn.textContent = 'START CAMERA', 2000);
    }
  });
  
  sensitivitySlider.addEventListener('input', (e) => {
    sensitivityVal.textContent = e.target.value + '%';
    ScannerSys.setThreshold(parseInt(e.target.value));
  });
  
  volumeSlider.addEventListener('input', (e) => {
    volumeVal.textContent = e.target.value + '%';
    AudioSys.setVolume(parseInt(e.target.value));
  });
  
  cctvFilterToggle.addEventListener('change', (e) => {
    if (e.target.checked) {
      videoEl.style.filter = 'grayscale(100%) contrast(1.2) brightness(0.9) sepia(20%)';
    } else {
      videoEl.style.filter = 'none';
    }
  });

  cameraSelect.addEventListener('change', async () => {
    if (ScannerSys.isScanning) {
      ScannerSys.stop();
      updateCamUI(false);
      const success = await ScannerSys.start(cameraSelect.value);
      if (success) {
        updateCamUI(true);
      } else {
        noCamOverlay.classList.remove('hidden');
      }
    }
  });
  
  soundBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.querySelector('.pro')) {
        proModal.classList.remove('hidden');
        return;
      }
      soundBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedSound = btn.dataset.sound;
      AudioSys.play(selectedSound);
    });
  });
  
  modalCloseBtn.addEventListener('click', () => {
    proModal.classList.add('hidden');
  });
  
  clearLogBtn.addEventListener('click', () => {
    activityLog.innerHTML = '<li class="log-empty">Waiting for events...</li>';
  });
  
  // Scanner callbacks
  ScannerSys.onMotionUpdate = (score) => {
    // Score is 0-100
    const displayScore = Math.min(score * 4, 100); 
    motionMeterBar.style.width = displayScore + '%';
    
    if (displayScore > 80) {
      motionMeterBar.style.backgroundColor = 'var(--secondary)';
    } else {
      motionMeterBar.style.backgroundColor = 'var(--primary)';
    }
    
    motionValue.textContent = score.toFixed(1) + '%';
  };
  
  ScannerSys.onMotionDetect = (score) => {
    detectionsCount++;
    statDetections.textContent = detectionsCount;
    
    if (flashToggle.checked) {
      detectionFlash.classList.remove('hidden');
      setTimeout(() => detectionFlash.classList.add('hidden'), 100);
    }
    
    AudioSys.play(selectedSound);
    logEvent(`MOTION DETECTED [${score.toFixed(1)}%] - TRIGGER: ${selectedSound.toUpperCase()}`);
  };
  
  // Helpers
  function updateCamUI(isLive) {
    if (isLive) {
      camStatusDot.style.backgroundColor = 'var(--primary)';
      camStatusDot.style.boxShadow = '0 0 10px var(--primary-glow)';
      camStatusLabel.textContent = 'SYS_ACTIVE';
      camStatusLabel.style.color = 'var(--primary)';
      recDot.style.opacity = 1;
      recDot.style.animation = 'blink 1s infinite step-end';
    } else {
      camStatusDot.style.backgroundColor = '#333';
      camStatusDot.style.boxShadow = 'none';
      camStatusLabel.textContent = 'SYS_IDLE';
      camStatusLabel.style.color = 'var(--text-dim)';
      recDot.style.animation = 'none';
      recDot.style.opacity = 0.2;
    }
  }
  
  function logEvent(msg) {
    const emptyMsg = activityLog.querySelector('.log-empty');
    if (emptyMsg) emptyMsg.remove();
    
    const li = document.createElement('li');
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    li.innerHTML = `<span class="log-time">[${time}]</span> ${msg}`;
    
    activityLog.prepend(li);
    if (activityLog.children.length > 15) {
      activityLog.lastChild.remove();
    }
  }
  
  function startSessionTimer() {
    sessionTimer = setInterval(() => {
      const now = Date.now();
      const diff = Math.floor((now - sessionStartTime) / 1000);
      const mins = Math.floor(diff / 60).toString().padStart(2, '0');
      const secs = (diff % 60).toString().padStart(2, '0');
      statSession.textContent = `${mins}:${secs}`;
    }, 1000);
  }
  
  setInterval(() => {
    const d = new Date();
    const timeStr = d.toLocaleTimeString('en-US', { hour12: false });
    const dateStr = d.toISOString().split('T')[0].replace(/-/g, '/');
    
    liveTime.textContent = timeStr;
    vidTimestamp.textContent = `${dateStr} ${timeStr}`;
    
    const mockTime = document.getElementById('mock-time');
    if (mockTime) mockTime.textContent = timeStr;
  }, 1000);

  // Initial filter application
  if (cctvFilterToggle.checked) {
    videoEl.style.filter = 'grayscale(100%) contrast(1.2) brightness(0.9) sepia(20%)';
  }
});
