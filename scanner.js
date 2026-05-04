// scanner.js
const ScannerSys = {
  video: null,
  canvas: null,
  ctx: null,
  offscreenCanvas: null,
  offCtx: null,
  stream: null,
  isScanning: false,
  previousImageData: null,
  threshold: 8,
  onMotionDetect: null,
  onMotionUpdate: null,
  lastDetectTime: 0,
  detectCooldown: 1500,
  prevCoM: null,

  init(videoEl, canvasEl) {
    this.video = videoEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    
    this.offscreenCanvas = document.createElement('canvas');
    this.offCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
  },

  async start(facingMode = 'environment') {
    try {
      const videoConstraints = { width: { ideal: 640 }, height: { ideal: 480 } };
      if (facingMode) {
        videoConstraints.facingMode = { ideal: facingMode };
      }
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        video: videoConstraints, 
        audio: false 
      });
      this.video.srcObject = this.stream;
      await this.video.play();
      
      this.offscreenCanvas.width = this.video.videoWidth;
      this.offscreenCanvas.height = this.video.videoHeight;
      this.canvas.width = this.video.videoWidth;
      this.canvas.height = this.video.videoHeight;
      
      this.isScanning = true;
      this.scanLoop();
      return true;
    } catch (err) {
      console.error("Camera error:", err);
      return false;
    }
  },

  stop() {
    this.isScanning = false;
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
    }
  },

  setThreshold(val) {
    this.threshold = val; 
  },

  scanLoop() {
    if (!this.isScanning) return;
    
    if (this.video.readyState === this.video.HAVE_ENOUGH_DATA) {
      // Draw video to offscreen canvas for processing
      this.offCtx.drawImage(this.video, 0, 0, this.offscreenCanvas.width, this.offscreenCanvas.height);
      const currentData = this.offCtx.getImageData(0, 0, this.offscreenCanvas.width, this.offscreenCanvas.height);
      
      if (this.previousImageData) {
        // Prepare main canvas for diff visualization
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        const diffData = this.ctx.createImageData(this.canvas.width, this.canvas.height);
        
        let diffPixels = 0;
        let sumX = 0;
        let sumY = 0;
        const step = 2; // Increased resolution for better visuals
        const data = currentData.data;
        const prevData = this.previousImageData.data;
        const width = this.offscreenCanvas.width;
        
        for (let i = 0; i < data.length; i += 4 * step) {
          const rDiff = Math.abs(data[i] - prevData[i]);
          const gDiff = Math.abs(data[i+1] - prevData[i+1]);
          const bDiff = Math.abs(data[i+2] - prevData[i+2]);
          const totalDiff = rDiff + gDiff + bDiff;
          
          if (totalDiff > 35) { // Lowered color difference threshold for more sensitivity
            diffPixels++;
            
            const pixelIndex = i / 4;
            const x = pixelIndex % width;
            const y = Math.floor(pixelIndex / width);
            sumX += x;
            sumY += y;
            
            // Draw visual feedback on the main canvas
            // We use a high-tech cyan color for the motion diff
            for (let s = 0; s < step; s++) {
              const idx = i + (s * 4);
              if (idx < diffData.data.length) {
                diffData.data[idx] = 0;     // R
                diffData.data[idx+1] = 255; // G (Cyan-ish)
                diffData.data[idx+2] = 255; // B
                diffData.data[idx+3] = 180; // Alpha
              }
            }
          }
        }
        
        // Put the diff visualization on the screen
        this.ctx.putImageData(diffData, 0, 0);
        
        // Calculate motion score (percentage of changed pixels)
        const totalChecked = (data.length / 4) / step;
        const motionScore = (diffPixels / totalChecked) * 100;
        
        if (this.onMotionUpdate) {
          this.onMotionUpdate(motionScore);
        }
        
        let velocity = 0;
        if (diffPixels > 0) {
          const currentCoM = { x: sumX / diffPixels, y: sumY / diffPixels };
          if (this.prevCoM) {
            const dx = currentCoM.x - this.prevCoM.x;
            const dy = currentCoM.y - this.prevCoM.y;
            velocity = Math.sqrt(dx * dx + dy * dy);
          }
          this.prevCoM = currentCoM;
        } else {
          this.prevCoM = null;
        }
        
        const now = Date.now();
        // The threshold from the slider (1-30) is compared to motionScore
        // Lowered velocity threshold to make it easier to trigger
        if (motionScore > this.threshold && velocity > 5 && (now - this.lastDetectTime > this.detectCooldown)) {
          this.lastDetectTime = now;
          if (this.onMotionDetect) {
            this.onMotionDetect(motionScore);
          }
        }
      }
      
      this.previousImageData = currentData;
    }
    
    requestAnimationFrame(() => this.scanLoop());
  }
};
