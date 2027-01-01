// Tiny synthesized sound effects (no audio files). Browsers only allow audio after a
// key press / click, so the title screen calls OG.audio.unlock().
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  let ctx = null, master = null, noiseBuf = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    const c = ensure(); if (!c || c.state !== 'running') return;
    const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(dur, vol, freq, delay) {
    const c = ensure(); if (!c || c.state !== 'running') return;
    const t0 = c.currentTime + (delay || 0);
    const s = c.createBufferSource(); s.buffer = noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1500; f.Q.value = 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.03);
  }

  OG.audio = {
    unlock: ensure,
    ui() { tone(520, 0.08, 'triangle', 0.12, 780); },
    collect() { tone(660, 0.09, 'triangle', 0.16, 990); tone(990, 0.12, 'triangle', 0.13, 1320, 0.06); },
    full() { tone(220, 0.12, 'square', 0.07, 180); },
    good() { noise(0.07, 0.55, 2200); tone(210, 0.09, 'square', 0.1, 95); },
    perfect() {
      noise(0.08, 0.6, 2600); tone(210, 0.09, 'square', 0.1, 95);
      tone(784, 0.16, 'triangle', 0.14, null, 0.05); tone(1175, 0.2, 'triangle', 0.12, null, 0.12); tone(1568, 0.26, 'sine', 0.1, null, 0.2);
    },
    miss() { tone(190, 0.18, 'sine', 0.13, 120); },
    eat() { for (let i = 0; i < 3; i++) tone(260 + i * 40, 0.07, 'sine', 0.13, 180, i * 0.1); },
    splash() { noise(0.28, 0.33, 900); noise(0.12, 0.2, 3000, 0.02); },
    bubble() { tone(450 + Math.random() * 350, 0.08, 'sine', 0.05, 900); },
    warn() { tone(320, 0.11, 'square', 0.06, 260); },
    sparkle() { tone(1400, 0.1, 'sine', 0.06, 2000); },
    throw() { noise(0.12, 0.2, 2400); tone(420, 0.14, 'triangle', 0.1, 260); },
    thunk() { tone(150, 0.12, 'square', 0.12, 70); noise(0.08, 0.3, 1200); tone(880, 0.16, 'triangle', 0.08, 1320, 0.06); },
    air() { for (let i = 0; i < 4; i++) tone(500 + i * 120, 0.1, 'sine', 0.1, 900 + i * 120, i * 0.06); noise(0.3, 0.12, 700, 0.05); },
    chest() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, null, i * 0.07)); },
  };
})();
