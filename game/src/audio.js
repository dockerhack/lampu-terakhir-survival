// audio.js — every sound is a WebAudio synth: no audio files, no
// network. Waves, the lamp's hum, a wraith's hiss, pickup blips, the
// cooking sizzle and the dawn chime. Safe to call before any gesture;
// the context wakes on the first one.

export function makeAudio() {
  const sys = {
    ctx: null,
    muted: false,
    humNodes: null,
  };

  function ensure() {
    if (sys.ctx) return sys.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      sys.ctx = new AC();
    } catch {
      sys.ctx = null;
    }
    return sys.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (sys.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Headless or blocked audio must never break the game.
    }
  }

  function noise(dur, vol, filterFreq) {
    if (sys.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch {
      // Audio must never break the game.
    }
  }

  sys.wake = function wake() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  };
  sys.pickup = function pickup() { tone(660, 0.12, 'sine', 0.14, 990); };
  sys.cast = function cast() { noise(0.25, 0.08, 2400); };
  sys.bite = function bite() { tone(880, 0.09, 'square', 0.1); tone(1174, 0.14, 'square', 0.1); };
  sys.sizzle = function sizzle() { noise(0.7, 0.12, 3200); };
  sys.cooked = function cooked() { tone(523, 0.15, 'sine', 0.14); tone(784, 0.25, 'sine', 0.14); };
  sys.eat = function eat() { tone(392, 0.1, 'triangle', 0.14); tone(330, 0.16, 'triangle', 0.12); };
  sys.repair = function repair() { tone(220, 0.1, 'square', 0.08); tone(330, 0.12, 'square', 0.08); tone(440, 0.16, 'square', 0.08); };
  sys.build = function build() { tone(196, 0.12, 'triangle', 0.14); tone(262, 0.12, 'triangle', 0.14); tone(392, 0.2, 'triangle', 0.14); };
  sys.dash = function dash() { noise(0.18, 0.1, 1800); };
  sys.hiss = function hiss() { noise(0.5, 0.07, 4000); };
  sys.hit = function hit() { tone(140, 0.25, 'sawtooth', 0.18, 70); noise(0.2, 0.15, 900); };
  sys.dissolve = function dissolve() { tone(520, 0.4, 'sine', 0.12, 1560); };
  sys.boss = function boss() { tone(98, 0.8, 'sawtooth', 0.14, 65); tone(147, 0.8, 'sawtooth', 0.1, 98); };
  sys.dawn = function dawn() { tone(523, 0.3, 'sine', 0.14); tone(659, 0.3, 'sine', 0.14); tone(784, 0.5, 'sine', 0.14); };
  sys.gameOver = function gameOver() { tone(392, 0.4, 'sine', 0.14, 196); tone(262, 0.7, 'sine', 0.14, 131); };
  sys.win = function win() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => tone(f, 0.4, 'sine', 0.14), i * 160);
    });
  };
  // The lamp's low hum while it burns at night.
  sys.setHum = function setHum(on) {
    if (sys.muted) on = false;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (on && !sys.humNodes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 58;
        gain.gain.value = 0.035;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        sys.humNodes = { osc, gain };
      } else if (!on && sys.humNodes) {
        sys.humNodes.osc.stop();
        sys.humNodes = null;
      }
    } catch {
      sys.humNodes = null;
    }
  };
  return sys;
}
