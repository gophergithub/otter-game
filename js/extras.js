// v0.8.0 extras: friendly otter pals, swift currents and geysers, ring rallies, sparkle-sand digging,
// surface life (dolphins, icebergs, seals) and the drawings for the new creatures and ruins.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const F = OG.fauna;
  const X = (OG.extras = {});
  const { SURF } = OG.C;
  const B = OG.BIOMES;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rngS = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const fy = (x) => OG.floorY(x);
  const okX = (x, pad) => !OG.nearCave(x) && !OG.nearTrench(x, pad === undefined ? 30 : pad);
  const flat = (x) => Math.abs(fy(x + 8) - fy(x - 8)) < 7;
  const E = (ctx, x, y, rx, ry, rot) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); };

  // =============================== creature and prop drawings ===============================
  F.dolphin = function (ctx, x, y, ang, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s); ctx.lineJoin = 'round';
    ctx.fillStyle = '#5f7f98';
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-16, -1, -19, -5); ctx.lineTo(-16, 0); ctx.lineTo(-19, 5); ctx.quadraticCurveTo(-16, 1, -12, 0); ctx.fill();
    const g = ctx.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, '#6d8fab'); g.addColorStop(0.6, '#9db8cc'); g.addColorStop(1, '#eef4f7');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-6, -6, 4, -4.6); ctx.quadraticCurveTo(10, -4, 13, -1.2);
    ctx.lineTo(17, -0.8); ctx.quadraticCurveTo(17.6, 0.3, 16, 0.8); ctx.lineTo(12, 1.6); ctx.quadraticCurveTo(5, 5.5, -4, 3.8); ctx.quadraticCurveTo(-9, 2.6, -13, 0); ctx.fill();
    ctx.fillStyle = '#5f7f98'; ctx.beginPath(); ctx.moveTo(-3, -4.6); ctx.quadraticCurveTo(-3.6, -8.6, -7, -9); ctx.quadraticCurveTo(-6, -6, -7.6, -3.8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3, 2.6); ctx.quadraticCurveTo(1, 6, -2, 6.6); ctx.quadraticCurveTo(0, 3, 0.6, 2.2); ctx.fill();
    ctx.fillStyle = '#10202c'; ctx.beginPath(); ctx.arc(9.4, -1.6, 0.7, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(16,32,44,0.6)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(17, 0.5); ctx.quadraticCurveTo(13, 1.7, 10.6, 0.6); ctx.stroke();
    ctx.restore();
  };
  F.penguin = function (ctx, x, y, dir, t, ph) {
    const fl = Math.sin(t * 7 + ph) * 0.6;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.moveTo(-6, 0.6); ctx.lineTo(-10, -1 + fl); ctx.lineTo(-10, 2.6 + fl); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1e2a3a'; E(ctx, 0, 0, 7, 3.6); ctx.fill();
    ctx.fillStyle = '#f4f8fb'; E(ctx, 0.6, 1.4, 5.6, 2.2); ctx.fill();
    ctx.fillStyle = '#1e2a3a'; E(ctx, 6, -0.6, 2.6, 2.4); ctx.fill();
    ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.moveTo(8.2, -0.4); ctx.lineTo(11, 0.3); ctx.lineTo(8.2, 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(6.6, -1.1, 0.7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10202c'; ctx.beginPath(); ctx.arc(6.8, -1.1, 0.35, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2b3b52'; ctx.save(); ctx.translate(-0.5, 0.4); ctx.rotate(0.6 + fl * 0.5); E(ctx, 0, 2.6, 1.2, 3.2); ctx.fill(); ctx.restore();
    ctx.restore();
  };
  F.octopus = function (ctx, x, y, s, t, hue, ph) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
    const col = 'hsl(' + hue + ',62%,58%)', dk = 'hsl(' + hue + ',55%,42%)';
    ctx.strokeStyle = col; ctx.lineWidth = 2.1;
    for (let i = 0; i < 7; i++) {
      const wv = Math.sin(t * 1.4 + ph + i * 0.9) * 2.2;
      ctx.beginPath(); ctx.moveTo(-8 + i * 2.6, -3); ctx.quadraticCurveTo(-11 + i * 3.2 + wv, 1, -13 + i * 4.4 + wv * 1.3, 1.2 + Math.sin(i * 2) * 0.6); ctx.stroke();
    }
    ctx.fillStyle = col; E(ctx, 0, -9, 7, 8.2); ctx.fill();
    ctx.fillStyle = dk; for (const d of [[-3, -13, 1.2], [2.4, -14, 0.9], [4, -10, 1]]) { ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fff'; E(ctx, -2.8, -6.6, 1.9, 2.3); ctx.fill(); E(ctx, 2.8, -6.6, 1.9, 2.3); ctx.fill();
    const bl = Math.sin(t * 0.7 + ph) > 0.96 ? 0.2 : 1;
    ctx.fillStyle = '#10202c'; E(ctx, -2.5, -6.4, 0.9, 1.5 * bl); ctx.fill(); E(ctx, 3.1, -6.4, 0.9, 1.5 * bl); ctx.fill();
    ctx.restore();
  };
  F.manta = function (ctx, x, y, dir, t, ph) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.55, 1.55); ctx.translate(-x, -y); F.ray(ctx, x, y, dir, t, ph); ctx.restore();
  };
  F.narwhal = function (ctx, x, y, dir, t, ph) {
    const sw = Math.sin(t * 2.2 + ph) * 2.2;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.lineJoin = 'round';
    ctx.strokeStyle = '#f2ead2'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(15, -1); ctx.lineTo(30, -3.2); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,170,120,0.7)'; ctx.lineWidth = 0.4; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(18 + i * 2.6, -1.6 - i * 0.16); ctx.lineTo(19.4 + i * 2.6, -2.6 - i * 0.16); ctx.stroke(); }
    ctx.fillStyle = '#6f8aa0'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-19, -1 + sw * 0.3, -23, -6 + sw); ctx.quadraticCurveTo(-20, 0 + sw * 0.3, -23, 6 + sw); ctx.quadraticCurveTo(-18, 1, -14, 1); ctx.fill();
    const g = ctx.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#7f9bb0'); g.addColorStop(0.6, '#b4c6d4'); g.addColorStop(1, '#eef3f7');
    ctx.fillStyle = g; E(ctx, 0, 0, 16, 7.2); ctx.fill();
    ctx.fillStyle = 'rgba(70,90,110,0.35)'; for (const d of [[-6, -3], [-1, -4.2], [4, -2.6], [-4, 0], [2, 0.8], [8, -0.6]]) { ctx.beginPath(); ctx.arc(d[0], d[1], 0.9, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#6f8aa0'; ctx.beginPath(); ctx.moveTo(2, 4); ctx.quadraticCurveTo(-1, 9, -5, 9); ctx.quadraticCurveTo(-1, 6, -1, 3); ctx.fill();
    ctx.fillStyle = '#10202c'; ctx.beginPath(); ctx.arc(11, -1.6, 0.8, 0, TAU); ctx.fill();
    ctx.restore();
  };
  F.seal = function (ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#8b98a6'; E(ctx, 0, -3.6, 9, 3.8); ctx.fill();
    ctx.fillStyle = '#cfd8e0'; E(ctx, 1, -1.8, 7.5, 2); ctx.fill();
    ctx.fillStyle = '#8b98a6'; E(ctx, 8.4, -6.4, 3.3, 3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, -3.4); ctx.lineTo(-13, -2); ctx.lineTo(-12, -5.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#10202c'; E(ctx, 11.2, -6.6, 1, 0.8); ctx.fill();
    ctx.strokeStyle = '#10202c'; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.moveTo(8.4, -7.1); ctx.lineTo(9.6, -7); ctx.stroke();
    const z = (t * 0.6) % 1;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.85 - z * 0.85) + ')'; ctx.font = 'bold 5px sans-serif'; ctx.fillText('z', 11 + z * 5, -10 - z * 7);
    ctx.restore();
  };
  F.pillar = function (ctx, x, by, s, t, ph, q) {
    const w = 8 * s, h = (q && q.h ? q.h : 34) * s;
    ctx.save(); ctx.translate(x, by);
    const g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#8d8672'); g.addColorStop(0.45, '#cfc8b0'); g.addColorStop(1, '#8a836f');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(60,52,38,0.55)'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(-w * 1.25, 1); ctx.lineTo(-w * 1.25, -4 * s); ctx.lineTo(-w, -4 * s); ctx.lineTo(-w * 0.92, -h + 5); ctx.lineTo(-w * 0.5, -h + 1.5); ctx.lineTo(-w * 0.1, -h + 4.5); ctx.lineTo(w * 0.5, -h); ctx.lineTo(w * 0.92, -h + 6);
    ctx.lineTo(w, -4 * s); ctx.lineTo(w * 1.25, -4 * s); ctx.lineTo(w * 1.25, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,52,38,0.28)'; ctx.lineWidth = 0.4; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * w * 0.42, -5 * s); ctx.lineTo(i * w * 0.42, -h + 8); ctx.stroke(); }
    ctx.fillStyle = 'rgba(70,130,80,0.5)'; E(ctx, -w * 0.4, -h * 0.35, w * 0.5, h * 0.12); ctx.fill(); E(ctx, w * 0.3, -h * 0.7, w * 0.4, h * 0.07); ctx.fill();
    ctx.restore();
  };
  F.arch = function (ctx, x, by, s, t, ph) {
    F.pillar(ctx, x - 17 * s, by, s, t, ph, { h: 40 });
    F.pillar(ctx, x + 17 * s, by, s, t, ph, { h: 40 });
    ctx.save(); ctx.translate(x, by - 40 * s);
    const g = ctx.createLinearGradient(0, -6, 0, 5); g.addColorStop(0, '#d8d1b8'); g.addColorStop(1, '#8d8672');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(60,52,38,0.55)'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(-28 * s, 3); ctx.lineTo(-26 * s, -5 * s); ctx.lineTo(26 * s, -4 * s); ctx.lineTo(28 * s, 3); ctx.quadraticCurveTo(0, -4 * s, -28 * s, 3); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  F.statue = function (ctx, x, by, s, t, ph) {
    ctx.save(); ctx.translate(x, by); ctx.scale(s, s);
    const g = ctx.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, '#8d8672'); g.addColorStop(0.5, '#cfc8b0'); g.addColorStop(1, '#8a836f');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(60,52,38,0.55)'; ctx.lineWidth = 0.5;
    ctx.fillRect(-9, -6, 18, 6); ctx.strokeRect(-9, -6, 18, 6);
    E(ctx, 0, -17, 5.6, 9); ctx.fill(); ctx.stroke();
    E(ctx, 0, -29, 5.4, 4.8); ctx.fill(); ctx.stroke();
    E(ctx, -4, -33, 1.6, 1.6); ctx.fill(); E(ctx, 4, -33, 1.6, 1.6); ctx.fill();
    ctx.fillStyle = '#524d40'; E(ctx, -1.9, -29.6, 0.7, 0.9); ctx.fill(); E(ctx, 1.9, -29.6, 0.7, 0.9); ctx.fill(); E(ctx, 0, -27.6, 1.2, 0.8); ctx.fill();
    ctx.fillStyle = '#e2b84a'; E(ctx, 0, -18, 3.3, 2.3); ctx.fill();
    const a = 0.4 + 0.4 * Math.sin(t * 2.4 + ph);
    ctx.fillStyle = 'rgba(255,240,170,' + a + ')'; ctx.beginPath(); ctx.arc(2, -19, 1.1, 0, TAU); ctx.fill();
    ctx.restore();
  };
  F.icespire = function (ctx, x, by, s, t, ph, q) {
    ctx.save(); ctx.translate(x, by); ctx.scale(s, s);
    const shard = (dx, h, w, a) => {
      const g = ctx.createLinearGradient(dx - w, 0, dx + w, 0); g.addColorStop(0, 'rgba(150,205,240,0.85)'); g.addColorStop(0.5, 'rgba(235,249,255,0.92)'); g.addColorStop(1, 'rgba(120,180,225,0.85)');
      ctx.fillStyle = g; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(dx - w, 0); ctx.lineTo(dx - w * 0.7 + a, -h * 0.82); ctx.lineTo(dx + a * 1.3, -h); ctx.lineTo(dx + w * 0.7 + a, -h * 0.7); ctx.lineTo(dx + w, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(dx + a * 0.4, -3); ctx.lineTo(dx + a * 1.1, -h + 3); ctx.stroke();
    };
    const h = q && q.h ? q.h : 22;
    shard(-5, h * 0.66, 3.6, -1); shard(5.5, h * 0.55, 3.2, 1.2); shard(0, h, 4.6, 0.6);
    ctx.restore();
  };
  // an iceberg floating at the surface: a white tip above the waves and a pale blue mass below
  F.berg = function (ctx, x, surfY, w, h, ph, t) {
    const bob = Math.sin(t * 0.7 + ph) * 0.8;
    ctx.save(); ctx.translate(x, surfY + bob);
    ctx.fillStyle = 'rgba(150,210,245,0.32)'; ctx.beginPath(); ctx.moveTo(-w * 0.52, 0); ctx.lineTo(-w * 0.36, h * 0.95); ctx.lineTo(w * 0.05, h * 1.5); ctx.lineTo(w * 0.4, h * 0.85); ctx.lineTo(w * 0.52, 0); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(0, -h, 0, 2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c4e6f7');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(120,170,205,0.8)'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(-w * 0.5, 1); ctx.lineTo(-w * 0.32, -h * 0.55); ctx.lineTo(-w * 0.12, -h * 0.4); ctx.lineTo(w * 0.05, -h); ctx.lineTo(w * 0.22, -h * 0.5); ctx.lineTo(w * 0.36, -h * 0.62); ctx.lineTo(w * 0.5, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(140,195,230,0.5)'; ctx.beginPath(); ctx.moveTo(w * 0.05, -h); ctx.lineTo(w * 0.22, -h * 0.5); ctx.lineTo(w * 0.5, 1); ctx.lineTo(w * 0.15, 1); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  // =============================== world data ===============================
  const bi = (id) => B.findIndex((b) => b.id === id);
  const iRuins = bi('ruins'), iIce = bi('glacier');

  // ---- surface life: ice floes with seals, and dolphin pods that leap now and then ----
  const bergs = [];
  {
    const r = rngS(501), g = B[iIce];
    for (let x = g.x0 + 140; x < g.x1 - 100; x += 230 + r() * 260) bergs.push({ x, w: 34 + r() * 40, h: 12 + r() * 16, ph: r() * TAU, seal: r() < 0.4 });
  }
  const pods = [];
  {
    const r = rngS(502);
    for (let i = 0; i < 10; i++) pods.push({ c: 500 + i * 1500 + r() * 400, span: 500 + r() * 300, P: 9 + r() * 6, off: r() * 20, n: 2 + (i % 2), sp: 0.4 + r() * 0.3 });
  }

  // ---- swift currents and bubble geysers ----
  const currents = [];
  {
    const rc = rngS(506);
    const clear = (x0, x1) => { for (let x = x0; x <= x1; x += 40) if (!okX(x, 10)) return false; return true; };
    B.forEach((bm, i) => {
      const dir = i % 2 ? -1 : 1, lo = i ? bm.x0 + 160 : 300, hi = bm.x1 - 160;
      for (let k = 0; k < 2; k++) {
        const len = 320 + (i % 3) * 60;
        for (let tries = 0; tries < 120; tries++) {
          const x0 = lo + rc() * (hi - lo - len);
          if (!clear(x0, x0 + len) || currents.some((c) => c.kind === 'stream' && Math.abs(c.x0 - x0) < 500)) continue;
          const ym = clamp(bm.floor - 70 - k * 30, SURF + 60, 640);
          currents.push({ x0, x1: x0 + len, y0: ym - 22, y1: ym + 22, fx: dir * (k ? -1 : 1) * 36, fy: 0, kind: 'stream', ph: k * 1.7 + i });
          break;
        }
      }
    });
    OG.TRENCHES.forEach((tr, i) => {
      const x = tr.c + (i % 2 ? -1 : 1) * tr.wb * 0.62, bot = fy(x);
      currents.push({ x0: x - 11, x1: x + 11, y0: SURF + 55, y1: bot - 2, fx: 0, fy: -62, kind: 'geyser', ph: i });
    });
  }
  X.currents = currents;

  // ---- ring rallies: five hoops to swim through in order before the timer runs out ----
  const rallies = [];
  {
    const r = rngS(503);
    B.forEach((bm, i) => {
      for (let tries = 0; tries < 300; tries++) {
        const sx = bm.x0 + 240 + r() * (bm.x1 - bm.x0 - 700);
        let ok = true; for (let k = 0; k <= 5; k++) if (!okX(sx + k * 64, 25)) ok = false;
        if (!ok) continue;
        const base = clamp(bm.floor - 85, SURF + 55, 600), rings = [];
        for (let k = 0; k < 5; k++) {
          const x = sx + k * 64, yy = clamp(base + Math.sin(k * 1.25 + i) * 42, SURF + 40, fy(x) - 36);
          rings.push({ x, y: yy });
        }
        rallies.push({ id: rallies.length, biome: i, rings, idx: 0, t: 0, done: false, reward: [6, 9, 12, 16, 20, 26, 32][i] || 20 });
        break;
      }
    });
  }
  X.rallies = rallies;
  let activeRally = null;

  // ---- sparkle sand: dig here for a surprise ----
  const digs = [];
  {
    const r = rngS(504);
    B.forEach((bm, i) => {
      for (let k = 0, tries = 0; k < 5 && tries < 200; tries++) {
        const x = bm.x0 + 120 + r() * (bm.x1 - bm.x0 - 240);
        if (!okX(x, 25) || !flat(x) || digs.some((d) => Math.abs(d.x - x) < 120)) continue;
        digs.push({ id: digs.length, x, biome: i, done: false, ph: r() * TAU }); k++;
      }
    });
  }
  X.digs = digs;

  // ---- friendly otter pals ----
  const COLS = ['#ff6b8b', '#5fb7ff', '#ffd34a', '#7be08a', '#c59bff', '#ff9a4a', '#4fd6d0'];
  const NAMES = ['Pip', 'Marlo', 'Juniper', 'Bubbles', 'Coco', 'Fern', 'Finn', 'Pebble', 'Tilly', 'Rio', 'Maple', 'Sunny', 'Nori', 'Kit'];
  const pals = [];
  {
    const r = rngS(505);
    B.forEach((bm, i) => {
      for (let k = 0; k < 2; k++) {
        let x = bm.x0 + (bm.x1 - bm.x0) * (0.28 + k * 0.42) + (r() - 0.5) * 120;
        for (let tries = 0; tries < 40 && !okX(x, 60); tries++) x += 37;
        const mode = k === 0 && i !== 0 ? 'float' : 'swim';
        const y = mode === 'float' ? SURF + 1 : clamp(Math.min(bm.floor - 55, fy(x) - 42), SURF + 42, 620);
        pals.push({ id: pals.length, name: NAMES[pals.length % NAMES.length], x, hx: x, y, hy: y, mode, biome: i, col: COLS[pals.length % COLS.length], face: k ? -1 : 1, ph: r() * TAU, friend: false, cd: 0, hop: 0, gift: [4, 5, 7, 9, 12, 16, 20][i] });
      }
    });
  }
  X.pals = pals;
  let friends = 0;
  const MILES = [[4, 10], [8, 20], [14, 50]];

  // =============================== persistence ===============================
  const RESET_DIG = 30 * 60 * 1000, RESET_RALLY = 30 * 60 * 1000;   // real-time clock: sparkle sand and rallies come back
  X.dump = () => ({ pals: pals.filter((p) => p.friend).map((p) => p.id), rally: rallies.filter((q) => q.done).map((q) => [q.id, q.at || Date.now()]), digs: digs.filter((d) => d.done).map((d) => [d.id, d.at || Date.now()]) });
  X.load = (d) => {
    if (!d) return;
    (d.pals || []).forEach((id) => { if (pals[id]) pals[id].friend = true; });
    (d.rally || []).forEach((e) => { const id = Array.isArray(e) ? e[0] : e; if (rallies[id]) { rallies[id].done = true; rallies[id].at = Array.isArray(e) ? e[1] : Date.now(); } });
    (d.digs || []).forEach((e) => { const id = Array.isArray(e) ? e[0] : e; if (digs[id]) { digs[id].done = true; digs[id].at = Array.isArray(e) ? e[1] : Date.now(); } });
    friends = pals.filter((p) => p.friend).length;
  };
  X.friends = () => friends;
  X.total = () => pals.length;

  // =============================== logic ===============================
  X.push = function (o) {
    let fx = 0, fyv = 0;
    for (const c of currents) if (o.x > c.x0 && o.x < c.x1 && o.y > c.y0 && o.y < c.y1) { fx += c.fx; fyv += c.fy; }
    return [fx, fyv];
  };
  // the closest thing the action button can talk to or dig
  X.nearest = function (o) {
    let best = null, bd = 1e9;
    for (const p of pals) {
      const d = Math.hypot(p.x - o.x, p.y - o.y);
      if (d < 24 && d < bd) { bd = d; best = { kind: 'pal', ref: p, x: p.x, y: p.y - 14 }; }
    }
    for (const dg of digs) {
      if (dg.done) continue;
      const dx = Math.abs(dg.x - o.x), dd = fy(dg.x) - o.y;
      if (dx < 15 && dd < 24 && dd > -4 && dx < bd) { bd = dx; best = { kind: 'dig', ref: dg, x: dg.x, y: fy(dg.x) - 14 }; }
    }
    return best;
  };
  X.act = function (n, api, G, o) {
    if (n.kind === 'pal') {
      const p = n.ref; p.hop = 0.001; p.face = o.x > p.x ? 1 : -1;
      api.sfx('chirp');
      for (let i = 0; i < 4; i++) api.spark(p.x + (Math.random() - 0.5) * 10, p.y - 6, 1, '#ff8fb0', 14);
      api.floater('\u2665', p.x, p.y - 16, '#ff8fb0', 9);
      if (!p.friend) {
        p.friend = true; friends++; p.cd = 70;
        api.shells(p.gift); api.floater('+' + p.gift, p.x, p.y - 27, '#ffe28a', 8);
        api.toast(p.name + ' is your friend!');
        for (const m of MILES) if (friends === m[0]) { api.shells(m[1]); api.banner(friends === pals.length ? 'Best otter friends!' : 'Otter Pals: ' + friends, '+' + m[1] + ' shells'); api.sfx('chime'); }
        api.save();
      } else if (p.cd <= 0) {
        const g = 1 + Math.round(p.biome * 0.6); p.cd = 70;
        api.shells(g); api.floater('+' + g, p.x, p.y - 27, '#ffe28a', 7); api.save();
      }
    } else {
      const d = n.ref; d.done = true; d.at = Date.now();
      const b = d.biome, roll = Math.random();
      let v = Math.round((2 + Math.random() * 3) * (1 + b * 0.55)), label = '+' + v;
      if (roll > 0.92) { v = Math.round(16 * (1 + b * 0.35)); label = 'Pearl! +' + v; api.sfx('chest'); }
      api.shells(v); api.floater(label, d.x, fy(d.x) - 20, '#ffe28a', 8);
      api.spark(d.x, fy(d.x) - 4, 16, '#fff1b0', 26); api.spark(d.x, fy(d.x) - 2, 8, '#e8d49a', 16);
      api.sfx('thunk'); api.save();
    }
  };
  X.update = function (dt, o, G, api, playing) {
    const t = G.t;
    for (const p of pals) {
      if (p.hop > 0) { p.hop += dt * 2.2; if (p.hop >= 1) p.hop = 0; }
      if (p.cd > 0) p.cd -= dt;
      if (p.mode === 'float') { p.x = p.hx + Math.sin(t * 0.13 + p.ph) * 30; p.y = SURF + 1.2 + Math.sin(t * 0.9 + p.ph) * 0.7; p.face = Math.cos(t * 0.13 + p.ph) > 0 ? 1 : -1; }
      else {
        const nx = p.hx + Math.sin(t * 0.22 + p.ph) * 55, ny = p.hy + Math.sin(t * 0.37 + p.ph * 2) * 16;
        const dx = nx - p.x;
        if (Math.abs(dx) > 0.02) p.face = dx > 0 ? 1 : -1;
        p.x = nx; p.y = Math.min(ny, fy(nx) - 22);
      }
      p.moving = p.mode === 'swim';
    }
    const nowMs = Date.now();
    for (const d of digs) if (d.done && d.at && nowMs - d.at > RESET_DIG) { d.done = false; d.at = 0; }
    for (const q of rallies) if (q.done && q.at && nowMs - q.at > RESET_RALLY) { q.done = false; q.at = 0; q.idx = 0; }
    // ring rallies
    if (!playing) return;
    if (activeRally) {
      const q = activeRally; q.t -= dt;
      const ring = q.rings[q.idx];
      if (q.t <= 0) { api.toast('Out of time - try again!'); q.idx = 0; activeRally = null; }
      else if (Math.abs(o.x - ring.x) < 7 && Math.abs(o.y - ring.y) < 14) {
        q.idx++; q.t += 3.2; api.sfx('chime'); api.spark(ring.x, ring.y, 10, '#ffe070', 24);
        if (q.idx >= q.rings.length) {
          q.done = true; q.at = Date.now(); activeRally = null; q.idx = 0;
          api.shells(q.reward); api.banner('Ring Rally!', '+' + q.reward + ' shells'); api.sfx('chest');
          api.floater('+' + q.reward, ring.x, ring.y - 14, '#ffe28a', 9); api.spark(ring.x, ring.y, 30, '#fff0a0', 36); api.save();
        }
      }
    } else {
      for (const q of rallies) {
        if (q.done) continue;
        const r0 = q.rings[0];
        if (Math.abs(o.x - r0.x) < 7 && Math.abs(o.y - r0.y) < 14) {
          activeRally = q; q.idx = 1; q.t = 6.5 + 3.2 * (q.rings.length - 1); q.tmax = q.t;
          api.sfx('chime'); api.spark(r0.x, r0.y, 10, '#ffe070', 24); api.toast('Swim through the glowing rings!');
        }
      }
    }
  };

  // =============================== drawing ===============================
  // behind the otter: icebergs, seals and leaping dolphins (on the surface)
  X.drawBack = function (ctx, cam, t) {
    const VW = OG.C.VW;
    for (const b of bergs) {
      const sx = b.x - cam.x; if (sx < -80 || sx > VW + 80) continue;
      F.berg(ctx, sx, SURF - cam.y, b.w, b.h, b.ph, t);
      if (b.seal) F.seal(ctx, sx - b.w * 0.05, SURF - cam.y - b.h * 0.92 + Math.sin(t * 0.7 + b.ph) * 0.8, 0.9, t);
    }
    for (const p of pods) {
      const u = ((t + p.off) % p.P) / 1.7;
      if (u > 1) continue;
      const cx = p.c + Math.sin((t + p.off) / 40 * p.sp * 6) * p.span * 0.5;
      for (let k = 0; k < p.n; k++) {
        const v = u - k * 0.13; if (v < 0 || v > 1) continue;
        const wx = cx + k * 26 + (v - 0.5) * 46, wy = SURF - Math.sin(v * Math.PI) * 24 + 2;
        const sx = wx - cam.x; if (sx < -30 || sx > VW + 30) continue;
        F.dolphin(ctx, sx, wy - cam.y, Math.atan(-24 * Math.PI * Math.cos(v * Math.PI) / 46), 0.85);
      }
    }
  };
  // in the play layer: currents, rings, sparkle sand, pals
  X.draw = function (ctx, cam, t, G) {
    const VW = OG.C.VW, VH = OG.C.VH;
    for (const c of currents) {
      if (c.x1 < cam.x - 10 || c.x0 > cam.x + VW + 10) continue;
      if (c.kind === 'stream') {
        const len = c.x1 - c.x0, dir = Math.sign(c.fx);
        ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 0.7; ctx.lineCap = 'round';
        for (let k = 0; k < len / 26; k++) {
          const u = (((t * 34 * dir + k * 26 + c.ph * 40) % len) + len) % len, y = c.y0 + ((k * 37 + c.ph * 11) % 44);
          const sx = c.x0 + u - cam.x, sy = y - cam.y; if (sx < -14 || sx > VW + 14) continue;
          const fade = Math.min(u, len - u) / 40, a = clamp(fade, 0, 1);
          ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + dir * 11, sy); ctx.lineTo(sx + dir * 8.4, sy - 1.5); ctx.moveTo(sx + dir * 11, sy); ctx.lineTo(sx + dir * 8.4, sy + 1.5); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else {
        const len = c.y1 - c.y0;
        ctx.fillStyle = 'rgba(210,245,255,0.5)';
        for (let k = 0; k < len / 14; k++) {
          const u = (((t * 40 + k * 14 + c.ph * 30) % len) + len) % len, y = c.y1 - u;
          const sx = (c.x0 + c.x1) / 2 + Math.sin(k * 2.1 + t * 2) * 6 - cam.x, sy = y - cam.y;
          if (sx < -6 || sx > VW + 6 || sy < -6 || sy > VH + 6) continue;
          ctx.globalAlpha = clamp(Math.min(u, len - u) / 30, 0, 0.8); ctx.beginPath(); ctx.arc(sx, sy, 0.9 + (k % 3) * 0.45, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    for (const d of digs) {
      if (d.done) continue;
      const sx = d.x - cam.x; if (sx < -14 || sx > VW + 14) continue;
      const by = fy(d.x) - cam.y;
      ctx.fillStyle = 'rgba(255,240,190,0.55)'; E(ctx, sx, by + 0.4, 6.4, 2); ctx.fill();
      ctx.fillStyle = 'rgba(220,196,130,0.9)'; E(ctx, sx, by, 4.6, 1.4); ctx.fill();
      for (let k = 0; k < 3; k++) {
        const a = 0.5 + 0.5 * Math.sin(t * 3 + d.ph + k * 2.1), px = sx + (k - 1) * 3.2, py = by - 2.5 - ((t * 5 + k * 3 + d.ph * 4) % 7);
        ctx.fillStyle = 'rgba(255,248,200,' + a * 0.9 + ')'; ctx.fillRect(px - 0.5, py - 0.5, 1, 1); ctx.fillRect(px - 1.2, py - 0.15, 2.4, 0.3); ctx.fillRect(px - 0.15, py - 1.2, 0.3, 2.4);
      }
    }
    for (const q of rallies) {
      if (q.done) continue;
      const on = activeRally === q;
      for (let k = on ? q.idx : 0; k < q.rings.length; k++) {
        const r = q.rings[k], sx = r.x - cam.x; if (sx < -12 || sx > VW + 12) continue;
        const next = on ? k === q.idx : k === 0, pulse = 0.55 + 0.45 * Math.sin(t * 5 + k);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = next ? 'rgba(255,224,110,' + (0.7 + 0.3 * pulse) + ')' : 'rgba(170,225,255,0.35)';
        ctx.lineWidth = next ? 1.8 : 1.1; E(ctx, sx, r.y - cam.y, 3.4, 13); ctx.stroke();
        if (next) { ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(255,214,90,' + 0.22 * pulse + ')'; E(ctx, sx, r.y - cam.y, 3.4, 13); ctx.stroke(); }
        ctx.restore();
      }
    }
    for (const p of pals) {
      const sx = p.x - cam.x; if (sx < -34 || sx > VW + 34) continue;
      const hop = p.hop > 0 ? Math.sin(p.hop * Math.PI) * 6 : 0, sy = p.y - cam.y - hop;
      const fl = p.mode === 'float' ? 1 : 0;
      OG.drawOtter(ctx, { x: sx, y: sy, face: p.face, tilt: fl ? 0.05 : Math.sin(t * 0.5 + p.ph) * 0.12, phase: t * 0.8 + p.ph, flip: fl, moving: p.moving, shiver: false, t });
      // scarf
      ctx.save(); ctx.translate(sx, sy); ctx.scale(p.face * 0.8, 0.8 * (fl ? -1 : 1)); ctx.rotate(fl ? -0.05 : Math.sin(t * 0.5 + p.ph) * 0.12);
      ctx.fillStyle = p.col; ctx.strokeStyle = 'rgba(40,20,10,0.55)'; ctx.lineWidth = 0.4;
      E(ctx, 9.2, 1.4, 2.2, 5.2, -0.15); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8.6, 4.6); ctx.lineTo(4.2, 7.4 + Math.sin(t * 4 + p.ph) * 0.9); ctx.lineTo(6.6, 3.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (fl) { ctx.fillStyle = '#ffe28a'; E(ctx, sx + p.face * 1, sy - 2.4, 3, 1.9); ctx.fill(); }
      // mood mark
      const near = Math.hypot(p.x - G.ox, 0) < 130;
      if (p.friend) { const s = 1 + Math.sin(t * 3 + p.ph) * 0.08; ctx.fillStyle = '#ff7fa4'; heart(ctx, sx, sy - 13, 2.1 * s); }
      else if (near) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('\u266A', sx + Math.sin(t * 2 + p.ph) * 2, sy - 12 - ((t * 4 + p.ph * 3) % 3)); }
    }
  };
  function heart(ctx, x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 2, y - s * 0.3, x - s * 0.9, y - s * 1.6, x, y - s * 0.5);
    ctx.bezierCurveTo(x + s * 0.9, y - s * 1.6, x + s * 2, y - s * 0.3, x, y + s * 0.9); ctx.fill();
  }
  // the little bubble above whatever you can talk to or dig
  X.prompt = function (ctx, cam, t, G, n) {
    const sx = n.x - cam.x, sy = n.y - cam.y + Math.sin(t * 3) * 1 - 4;
    const h = OG.hud._h;
    h.rr(ctx, sx - 12, sy - 6.5, 24, 13, 4); ctx.fillStyle = 'rgba(6,28,56,0.62)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5; ctx.stroke();
    OG.drawGlyph(ctx, sx - 5.5, sy, G.device, 'action', 1);
    if (n.kind === 'pal') { ctx.fillStyle = n.ref.friend && n.ref.cd > 0 ? '#ff9fb8' : '#ff6f96'; heart(ctx, sx + 6.5, sy + 0.2, 2.4); }
    else { ctx.fillStyle = '#ffe9a0'; ctx.fillRect(sx + 5.2, sy - 2.6, 0.9, 5.2); ctx.fillRect(sx + 3.1, sy - 0.4, 5.2, 0.9); ctx.fillRect(sx + 4, sy - 1.4, 3.4, 0.6); ctx.fillRect(sx + 4, sy + 0.6, 3.4, 0.6); }
  };
  // heads-up bits: friends counter and the ring rally timer
  X.hud = function (ctx, G, t) {
    const h = OG.hud._h, VW = OG.C.VW;
    const py = 40, str = friends + '/' + pals.length + ' pals';
    h.text(ctx, str, VW - 12, py + 2.4, 6.6, '#ffd0de', 'right');
    ctx.fillStyle = '#ff7fa4'; heart(ctx, VW - 12 - ctx.measureText(str).width - 4.5, py + 0.4, 2.3);
    if (activeRally) {
      const q = activeRally, w = 84, x = VW / 2 - w / 2, y = 11;
      h.panel(ctx, x - 4, y - 3, w + 8, 15);
      for (let k = 0; k < q.rings.length; k++) { ctx.beginPath(); ctx.arc(x + 6 + k * 8, y + 2.6, 2.4, 0, TAU); ctx.fillStyle = k < q.idx ? '#ffd24a' : 'rgba(255,255,255,0.25)'; ctx.fill(); }
      const f = clamp(q.t / (q.tmax || 20), 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(x, y + 7, w, 2.6);
      ctx.fillStyle = f > 0.3 ? '#8dff8a' : '#ff8a6a'; ctx.fillRect(x, y + 7, w * f, 2.6);
      h.text(ctx, Math.ceil(q.t) + '', x + w - 1, y + 4.4, 7, '#fff', 'right');
    }
  };
  X.activeRally = () => activeRally;
})();
