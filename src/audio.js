// Web Audio API 復古 8-bit 音效合成器（無外部音訊檔）
import { MUTE_KEY } from './config.js';

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastBlipTime = 0;
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(value) {
    this.muted = Boolean(value);
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
      this.uiClick();
    }
    return this.muted;
  }

  _tone(type, freqStart, freqEnd, duration, gainVal = 0.08, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  _noise(duration, gainVal = 0.06, delay = 0, filterFreq = 1200) {
    if (this.muted || !this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  uiClick() {
    this._tone('square', 620, 880, 0.045, 0.04);
  }

  swordSlash() {
    this._noise(0.09, 0.075, 0, 2200);
    this._tone('sawtooth', 520, 170, 0.08, 0.045);
  }

  enemyHit() {
    this._tone('square', 230, 95, 0.08, 0.07);
    this._noise(0.05, 0.05, 0, 900);
  }

  enemyDie() {
    this._tone('square', 320, 140, 0.08, 0.06, 0);
    this._tone('square', 180, 72, 0.14, 0.06, 0.055);
    this._noise(0.11, 0.05, 0.02, 700);
  }

  playerHurt() {
    this._tone('sawtooth', 190, 75, 0.16, 0.09);
    this._tone('square', 120, 62, 0.14, 0.06, 0.04);
  }

  pickupCoin() {
    this._tone('square', 988, 988, 0.055, 0.045, 0);
    this._tone('square', 1319, 1319, 0.095, 0.045, 0.05);
  }

  pickupKey() {
    const notes = [659, 880, 1175, 1568];
    notes.forEach((n, i) => this._tone('square', n, n, 0.085, 0.055, i * 0.055));
  }

  equipWeapon() {
    const notes = [392, 523, 659, 784, 1047];
    notes.forEach((n, i) => this._tone('square', n, n, 0.09, 0.055, i * 0.06));
  }

  chestOpen() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this._tone('triangle', n, n * 1.01, 0.11, 0.09, i * 0.065));
    this._tone('square', 1047, 1047, 0.24, 0.045, 0.26);
  }

  doorUnlock() {
    this._tone('square', 220, 180, 0.1, 0.06, 0);
    this._tone('triangle', 330, 494, 0.14, 0.08, 0.09);
    this._tone('square', 659, 880, 0.18, 0.05, 0.2);
  }

  healPotion() {
    const notes = [440, 554, 659, 880];
    notes.forEach((n, i) => this._tone('triangle', n, n * 1.04, 0.1, 0.075, i * 0.055));
  }

  springHeal() {
    const notes = [523, 659, 784, 988, 1319];
    notes.forEach((n, i) => this._tone('sine', n, n, 0.14, 0.065, i * 0.07));
  }

  levelUp() {
    const seq = [
      [523, 0.08],
      [659, 0.08],
      [784, 0.08],
      [1047, 0.14],
      [784, 0.08],
      [1047, 0.26],
    ];
    let t = 0;
    for (const [freq, dur] of seq) {
      this._tone('square', freq, freq, dur, 0.055, t);
      this._tone('triangle', freq / 2, freq / 2, dur, 0.06, t);
      t += dur + 0.015;
    }
  }

  dialogBlip() {
    if (!this.ctx || this.muted) return;
    const now = performance.now();
    if (now - this.lastBlipTime < 46) return;
    this.lastBlipTime = now;
    const pitch = 520 + Math.floor(Math.random() * 140);
    this._tone('square', pitch, pitch * 0.92, 0.025, 0.022);
  }

  saveChime() {
    this._tone('triangle', 740, 740, 0.07, 0.055, 0);
    this._tone('triangle', 988, 988, 0.12, 0.055, 0.07);
  }

  bossRoar() {
    this._tone('sawtooth', 140, 58, 0.42, 0.1, 0);
    this._noise(0.32, 0.075, 0.05, 420);
  }

  bossSlam() {
    this._tone('triangle', 120, 42, 0.25, 0.14, 0);
    this._noise(0.22, 0.09, 0, 320);
  }

  victoryFanfare() {
    const seq = [
      [523, 0.11],
      [523, 0.11],
      [523, 0.11],
      [659, 0.24],
      [587, 0.11],
      [659, 0.11],
      [784, 0.26],
      [1047, 0.45],
    ];
    let t = 0;
    for (const [freq, dur] of seq) {
      this._tone('square', freq, freq, dur, 0.055, t);
      this._tone('triangle', freq / 2, freq / 2, dur, 0.065, t);
      t += dur + 0.02;
    }
  }

  gameOver() {
    const seq = [
      [392, 0.2],
      [349, 0.2],
      [330, 0.22],
      [262, 0.45],
    ];
    let t = 0;
    for (const [freq, dur] of seq) {
      this._tone('triangle', freq, freq * 0.96, dur, 0.08, t);
      t += dur + 0.04;
    }
  }
}

export const audio = new RetroAudio();
