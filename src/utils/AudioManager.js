class AudioManager {
  constructor() {
    this.context = null;
    this.sfxMuted = false;
    this.musicMuted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensureContext() {
    if (this.context || typeof window === "undefined") {
      return this.context;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }

    try {
      this.context = new AudioContextClass();
    } catch (error) {
      this.context = null;
    }

    return this.context;
  }

  unlock() {
    const context = this.ensureContext();
    if (context?.state === "suspended") {
      context.resume().catch(() => {});
    }
  }

  play(name) {
    if (this.sfxMuted) {
      return;
    }
    const context = this.ensureContext();
    if (!context || context.state !== "running") {
      return;
    }

    const presets = {
      service: [440, 0.055, "triangle", 0.055],
      tip: [820, 0.08, "sine", 0.075],
      combo: [1040, 0.1, "square", 0.045],
      fail: [160, 0.18, "sawtooth", 0.07],
      click: [560, 0.045, "triangle", 0.035],
      clear: [690, 0.07, "sine", 0.055],
    };
    const [frequency, duration, type, gainValue] = presets[name] ?? presets.click;
    this.tone(frequency, duration, type, gainValue);
  }

  tone(frequency, duration, type, gainValue) {
    const context = this.context;
    if (!context) {
      return;
    }

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainValue, context.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
  }

  startMusic() {
    this.unlock();
    this.stopMusic();
    if (this.musicMuted || !this.ensureContext()) {
      return;
    }

    const notes = [294, 370, 440, 392, 330, 392, 494, 440];
    this.musicTimer = window.setInterval(() => {
      const context = this.ensureContext();
      if (!context || context.state !== "running" || this.musicMuted) {
        return;
      }
      const frequency = notes[this.musicStep % notes.length];
      this.tone(frequency, 0.08, "sine", 0.018);
      this.musicStep += 1;
    }, 520);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  toggleSfx() {
    this.sfxMuted = !this.sfxMuted;
    if (!this.sfxMuted) {
      this.play("click");
    }
    return this.sfxMuted;
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicMuted) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
    return this.musicMuted;
  }
}

export const audioManager = new AudioManager();
