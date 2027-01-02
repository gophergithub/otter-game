// Tiny synthesized sound effects (no audio files). Browsers only allow audio after a
// key press / click, so the title screen calls OG.audio.unlock().
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  let ctx = null, master = null, noiseBuf = null, mus = null, amb = null, musicOn = true;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.68;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      buildMusic();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }


  // ---------- music: one soft generator per biome, crossfaded by where you are ----------
  // Each biome has its own key, tempo, sound and chord loop. All play on one bus that gets muffled the deeper you dive.
  const MUS = [
    { name: 'shallows', root: 60, bpm: 92, prog: [[0, 0], [7, 0], [9, 1], [5, 0]], scale: [0, 2, 4, 7, 9], timbre: 'marimba', vol: 1, dens: 0.6, seed: 5, oct: 0 },
    { name: 'kelp', root: 55, bpm: 76, prog: [[0, 0], [9, 1], [5, 0], [7, 0]], scale: [0, 2, 4, 7, 9], timbre: 'flute', vol: 0.95, dens: 0.42, seed: 9, oct: 0 },
    { name: 'reef', root: 62, bpm: 108, prog: [[0, 0], [5, 0], [7, 0], [5, 0]], scale: [0, 2, 4, 7, 9], timbre: 'steel', vol: 0.9, dens: 0.7, seed: 13, oct: 0 },
    { name: 'wreck', root: 64, bpm: 88, prog: [[0, 0], [10, 0], [5, 0], [0, 0]], scale: [0, 2, 4, 7, 9, 10], timbre: 'marimba', vol: 0.9, dens: 0.5, seed: 21, oct: -12 },
    { name: 'deep', root: 65, bpm: 66, prog: [[0, 0], [2, 0], [0, 0], [7, 0]], scale: [0, 2, 4, 6, 7, 11], timbre: 'bell', vol: 1, dens: 0.34, seed: 27, oct: 12 },
    { name: 'ruins', root: 57, bpm: 78, prog: [[0, 0], [5, 0], [9, 1], [7, 0]], scale: [0, 2, 4, 7, 9], timbre: 'steel', vol: 0.9, dens: 0.4, seed: 33, oct: -12 },
    { name: 'glacier', root: 62, bpm: 100, prog: [[0, 0], [7, 0], [9, 1], [4, 1]], scale: [0, 2, 4, 7, 9], timbre: 'bell', vol: 0.95, dens: 0.55, seed: 41, oct: 0 },
  ];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function rngS(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function buildMusic() {
    const bus = ctx.createGain(); bus.gain.value = musicOn ? 1 : 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; lp.Q.value = 0.4;
    const dry = ctx.createGain(); dry.gain.value = 0.3;   // overall music level: gentle
    const dl = ctx.createDelay(1); dl.delayTime.value = 0.31;
    const fb = ctx.createGain(); fb.gain.value = 0.34; const wet = ctx.createGain(); wet.gain.value = 0.3;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2400;
    bus.connect(lp); lp.connect(dry); dry.connect(master);
    lp.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(master);
    const gens = MUS.map((m, i) => {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(bus);
      const r = rngS(m.seed * 101 + 7); let idx = 2; const motif = [];
      for (let k = 0; k < 16; k++) { idx = clamp(idx + Math.round((r() - 0.5) * 3), 0, m.scale.length * 2 - 1); motif.push(r() < m.dens ? idx : -1); }
      motif[0] = motif[0] < 0 ? 2 : motif[0];
      return { m, g, motif, next: 0, step: 0, bar: 0, w: 0, r };
    });
    mus = { bus, lp, gens, wetG: wet };
    // no constant background noise beds; only occasional one-shot sounds use amb timers
    amb = { whaleT: 25, pupT: 6, swimT: 0 };
  }
  function note(dest, f, t0, dur, timbre, vol, att) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    let type = 'sine', a = att || 0.006, end = dur;
    if (timbre === 'marimba') { type = 'triangle'; end = Math.min(dur, 0.55); }
    else if (timbre === 'steel') { type = 'triangle'; end = Math.min(dur, 0.42); }
    else if (timbre === 'flute') { type = 'sine'; a = 0.07; end = dur; }
    else if (timbre === 'bell') { type = 'sine'; end = Math.min(dur, 1.6); }
    else if (timbre === 'pad') { type = 'triangle'; a = 0.35; end = dur; }
    o.type = type; o.frequency.value = f;
    if (timbre === 'flute') { const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5; vg.gain.value = f * 0.006; v.connect(vg); vg.connect(o.frequency); v.start(t0); v.stop(t0 + end + 0.1); }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + end + 0.05);
    if (timbre === 'bell') { const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.frequency.value = f * 2.76; g2.gain.setValueAtTime(vol * 0.3, t0); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.7); o2.connect(g2); g2.connect(dest); o2.start(t0); o2.stop(t0 + 0.75); }
  }
  function genStep(G, t0) {
    const m = G.m, beat = 60 / m.bpm / 2, bar = G.bar % m.prog.length, s = G.step, ch = m.prog[bar];
    const root = m.root + ch[0], third = ch[1] ? 3 : 4, dest = G.g;
    if (s === 0) {
      [0, third, 7].forEach((iv) => note(dest, mtof(root + iv + (m.timbre === 'bell' ? 0 : -12) + 12), t0, beat * 8.2, 'pad', 0.05 * m.vol, 0.5));
      note(dest, mtof(root - 24 + 12 + (m.oct < 0 ? 0 : 0)), t0, beat * 3.6, 'flute', 0.11 * m.vol, 0.03);
    } else if (s === 4) note(dest, mtof(root - 17 + 12), t0, beat * 3, 'flute', 0.07 * m.vol, 0.03);
    const mi = G.motif[(G.bar % 2) * 8 + s];
    if (mi >= 0) {
      const sc = m.scale, oct = Math.floor(mi / sc.length), deg = sc[mi % sc.length];
      const nn = root + deg + 12 * oct + m.oct + (m.timbre === 'steel' ? 12 : 0);
      note(dest, mtof(nn), t0 + (G.r() < 0.15 ? beat * 0.12 : 0), beat * (m.timbre === 'flute' ? 3 : 1.6), m.timbre, (m.timbre === 'bell' ? 0.1 : 0.13) * m.vol, m.timbre === 'flute' ? 0.07 : 0.006);
    }
    if (m.timbre === 'steel' && (s === 2 || s === 6)) note(dest, mtof(root + 12 + (s === 2 ? 0 : 7)), t0, beat * 0.9, 'steel', 0.05, 0.005);
    G.step++; if (G.step >= 8) { G.step = 0; G.bar++; if (G.bar % 2 === 0 && G.r() < 0.5) { const i = Math.floor(G.r() * 16); G.motif[i] = G.r() < 0.6 ? Math.max(0, Math.min(G.m.scale.length * 2 - 1, (G.motif[i] < 0 ? 2 : G.motif[i]) + (G.r() < 0.5 ? 1 : -1))) : -1; } }
    return beat;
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
    clink() { tone(1800, 0.07, 'square', 0.07, 1200); tone(2600, 0.1, 'triangle', 0.06, null, 0.02); noise(0.04, 0.3, 4000); },
    rumble() { tone(55, 0.6, 'sawtooth', 0.09, 38); noise(0.5, 0.14, 220); },
    boom() { noise(0.55, 0.5, 420); tone(70, 0.5, 'sine', 0.2, 34); },
    zap() { tone(900, 0.16, 'sawtooth', 0.06, 200); noise(0.1, 0.3, 3000); },
    thunder() { noise(1.3, 0.45, 300); tone(48, 1.1, 'sine', 0.14, 30); },
    hurt() { tone(300, 0.22, 'sawtooth', 0.09, 120); noise(0.12, 0.25, 900); },
    ping() { tone(900, 0.5, 'sine', 0.1, 1500); tone(1350, 0.6, 'sine', 0.05, 2000, 0.12); },
    pump() { tone(260, 0.07, 'square', 0.06, 520); noise(0.05, 0.3, 3000); },
    flip() { tone(500, 0.18, 'triangle', 0.09, 1100); },
    shield() { tone(420, 0.3, 'sine', 0.1, 840); tone(630, 0.3, 'sine', 0.06, 1260, 0.08); },
    dash() { noise(0.18, 0.35, 2600); tone(300, 0.15, 'sine', 0.06, 700); },
    whoosh() { noise(0.35, 0.3, 1800); tone(400, 0.3, 'sine', 0.05, 900); },

    // called every frame: music crossfade, depth muffling, ambience, swim sounds
    update(x, y, dt, playing, speed, boost) {
      if (!ctx || ctx.state !== 'running' || !mus) return;
      const now = ctx.currentTime, B = OG.BIOMES || [];
      // biome weights from position: a smooth 600-unit crossfade at each border
      const sW = B.map((b, i) => (i === 0 ? 1 : sm((x - (b.x0 - 300)) / 600)));
      mus.gens.forEach((G, i) => {
        const w = Math.max(0, sW[i] - (sW[i + 1] || 0));
        G.g.gain.setTargetAtTime(w, now, 0.5); G.w = w;
        if (w > 0.02) {
          if (!G.next || G.next < now - 0.1) G.next = now + 0.06;
          let guard = 0;
          while (G.next < now + 0.3 && guard++ < 8) G.next += genStep(G, G.next);
        } else G.next = 0;
      });
      const dep = clamp((y - 60) / 640, 0, 1), under = sm((y - 60) / 14);
      mus.lp.frequency.setTargetAtTime(7200 - 5600 * dep, now, 0.3);
      // faint swimming
      if (playing && speed > 8) {
        amb.swimT -= dt;
        if (amb.swimT <= 0) {
          amb.swimT = clamp(0.95 - speed / 110, 0.3, 0.9);
          const v = clamp(0.035 + speed / 1600, 0.04, 0.1) * (boost ? 1.5 : 1);
          if (under > 0.5) { noise(0.24, v, 520 + speed * 5); if (boost) noise(0.12, v * 0.6, 1400, 0.03); } else { noise(0.2, v * 1.2, 1500 + speed * 6); }
        }
      } else amb.swimT = 0;
      // far-off whale song in the deep
      if (y > 220 && x > 5500) {
        amb.whaleT -= dt;
        if (amb.whaleT <= 0) { amb.whaleT = 30 + Math.random() * 30; const f = 110 + Math.random() * 40; tone(f, 2.6, 'sine', 0.05, f * 0.62); tone(f * 1.5, 2.4, 'sine', 0.025, f * 1.05, 0.15); }
      }
    },
    _dbg() { return { state: ctx && ctx.state, w: mus ? mus.gens.map((g) => +g.w.toFixed(2)) : null, lp: mus ? Math.round(mus.lp.frequency.value) : null }; },
    toggleMusic() { musicOn = !musicOn; if (mus) mus.bus.gain.setTargetAtTime(musicOn ? 1 : 0, ctx.currentTime, 0.15); return musicOn; },
    pup() { const f = 1050 + Math.random() * 350; tone(f, 0.07, 'sine', 0.085, f * 1.45); tone(f * 1.15, 0.1, 'sine', 0.075, f * 1.75, 0.085); },
    chirp() { tone(640, 0.08, 'triangle', 0.07, 940); tone(820, 0.1, 'triangle', 0.06, 1180, 0.09); },
    zz() { tone(300, 0.5, 'sine', 0.05, 220); },
    chime() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.3, 'sine', 0.08, null, i * 0.09)); },
    heart() { tone(880, 0.09, 'sine', 0.06, 1180); },
    throw() { noise(0.12, 0.2, 2400); tone(420, 0.14, 'triangle', 0.1, 260); },
    thunk() { tone(150, 0.12, 'square', 0.12, 70); noise(0.08, 0.3, 1200); tone(880, 0.16, 'triangle', 0.08, 1320, 0.06); },
    air() { for (let i = 0; i < 4; i++) tone(500 + i * 120, 0.1, 'sine', 0.1, 900 + i * 120, i * 0.06); noise(0.3, 0.12, 700, 0.05); },
    chest() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, null, i * 0.07)); },
  };
})();
