// audio.js
const AudioSys = {
  ctx: null,
  volume: 0.8,
  isPlaying: false,

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  },

  setVolume(vol) {
    this.volume = vol / 100;
  },

  play(type) {
    if (!this.ctx) this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    
    const now = this.ctx.currentTime;
    
    if (type === 'soda-can') {
      // Sharper, higher metallic crunch
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.15);
      gainNode.gain.setValueAtTime(this.volume, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
      
      // Add a secondary oscillator for more crunch
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(2000, now);
      osc2.frequency.exponentialRampToValueAtTime(300, now + 0.1);
      osc2.connect(gainNode);
      osc2.start(now);
      osc2.stop(now + 0.1);
      
      this.addNoise(0.15, 'highpass', 3000, 0.1);
    } else if (type === 'metal-can') {
      // Hollow, resonating metallic clonk
      osc.type = 'square';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);
      gainNode.gain.setValueAtTime(this.volume, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
      
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(150, now);
      osc2.frequency.linearRampToValueAtTime(50, now + 0.5);
      osc2.connect(gainNode);
      osc2.start(now);
      osc2.stop(now + 0.5);
      
      this.addNoise(0.4, 'bandpass', 800, 0.4);
    }
    
    this.animateVisualizer();
  },
  
  addNoise(duration, filterType, freq, decayTime) {
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + decayTime);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    noise.start();
  },

  animateVisualizer() {
    this.isPlaying = true;
    const bars = document.querySelectorAll('.wbar');
    
    let frames = 0;
    const maxFrames = 30; // Slightly longer animation
    const animate = () => {
      if (frames > maxFrames) {
        bars.forEach(bar => {
          bar.style.height = '4px';
          bar.classList.remove('active');
        });
        this.isPlaying = false;
        return;
      }
      
      const decay = 1 - (frames / maxFrames);
      bars.forEach(bar => {
        const height = Math.max(4, Math.random() * 80 * decay + 4);
        bar.style.height = `${height}%`;
        if (height > 10) bar.classList.add('active');
        else bar.classList.remove('active');
      });
      
      frames++;
      requestAnimationFrame(animate);
    };
    
    animate();
  }
};
