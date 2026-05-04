// dashboard.js
const DashboardSys = {
  init() {
    this.bindCameraSelect();
  },

  bindCameraSelect() {
    const cameraSelect = document.getElementById('camera-select');
    if (cameraSelect) {
      cameraSelect.addEventListener('change', async (e) => {
        const facingMode = e.target.value;
        if (window.ScannerSys && window.ScannerSys.isScanning) {
          window.ScannerSys.stop();
          const startCamBtn = document.getElementById('start-cam-btn');
          if (startCamBtn) {
            startCamBtn.textContent = 'SWITCHING...';
            const success = await window.ScannerSys.start(facingMode);
            if (success) {
              startCamBtn.textContent = 'CAMERA LIVE';
            } else {
              startCamBtn.textContent = 'CAMERA FAILED';
            }
          }
        }
      });
    }
  }
};
