// Vector sprites: the otter, food items (clam, urchin, crab), a stone, and button glyphs.
// All are drawn at a given position in world units. The otter faces right in local space.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  function E(ctx, cx, cy, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot || 0, 0, TAU); }

  // ---------- food ----------
  OG.drawClam = function (ctx, x, y, s, t, gold) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; E(ctx, 0, 0.7, 5, 1.1); ctx.fill();
    const g = ctx.createLinearGradient(0, -6, 0, 0);
    const oy = gold === 'oyster';
    if (oy) { g.addColorStop(0, '#dcd7ea'); g.addColorStop(1, '#8b82a8'); }
    else if (gold) { g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#f2b82e'); } else { g.addColorStop(0, '#f8dde3'); g.addColorStop(1, '#d98aa1'); }
    ctx.fillStyle = g; ctx.strokeStyle = oy ? '#4d4664' : gold ? '#a56a10' : '#8e4a63'; ctx.lineWidth = 0.45; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-1.2, 0.2); ctx.arc(0, 0, 5.4, Math.PI * 1.06, Math.PI * 1.94); ctx.lineTo(1.2, 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = oy ? 'rgba(77,70,100,0.6)' : gold ? 'rgba(165,106,16,0.6)' : 'rgba(142,74,99,0.6)'; ctx.lineWidth = 0.35;
    for (let k = 0; k < 5; k++) { const a = Math.PI * (1.2 + 0.15 * k); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 5.2, Math.sin(a) * 5.2); ctx.stroke(); }
    if (oy) { // a pearl peeking out
      ctx.fillStyle = '#fbfbff'; ctx.beginPath(); ctx.arc(0, -2.6, 1.5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(160,190,255,0.7)'; ctx.beginPath(); ctx.arc(0.4, -2.2, 0.8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-0.5, -3.1, 0.4, 0, TAU); ctx.fill();
    }
    if (t !== undefined && (!gold || oy)) { // twinkle so it reads as collectible
      const tw = Math.max(0, Math.sin(t * 2.4));
      ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * tw) + ')';
      ctx.beginPath(); const sx = 3.6, sy = -7.4, r = 1.6 * tw + 0.2;
      ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.3, sy - r * 0.3); ctx.lineTo(sx + r, sy); ctx.lineTo(sx + r * 0.3, sy + r * 0.3);
      ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.3, sy + r * 0.3); ctx.lineTo(sx - r, sy); ctx.lineTo(sx - r * 0.3, sy - r * 0.3); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };

  OG.drawUrchin = function (ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; E(ctx, 0, 0.7, 4.6, 1); ctx.fill();
    ctx.strokeStyle = '#2c1646'; ctx.lineWidth = 0.5; ctx.lineCap = 'round';
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU, len = 4.7 + (i % 2) * 1 + Math.sin((t || 0) * 2 + i) * 0.15;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 2.4, -3 + Math.sin(a) * 2.4); ctx.lineTo(Math.cos(a) * len, -3 + Math.sin(a) * len); ctx.stroke();
    }
    const g = ctx.createRadialGradient(-0.9, -3.9, 0.3, 0, -3, 3.4);
    g.addColorStop(0, '#a274d6'); g.addColorStop(1, '#4b2a78');
    ctx.fillStyle = g; E(ctx, 0, -3, 3.1, 3.1); ctx.fill();
    ctx.restore();
  };

  OG.drawCrab = function (ctx, x, y, s, t, dir, scuttle) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; E(ctx, 0, 0.6, 5.6, 1); ctx.fill();
    ctx.strokeStyle = '#a23a20'; ctx.lineWidth = 0.55; ctx.lineCap = 'round';
    for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) {
      const w = Math.sin(t * 13 + j * 1.7 + sd) * scuttle;
      ctx.beginPath(); ctx.moveTo(sd * 2.2, -1.6 + j * 0.5); ctx.lineTo(sd * (4.6 + j * 0.3), -0.3 + w * 0.4); ctx.lineTo(sd * (5.4 + j * 0.5), 0.5); ctx.stroke();
    }
    ctx.lineWidth = 0.8;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 3.4, -3); ctx.lineTo(sd * 5.6, -5.1 + Math.sin(t * 3 + sd) * 0.3); ctx.stroke(); }
    const g = ctx.createLinearGradient(0, -5, 0, 0);
    g.addColorStop(0, '#ff9a6c'); g.addColorStop(1, '#d9452b');
    ctx.fillStyle = g; ctx.strokeStyle = '#8f2a18'; ctx.lineWidth = 0.4;
    E(ctx, 0, -2.3, 4.3, 2.7); ctx.fill(); ctx.stroke();
    for (const sd of [-1, 1]) {
      ctx.fillStyle = '#ef6a42'; E(ctx, sd * 6, -5.6, 1.9, 1.6, sd * 0.4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8f2a18'; ctx.beginPath(); ctx.moveTo(sd * 6.4, -5.7); ctx.lineTo(sd * 7.6, -6.6); ctx.lineTo(sd * 7.4, -5.2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9472a'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(sd * 1.2, -4.6); ctx.lineTo(sd * 1.5, -6); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sd * 1.5, -6.2, 0.75, 0, TAU); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(sd * 1.5 + (dir || 0) * 0.15, -6.2, 0.38, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  OG.drawStone = function (ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const g = ctx.createLinearGradient(-5, -3, 5, 3);
    g.addColorStop(0, '#a7b3bf'); g.addColorStop(1, '#5e6b78');
    ctx.fillStyle = g; ctx.strokeStyle = '#3a4550'; ctx.lineWidth = 0.4;
    ctx.beginPath(); ctx.moveTo(-5, 1); ctx.quadraticCurveTo(-5.4, -2.6, -1.5, -3.2); ctx.quadraticCurveTo(3.5, -3.6, 5.2, -0.4); ctx.quadraticCurveTo(5.6, 2.4, 1.5, 3); ctx.quadraticCurveTo(-3.5, 3.4, -5, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; E(ctx, -1.6, -1.5, 2.2, 0.8, -0.3); ctx.fill();
    ctx.restore();
  };

  OG.drawItem = function (ctx, type, x, y, s, t) {
    if (type === 'clam') OG.drawClam(ctx, x, y, s, t);
    else if (type === 'oyster') OG.drawClam(ctx, x, y, s, t, 'oyster');
    else if (type === 'urchin') OG.drawUrchin(ctx, x, y, s, t);
    else if (type === 'lobster') OG.fauna.lobster(ctx, x, y, s * 0.8, t, 0, 0.4);
    else OG.drawCrab(ctx, x, y, s, t, 0, 0.4);
  };

  // ---------- the otter ----------
  // p: { x, y, face(+1/-1), tilt(rad, + = nose down), phase, flip(0..1, 1 = on back), moving, shiver, t }
  OG.drawOtter = function (ctx, p) {
    const wag = Math.sin(p.phase * 3.2) * (p.moving ? 3.6 : 1.6);
    const pad = Math.sin(p.phase * 3.2 + 1.2);
    const OUT = '#3a2114';
    ctx.save();
    ctx.translate(p.x + (p.shiver ? Math.sin(p.t * 60) * 0.3 : 0), p.y);
    ctx.scale(p.face * 0.8, 0.8);
    ctx.rotate(p.tilt);
    ctx.scale(1, Math.cos(Math.PI * p.flip) || 0.001);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // tail: tapered ribbon that swings
    const tg = ctx.createLinearGradient(-9, 0, -27, 0);
    tg.addColorStop(0, '#7a4e2e'); tg.addColorStop(1, '#5a3921');
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) { const u = i / 10, x = -8 - u * 19, y = wag * u * u, w = 3.2 * (1 - u) + 0.8; i ? ctx.lineTo(x, y - w) : ctx.moveTo(x, y - w); }
    for (let i = 10; i >= 0; i--) { const u = i / 10, x = -8 - u * 19, y = wag * u * u, w = 3.2 * (1 - u) + 0.8; ctx.lineTo(x, y + w); }
    ctx.closePath(); ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.55; ctx.stroke();

    // hind paddle
    ctx.fillStyle = '#5a3921'; E(ctx, -8.5, 5.4, 4.3, 1.9, 0.25 + pad * 0.5); ctx.fill(); ctx.stroke();

    // body
    const bg = ctx.createLinearGradient(0, -7, 0, 7);
    bg.addColorStop(0, '#a36c41'); bg.addColorStop(0.5, '#8a5a36'); bg.addColorStop(1, '#68432a');
    ctx.fillStyle = bg; E(ctx, 0, 0, 12.6, 6.7); ctx.fill();
    ctx.save(); E(ctx, 0, 0, 12.6, 6.7); ctx.clip();
    ctx.fillStyle = 'rgba(214,168,108,0.85)'; E(ctx, 2, 4, 10.5, 3.6); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,170,0.18)'; E(ctx, -2, -4.2, 9, 1.4); ctx.fill();
    ctx.restore();
    E(ctx, 0, 0, 12.6, 6.7); ctx.strokeStyle = OUT; ctx.lineWidth = 0.6; ctx.stroke();

    // head
    const hg = ctx.createLinearGradient(0, -7, 0, 5);
    hg.addColorStop(0, '#a66f42'); hg.addColorStop(1, '#7c5030');
    ctx.fillStyle = hg; E(ctx, 13.6, -1.2, 7.3, 5.9); ctx.fill();
    ctx.save(); E(ctx, 13.6, -1.2, 7.3, 5.9); ctx.clip();
    ctx.fillStyle = 'rgba(233,208,160,0.95)'; E(ctx, 15.4, -4.6, 5.6, 3.3); ctx.fill();
    ctx.fillStyle = '#f4e6c8'; E(ctx, 18.4, 1.5, 4.4, 3.3); ctx.fill();
    ctx.restore();
    E(ctx, 13.6, -1.2, 7.3, 5.9); ctx.strokeStyle = OUT; ctx.lineWidth = 0.6; ctx.stroke();

    // ear
    ctx.fillStyle = '#86562f'; E(ctx, 10.6, -6, 1.8, 1.7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d7a486'; E(ctx, 10.8, -5.9, 0.9, 0.8); ctx.fill();

    // face
    ctx.fillStyle = 'rgba(240,140,130,0.32)'; E(ctx, 15.6, 0.7, 1.7, 1.05); ctx.fill();
    ctx.fillStyle = '#1b100c'; E(ctx, 16.2, -2.6, 1.55, 1.9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(16.7, -3.3, 0.58, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(15.7, -1.8, 0.27, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b100c'; E(ctx, 21.5, -0.2, 1.55, 1.2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; E(ctx, 21.1, -0.6, 0.5, 0.3); ctx.fill();
    ctx.strokeStyle = '#4a2a1a'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(20.6, 1.3); ctx.quadraticCurveTo(19.6, 2.8, 18, 2.2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.22;
    for (const w of [[25.6, -1.2], [26, 1.3], [24.8, 3.4]]) { ctx.beginPath(); ctx.moveTo(19.8, 1.2); ctx.lineTo(w[0], w[1]); ctx.stroke(); }

    // front paw
    ctx.fillStyle = '#74492b'; E(ctx, 9.5, 5.5, 2.9, 1.8, 0.15); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.5; ctx.stroke();
    ctx.restore();
  };

  // ---------- button glyphs: they change with the input device in use ----------
  const MAP = {
    move: { pad: ['LS'], kb: ['k:W', 'k:A', 'k:S', 'k:D'], touch: ['tstick'] },
    movec: { pad: ['LS'], kb: ['k:WASD'], touch: ['tstick'] },
    boost: { pad: ['RT'], kb: ['k:Space'], touch: ['tboost'] },
    action: { pad: ['A'], kb: ['k:E'], touch: ['tact'] },
    throw: { pad: ['X'], kb: ['k:Q'], touch: [] },
    dash: { pad: ['LB'], kb: ['k:Z'], touch: [] },
    shield: { pad: ['RB'], kb: ['k:X'], touch: [] },
    sonar: { pad: ['LT'], kb: ['k:C'], touch: [] },
    back: { pad: ['B'], kb: ['k:Esc'], touch: [] },
    pause: { pad: ['Start'], kb: ['k:Esc'], touch: [] },
    help: { pad: ['Y'], kb: ['k:H'], touch: [] },
    fs: { pad: ['Back'], kb: ['k:F'], touch: [] },
    look: { pad: ['RS'], kb: [], touch: [] },
    mouseswim: { pad: [], kb: ['LMB'], touch: [] },
    mouseact: { pad: [], kb: ['RMB'], touch: [] },
  };
  function nameW(n) {
    if (n.startsWith('k:')) { const l = n.slice(2); return l === 'Space' ? 16 : l === 'WASD' ? 19 : l === 'Esc' ? 10.5 : 7.6; }
    if (n === 'RT' || n === 'LT' || n === 'LB' || n === 'RB') return 11.5;
    if (n === 'Start' || n === 'Back') return 14;
    if (n === 'LMB' || n === 'RMB') return 7;
    return 9.4;
  }
  function pill(ctx, w, h, fill, stroke) {
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(h / 2, 2)); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 0.5; ctx.stroke();
  }
  function label(ctx, str, size, col) {
    ctx.fillStyle = col; ctx.font = 'bold ' + size + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, 0, 0.3);
  }
  function drawName(ctx, n) {
    if (n === 'A' || n === 'B' || n === 'X' || n === 'Y') {
      ctx.fillStyle = { A: '#58b947', B: '#e1453d', X: '#3f7fe0', Y: '#e8b422' }[n]; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.arc(0, 0, 4.3, 0, TAU); ctx.fill(); ctx.stroke(); label(ctx, n, 5.4, '#fff');
    } else if (n === 'LS' || n === 'RS') {
      ctx.fillStyle = '#2b2f3a'; ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a5163'; ctx.beginPath(); ctx.arc(0, 0, 2.7, 0, TAU); ctx.fill(); label(ctx, n[0], 3.4, '#e8edf7');
    } else if (n === 'RT' || n === 'LT' || n === 'LB' || n === 'RB' || n === 'Start' || n === 'Back') {
      pill(ctx, nameW(n) - 0.6, 6.4, '#2b2f3a', '#9aa3b5'); label(ctx, n, n.length > 2 ? 3.6 : 3.9, '#e8edf7');
    } else if (n.startsWith('k:')) {
      const l = n.slice(2); pill(ctx, nameW(n) - 0.6, 7.4, '#f2f2f2', '#8a8f98'); label(ctx, l, l.length > 1 ? 3.9 : 4.8, '#2a2f38');
    } else if (n === 'LMB' || n === 'RMB') {
      ctx.beginPath(); ctx.roundRect(-3, -4.2, 6, 8.4, 2.8); ctx.fillStyle = '#f2f2f2'; ctx.fill(); ctx.strokeStyle = '#8a8f98'; ctx.lineWidth = 0.5; ctx.stroke();
      ctx.fillStyle = '#4aa3ff'; ctx.beginPath(); ctx.rect(n === 'LMB' ? -2.8 : 0.2, -4, 2.6, 3.8); ctx.fill();
      ctx.strokeStyle = '#8a8f98'; ctx.beginPath(); ctx.moveTo(0, -4.2); ctx.lineTo(0, -0.2); ctx.moveTo(-3, -0.2); ctx.lineTo(3, -0.2); ctx.stroke();
    } else if (n === 'tstick') {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, TAU); ctx.fill();
    } else if (n === 'tboost' || n === 'tact') {
      ctx.fillStyle = n === 'tboost' ? '#e8b422' : '#58b947'; ctx.beginPath(); ctx.arc(0, 0, 4.3, 0, TAU); ctx.fill();
      label(ctx, n === 'tboost' ? '\u26A1' : '\uD83D\uDC1A', 5, '#fff');
    }
  }
  const namesFor = (device, action) => (MAP[action] && (MAP[action][device] || MAP[action].kb)) || [];
  OG.glyphW = function (device, action, s) {
    const names = namesFor(device, action);
    return names.length ? (names.reduce((a, n) => a + nameW(n) + 1.2, -1.2)) * (s || 1) : 0;
  };
  // Draws the buttons for an action on the current device, centered at x. Returns the width.
  OG.drawGlyph = function (ctx, x, y, device, action, s) {
    s = s || 1;
    const names = namesFor(device, action);
    if (!names.length) return 0;
    const total = names.reduce((a, n) => a + nameW(n) + 1.2, -1.2);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    let cx = -total / 2;
    for (const n of names) {
      const w = nameW(n);
      ctx.save(); ctx.translate(cx + w / 2, 0); drawName(ctx, n); ctx.restore();
      cx += w + 1.2;
    }
    ctx.restore();
    return total * s;
  };

  // a baby otter: the normal otter drawn small
  OG.drawPup = function (ctx, x, y, face, t, ph, moving, alpha) {
    ctx.save(); if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.translate(x, y); ctx.scale(0.55, 0.55);
    OG.drawOtter(ctx, { x: 0, y: 0, face, tilt: 0, phase: ph, flip: 0, moving, shiver: false, t });
    ctx.restore();
  };
  // a big, slightly goofy shark: not scary, just someone to hide from
  OG.drawShark = function (ctx, x, y, face, t, chase) {
    const sw = Math.sin(t * (chase ? 7 : 4)) * 3;
    ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#4a5f70'; ctx.lineWidth = 0.55;
    ctx.fillStyle = '#6f8597';
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(-22, -2 + sw * 0.3, -26 + sw * 0.4, -10 + sw);
    ctx.quadraticCurveTo(-23, 0 + sw * 0.3, -27 + sw * 0.4, 10 + sw); ctx.quadraticCurveTo(-21, 2, -15, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    const g = ctx.createLinearGradient(0, -9, 0, 8);
    g.addColorStop(0, '#74899b'); g.addColorStop(0.55, '#9fb3c2'); g.addColorStop(1, '#eef3f6');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(21, 1); ctx.quadraticCurveTo(15, -9, 0, -9); ctx.quadraticCurveTo(-11, -8, -16, -1);
    ctx.quadraticCurveTo(-11, 7, 0, 8); ctx.quadraticCurveTo(14, 8, 21, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6f8597';
    ctx.beginPath(); ctx.moveTo(-2, -8.5); ctx.lineTo(-7, -18); ctx.lineTo(6, -8.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, 6); ctx.lineTo(-4, 14 + Math.sin(t * 3) * 1.2); ctx.lineTo(-2, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,80,95,0.5)'; ctx.lineWidth = 0.4;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(6 - k * 2, -3); ctx.quadraticCurveTo(4 - k * 2, 0, 6 - k * 2, 3); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a3945'; ctx.lineWidth = 0.4;
    ctx.beginPath(); ctx.arc(13, -2.6, chase ? 2.3 : 1.9, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#10202b'; ctx.beginPath(); ctx.arc(13.6, -2.4, chase ? 1.3 : 1.1, 0, TAU); ctx.fill();
    if (chase) { ctx.strokeStyle = '#2a3945'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(10.5, -6); ctx.lineTo(16, -4.6); ctx.stroke(); }
    ctx.strokeStyle = '#34495a'; ctx.lineWidth = 0.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(21, 1.6); ctx.quadraticCurveTo(16, chase ? 3 : 4.6, 11, chase ? 3.4 : 2.6); ctx.stroke();
    ctx.restore();
  };

  // a moray eel that rises out of its hole: st = safe (eyes peek), warn (shakes), strike/hold (fully out), retract
  OG.drawEel = function (ctx, x, y, L, t, st) {
    const len = Math.max(L, st === 'safe' ? 2.4 : 0);
    if (len <= 0.5) return;
    const N = 12, warn = st === 'warn', out = st === 'strike' || st === 'hold';
    const pts = [];
    for (let k = 0; k <= N; k++) {
      const u = k / N, w = (warn ? Math.sin(t * 34 + u * 4) * 1.5 : Math.sin(t * 5 + u * 5) * (out ? 1.1 : 0.5)) * Math.min(1, len / 10) * (0.3 + u);
      pts.push([x + w, y - u * len]);
    }
    const stroke = (col, wd) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); };
    stroke('#1c2a1a', 8.6); stroke('#6f9440', 7); stroke('rgba(255,225,110,0.9)', 2.2);
    ctx.fillStyle = 'rgba(38,58,28,0.8)';
    for (let k = 2; k < N; k += 2) { ctx.beginPath(); ctx.arc(pts[k][0] - 1.6, pts[k][1], 0.8, 0, TAU); ctx.arc(pts[k][0] + 1.6, pts[k][1] - 1, 0.7, 0, TAU); ctx.fill(); }
    const hx = pts[N][0], hy = pts[N][1];
    ctx.fillStyle = '#6f9440'; ctx.strokeStyle = '#1c2a1a'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.ellipse(hx, hy - 1.5, 4.6, 5.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if (out) { // open mouth with a few gentle teeth
      ctx.fillStyle = '#4a1218'; ctx.beginPath(); ctx.ellipse(hx, hy - 5.2, 2.8, 2.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      for (const dx of [-1.8, 0, 1.8]) { ctx.beginPath(); ctx.moveTo(dx + hx - 0.6, hy - 6.6); ctx.lineTo(dx + hx, hy - 4.6); ctx.lineTo(dx + hx + 0.6, hy - 6.6); ctx.fill(); }
    } else { ctx.strokeStyle = '#1c2a1a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(hx - 2, hy - 5.6); ctx.lineTo(hx + 2, hy - 5.6); ctx.stroke(); }
    for (const dx of [-2.6, 2.6]) {
      if (warn) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,220,80,0.5)'; ctx.beginPath(); ctx.arc(hx + dx, hy - 1.2, 4, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = warn ? '#ffe066' : '#fff'; ctx.strokeStyle = '#1c2a1a'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.arc(hx + dx, hy - 1.2, 1.7, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#10180e'; ctx.beginPath(); ctx.arc(hx + dx, hy - 1.4, 0.9, 0, TAU); ctx.fill();
    }
  };
})();
