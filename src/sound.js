class FlipSound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ac() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  playFlap() {
    const ac = this._ac();
    if (!ac) return;
    const now = ac.currentTime;
    // Soft crisp mechanical flap "clack"
    const len = Math.floor(ac.sampleRate * 0.025);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22)) * 0.12;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(1150, now);
    src.connect(flt).connect(ac.destination);
    src.start(now);
  }

  playSwitch() {
    const ac = this._ac();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.038);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }
}

window.flipSound = new FlipSound();
