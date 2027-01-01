// Small vector creatures and sea-floor props. Everything draws at (x, y) in world units.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const F = (OG.fauna = {});

  function fish(ctx, x, y, dir, s, col, t, ph) {
    const w = Math.sin(t * 9 + ph) * 0.7;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 1.6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2.6, 0); ctx.lineTo(-5.2, -1.8 + w); ctx.lineTo(-5.2, 1.8 + w); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(1.5, -0.7, 0.8, 0.8); ctx.restore();
  }
  F.school = function (ctx, x, y, dir, t, col, n, ph) {
    for (let i = 0; i < n; i++) fish(ctx, x + Math.sin(i * 2.4 + ph) * 13, y + Math.cos(i * 1.7 + ph) * 6 + Math.sin(t * 1.3 + i) * 1.2, dir, 0.85 + (i % 3) * 0.12, col, t, i);
  };
  F.lantern = function (ctx, x, y, dir, t, ph) {
    fish(ctx, x, y, dir, 1.1, '#7fb7d8', t, ph);
    const p = 0.6 + 0.4 * Math.sin(t * 3 + ph);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gx = x + dir * 1.2, rg = ctx.createRadialGradient(gx, y + 1.6, 0, gx, y + 1.6, 9);
    rg.addColorStop(0, 'rgba(150,255,230,' + 0.8 * p + ')'); rg.addColorStop(1, 'rgba(60,200,220,0)');
    ctx.fillStyle = rg; ctx.fillRect(gx - 9, y - 7, 18, 18); ctx.restore();
  };
  F.clown = function (ctx, x, y, dir, t, ph) {
    const w = Math.sin(t * 10 + ph) * 0.7;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 2.4, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-5.6, -2 + w); ctx.lineTo(-5.6, 2 + w); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-1.2, -2.3, 1.1, 4.6); ctx.fillRect(1.6, -1.9, 0.9, 3.8);
    ctx.fillStyle = '#10202b'; ctx.fillRect(2.4, -0.8, 0.7, 0.7); ctx.restore();
  };
  F.puffer = function (ctx, x, y, dir, t, ph) {
    const r = 4 + Math.sin(t * 2 + ph) * 0.5;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.fillStyle = '#e9cf68'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f7ecb8'; ctx.beginPath(); ctx.ellipse(0, r * 0.35, r * 0.8, r * 0.5, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#b8a040'; for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.5; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 0.45, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(-r - 3, -2 + Math.sin(t * 8 + ph)); ctx.lineTo(-r - 3, 2 + Math.sin(t * 8 + ph)); ctx.fill();
    ctx.fillStyle = '#10202b'; ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.2, 0.9, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(r * 0.45, -r * 0.25, 0.4, 0.4);
    ctx.restore();
  };
  F.turtle = function (ctx, x, y, dir, t, ph) {
    const fl = Math.sin(t * 2.4 + ph) * 0.5;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.fillStyle = '#4f8d5a'; ctx.strokeStyle = '#2a5a3a'; ctx.lineWidth = 0.5;
    for (const [fx, fy, a] of [[4, 3, 0.5 + fl], [-4, 3, 2.4 - fl], [3, -2, -0.5 - fl], [-4, -2, -2.3 + fl]]) { ctx.save(); ctx.translate(fx, fy); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(3, 0, 4.2, 1.4, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = '#8fc07a'; ctx.beginPath(); ctx.ellipse(10, -0.5, 3, 2.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#10202b'; ctx.beginPath(); ctx.arc(11, -1.2, 0.5, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(0, -7, 0, 5); g.addColorStop(0, '#8a6a3a'); g.addColorStop(1, '#5a4524');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 9.5, 6.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,30,10,0.55)'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(-2, -5.6); ctx.lineTo(-2, 5.6); ctx.moveTo(3, -5); ctx.lineTo(3, 5); ctx.stroke();
    ctx.restore();
  };
  F.ray = function (ctx, x, y, dir, t, ph) {
    const f = Math.sin(t * 1.6 + ph) * 5;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * 1.25, 1.25);
    ctx.strokeStyle = '#3e5266'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-16, 1, -24, 3 + f * 0.3); ctx.stroke();
    const g = ctx.createLinearGradient(0, -8, 0, 6); g.addColorStop(0, '#4d6a86'); g.addColorStop(1, '#2d4257');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(10, 0);
    ctx.quadraticCurveTo(2, -5 - f, -3, -13 - f * 1.6); ctx.quadraticCurveTo(-5, -4, -9, 0);
    ctx.quadraticCurveTo(-5, 4, -3, 13 - f * 1.6); ctx.quadraticCurveTo(2, 5 - f, 10, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (const [dx, dy] of [[-1, -3], [1.5, 2], [-4, 2.5], [3, -1]]) { ctx.beginPath(); ctx.arc(dx, dy, 0.6, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#10202b'; ctx.beginPath(); ctx.arc(7, -1, 0.6, 0, TAU); ctx.fill();
    ctx.restore();
  };
  F.seahorse = function (ctx, x, y, t, ph, hue) {
    const sw = Math.sin(t * 1.4 + ph) * 1.2;
    ctx.save(); ctx.translate(x, y); ctx.rotate(sw * 0.05);
    const col = 'hsl(' + hue + ',75%,58%)', dk = 'hsl(' + hue + ',60%,35%)';
    ctx.strokeStyle = dk; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-1, 9); ctx.quadraticCurveTo(-5, 4, -1, 0); ctx.quadraticCurveTo(3, -3, 1.5, -7); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = dk; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-1, 9); ctx.quadraticCurveTo(0, 13, -3.5, 12 + sw * 0.3); ctx.quadraticCurveTo(-5.5, 10.5, -4, 9); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(3, -8, 2.2, 1.6, -0.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = dk; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(4.6, -8.2); ctx.lineTo(7.4, -8.6); ctx.stroke();
    ctx.fillStyle = '#10202b'; ctx.beginPath(); ctx.arc(3.3, -8.4, 0.5, 0, TAU); ctx.fill();
    ctx.restore();
  };
  F.whale = function (ctx, x, y, dir, t, ph) {
    const sw = Math.sin(t * 0.7 + ph) * 3;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#0c2347';
    ctx.beginPath(); ctx.moveTo(40, 2); ctx.quadraticCurveTo(34, -16, 8, -16); ctx.quadraticCurveTo(-26, -15, -40, -3 + sw * 0.4);
    ctx.quadraticCurveTo(-48, -10 + sw, -58, -16 + sw); ctx.quadraticCurveTo(-54, -1 + sw * 0.6, -60, 12 + sw); ctx.quadraticCurveTo(-46, 6 + sw * 0.5, -38, 3 + sw * 0.4);
    ctx.quadraticCurveTo(-20, 15, 10, 14); ctx.quadraticCurveTo(34, 13, 40, 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 10); ctx.quadraticCurveTo(0, 24, -12, 27 + sw * 0.4); ctx.quadraticCurveTo(-6, 16, -4, 11); ctx.fill();
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#9fd0ff'; ctx.beginPath(); ctx.arc(28, -3, 1.1, 0, TAU); ctx.fill();
    ctx.restore();
  };
  F.angler = function (ctx, x, y, face, t, chase) {
    ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
    const sw = Math.sin(t * (chase ? 8 : 4)) * 2.5;
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#1d1838'; ctx.lineWidth = 0.6;
    ctx.fillStyle = '#4a3d78'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-20, -6 + sw); ctx.lineTo(-19, 1 + sw * 0.4); ctx.lineTo(-20, 7 + sw); ctx.closePath(); ctx.fill(); ctx.stroke();
    const g = ctx.createRadialGradient(2, -3, 1, 0, 0, 14); g.addColorStop(0, '#7060a8'); g.addColorStop(1, '#2e2656');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 10.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a1030'; ctx.beginPath(); ctx.moveTo(13, -1); ctx.quadraticCurveTo(7, chase ? 9 : 7, 0, 5.5); ctx.lineTo(1, -1.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(11.5 - i * 2.4, 0.5 + i * 0.2); ctx.lineTo(10.7 - i * 2.4, 3.2 + i * 0.15); ctx.lineTo(9.8 - i * 2.4, 0.6 + i * 0.2); ctx.fill(); }
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(6.2, -4.4, chase ? 2.6 : 2.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#10101e'; ctx.beginPath(); ctx.arc(6.8, -4.4, chase ? 1.5 : 1.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a2f66'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(5, -9.5); ctx.quadraticCurveTo(12, -19 + sw * 0.3, 19, -13 + sw * 0.5); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(19, -13 + sw * 0.5, 0, 19, -13 + sw * 0.5, 13);
    lg.addColorStop(0, 'rgba(255,245,160,0.95)'); lg.addColorStop(0.3, 'rgba(255,220,90,0.4)'); lg.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = lg; ctx.fillRect(4, -28, 30, 30); ctx.restore();
    ctx.fillStyle = '#fffbd0'; ctx.beginPath(); ctx.arc(19, -13 + sw * 0.5, 1.7, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // ---- sea-floor props (y is the seabed) ----
  F.starfish = function (ctx, x, y, hue, s) {
    ctx.save(); ctx.translate(x, y - 1); ctx.scale(s, s * 0.55);
    ctx.fillStyle = 'hsl(' + hue + ',80%,60%)'; ctx.strokeStyle = 'hsl(' + hue + ',60%,35%)'; ctx.lineWidth = 0.45; ctx.lineJoin = 'round';
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.7 : 4.6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(0, 0, 0.8, 0, TAU); ctx.fill(); ctx.restore();
  };
  F.anemone = function (ctx, x, y, hue, s, t, ph) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'hsl(' + hue + ',45%,38%)'; ctx.beginPath(); ctx.ellipse(0, -1.5, 3.4, 2.6, 0, Math.PI, TAU); ctx.fill();
    ctx.lineCap = 'round';
    for (let i = -5; i <= 5; i++) {
      const sw = Math.sin(t * 1.6 + ph + i) * 1.4, ex = i * 1.05 + sw, ey = -9 - Math.abs(i) * -0.25;
      ctx.strokeStyle = 'hsl(' + hue + ',75%,64%)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(i * 0.6, -2); ctx.quadraticCurveTo(i * 0.9 + sw * 0.4, -5, ex, ey); ctx.stroke();
      ctx.fillStyle = 'hsl(' + (hue + 40) + ',90%,78%)'; ctx.beginPath(); ctx.arc(ex, ey, 0.75, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };
  F.sponge = function (ctx, x, y, hue, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (const [dx, h, w] of [[-3.4, 7, 2.6], [0, 11, 3], [3.6, 8, 2.5]]) {
      const g = ctx.createLinearGradient(dx - w, 0, dx + w, 0); g.addColorStop(0, 'hsl(' + hue + ',70%,45%)'); g.addColorStop(1, 'hsl(' + hue + ',75%,62%)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(dx - w, -h, w * 2, h + 1, 1.2); ctx.fill();
      ctx.fillStyle = 'rgba(30,10,30,0.55)'; ctx.beginPath(); ctx.ellipse(dx, -h, w * 0.75, 0.9, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };
  F.wreck = function (ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y + 2); ctx.scale(s, s); ctx.rotate(-0.12);
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a1b0e'; ctx.lineWidth = 0.7;
    const g = ctx.createLinearGradient(0, -22, 0, 4); g.addColorStop(0, '#8a6238'); g.addColorStop(1, '#4e3219');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-34, -16); ctx.quadraticCurveTo(-30, 2, -8, 4); ctx.lineTo(24, 2); ctx.quadraticCurveTo(38, -4, 42, -20); ctx.lineTo(34, -16); ctx.lineTo(28, -21); ctx.lineTo(20, -15); ctx.lineTo(12, -22); ctx.lineTo(4, -15); ctx.lineTo(-4, -22); ctx.lineTo(-12, -15); ctx.lineTo(-20, -21); ctx.lineTo(-27, -15); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,18,8,0.6)'; ctx.lineWidth = 0.6; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 2, -12 + i * 4.6); ctx.quadraticCurveTo(0, -9 + i * 4.8, 40 - i * 2.6, -14 + i * 4.2); ctx.stroke(); }
    ctx.fillStyle = '#5b3d1f'; ctx.fillRect(-2, -58, 3, 44); ctx.strokeRect(-2, -58, 3, 44);
    ctx.fillStyle = 'rgba(210,200,170,0.85)'; ctx.beginPath(); ctx.moveTo(1.5, -56); ctx.quadraticCurveTo(14, -44, 13, -30 + Math.sin(t) * 1.2); ctx.lineTo(1.5, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.strokeStyle = '#6b4a1e'; ctx.beginPath(); ctx.arc(-16, -8, 3, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(60,160,80,0.7)'; ctx.beginPath(); ctx.ellipse(-22, -15, 6, 2, 0, 0, TAU); ctx.ellipse(30, -18, 5, 2, 0, 0, TAU); ctx.fill();
    ctx.restore();
  };
  // ---------- pick-ups ----------
  F.lobster = function (ctx, x, y, s, t, dir, scuttle) {
    const w = Math.sin(t * 14) * 0.6 * (scuttle || 0);
    ctx.save(); ctx.translate(x, y); ctx.scale((dir || 1) * s, s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#a32a1b'; ctx.lineWidth = 0.7;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-3 + i * 2.2, -2.5); ctx.lineTo(-4 + i * 2.2 + w, 0.5); ctx.stroke(); }
    ctx.fillStyle = '#d8442e';
    ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(-9, -3.2); ctx.lineTo(-10.5, -5.4 + w); ctx.lineTo(-8.5, -1.5); ctx.lineTo(-10.5, 0.4 - w); ctx.lineTo(-8.8, -1); ctx.lineTo(-3, -1.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    const g = ctx.createLinearGradient(0, -9, 0, 0); g.addColorStop(0, '#f2684a'); g.addColorStop(1, '#b8301f');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(1.5, -4.2, 6, 3.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,20,10,0.5)'; ctx.lineWidth = 0.4; for (const dx of [-1.6, 0.6, 2.8]) { ctx.beginPath(); ctx.moveTo(dx, -7.3); ctx.lineTo(dx - 0.6, -1.4); ctx.stroke(); }
    ctx.strokeStyle = '#a32a1b'; ctx.lineWidth = 0.8;
    for (const [sy2, a] of [[-5.5, -0.5], [-3, 0.5]]) { ctx.beginPath(); ctx.moveTo(6.2, sy2); ctx.lineTo(9.5, sy2 + a * 2); ctx.stroke();
      ctx.fillStyle = '#e24c34'; ctx.beginPath(); ctx.ellipse(11, sy2 + a * 2.4, 2.5, 1.5, a * 0.6, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(5.8, -7); ctx.quadraticCurveTo(10, -13, 15, -11); ctx.moveTo(5.5, -6.6); ctx.quadraticCurveTo(9, -11, 13, -13); ctx.stroke();
    ctx.fillStyle = '#10202b'; ctx.beginPath(); ctx.arc(5.2, -6.6, 0.7, 0, TAU); ctx.fill();
    ctx.restore();
  };
  F.chest = function (ctx, x, y, open, t) {
    ctx.save(); ctx.translate(x, y);
    if (!open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const p = 0.6 + 0.4 * Math.sin(t * 2.4), rg = ctx.createRadialGradient(0, -5, 0, 0, -5, 16); rg.addColorStop(0, 'rgba(255,220,110,' + 0.45 * p + ')'); rg.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = rg; ctx.fillRect(-16, -21, 32, 32); ctx.restore(); }
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 0.6;
    ctx.fillStyle = '#8b5a2e'; ctx.beginPath(); ctx.roundRect(-8, -7, 16, 8.4, 1); ctx.fill(); ctx.stroke();
    if (open) {
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(0, -7, 6.5, 1.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#a56d38'; ctx.beginPath(); ctx.roundRect(-8, -14, 16, 4.2, 1); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#a56d38'; ctx.beginPath(); ctx.moveTo(-8, -7); ctx.quadraticCurveTo(0, -15.5, 8, -7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd84a'; ctx.fillRect(-1.3, -8.2, 2.6, 4.4); ctx.strokeRect(-1.3, -8.2, 2.6, 4.4);
    }
    ctx.strokeStyle = '#d9b24a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-5, -6.6); ctx.lineTo(-5, 1.2); ctx.moveTo(5, -6.6); ctx.lineTo(5, 1.2); ctx.stroke();
    ctx.restore();
  };
  // a big air bubble you can breathe from
  F.air = function (ctx, x, y, t, ph, pop) {
    const b = 1 + Math.sin(t * 2.2 + ph) * 0.05, r = 6.2 * b * (1 + (pop || 0) * 0.8);
    ctx.save(); ctx.translate(x, y + Math.sin(t * 1.3 + ph) * 1.6); ctx.globalAlpha = 1 - (pop || 0);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.2); rg.addColorStop(0, 'rgba(160,240,255,0.35)'); rg.addColorStop(1, 'rgba(120,220,255,0)'); ctx.fillStyle = rg; ctx.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4); ctx.restore();
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, 'rgba(235,252,255,0.55)'); g.addColorStop(0.75, 'rgba(150,225,255,0.25)'); g.addColorStop(1, 'rgba(210,248,255,0.7)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(245,255,255,0.95)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.4, r * 0.28, r * 0.16, -0.7, 0, TAU); ctx.fill();
    // a tiny sparkle cross so it reads as "good"
    const sp = 0.5 + 0.5 * Math.sin(t * 3 + ph); ctx.strokeStyle = 'rgba(255,255,255,' + 0.9 * sp + ')'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(r * 0.35, r * 0.1); ctx.lineTo(r * 0.75, r * 0.1); ctx.moveTo(r * 0.55, -0.9); ctx.lineTo(r * 0.55, 1.1); ctx.stroke();
    ctx.restore();
  };
})();
