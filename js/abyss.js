// The Abyss (v0.14): three narrow shafts below the deepest trenches. Dark, high pressure, anglerfish, steam vents,
// and Void Crystal veins. Needs Deep Breath 6, 7 and 8.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const { SURF, VW, VH } = OG.C;
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const A = (OG.abyss = {});
  const fy = OG.floorY;
  const rng = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

  const shafts = OG.TRENCHES.filter((t) => t.ab).map((t) => ({ tier: t.ab.tier, c: t.c, bottom: t.ab.bottom, name: t.ab.name, x0: t.c - t.wb - t.ab.ww - 70, x1: t.c + t.wb + t.ab.ww + 70 }));
  A.shafts = shafts;
  A.at = (x) => shafts.find((s) => x > s.x0 && x < s.x1) || null;
  A.up = null;
  A.pressure = function (y) {
    if (y < 700) return 1;
    let m = 1 + ((y - 700) / 450) * 1.7;
    const pf = A.up ? A.up.pfur - 1 : 0;
    m = 1 + (m - 1) * (1 - 0.16 * pf);
    return m;
  };

  // ---------- void crystal veins ----------
  {
    const nodes = OG.lodge.nodes, r = rng(991);
    shafts.forEach((s) => {
      for (const dx of [-16, 16, -86, 86]) { const x = s.c + dx; nodes.push({ id: nodes.length, x, y: fy(x) - 8, mat: 'void', bi: 7, vein: true, n: 2 + (s.tier > 1 ? 1 : 0) + (s.tier > 2 ? 1 : 0), taken: false, at: 0, ph: r() * TAU, crack: 0 }); }
    });
  }

  // ---------- anglerfish, vents ----------
  const fish = [], vents = [];
  shafts.forEach((s, si) => {
    for (let k = 0; k < 2 + (s.tier > 1 ? 1 : 0); k++) fish.push({ s, x: s.c + (k - 1) * 60, y: s.bottom - 70 - k * 50, vx: 0, vy: 0, face: k % 2 ? -1 : 1, state: 'patrol', cool: 2 + k, tx: s.c, ty: s.bottom - 80, ph: k * 2.1 + si, lunge: 0 });
    [-1, 1].forEach((sg, k) => { const x = s.c + sg * 60; vents.push({ s, x, y: fy(x), ph: si * 1.3 + k * 2.7, P: 5 + k * 0.6 }); });
  });
  A.fish = fish; A.vents = vents;
  A.scareAll = (x, y, R) => { let n = 0; for (const f of fish) { if (Math.hypot(f.x - x, f.y - y) > R) continue; n++; f.state = 'patrol'; f.cool = 60; f.lunge = 0; f.vx = Math.sign(f.x - x || 1) * 80; f.vy = 20; } return n; };
  const ventState = (v, t) => { const u = (t + v.ph * 2) % v.P; return u < 2.6 ? 'idle' : u < 3.5 ? 'warn' : 'jet'; };

  A.update = function (dt, o, G, api, playing) {
    A.up = G.up;
    if (!playing) return;
    const t = G.t;
    if (o.y > 700 && !A.hinted) { A.hinted = true; api.toast('The Abyss. Dark, heavy and deep. Stay close to your lantern!'); }
    for (const f of fish) {
      const near = Math.abs(o.x - f.x) < 260 && Math.abs(o.y - f.y) < 260;
      if (!near) continue;
      f.cool -= dt;
      const d = Math.hypot(o.x - f.x, o.y - f.y);
      if (f.state === 'patrol') {
        if (Math.hypot(f.tx - f.x, f.ty - f.y) < 10 || Math.random() < 0.004) { f.tx = f.s.c + (Math.random() - 0.5) * 200; f.ty = clamp(f.s.bottom - 30 - Math.random() * 190, SURF + 600, f.s.bottom - 18); }
        const a = Math.atan2(f.ty - f.y, f.tx - f.x); f.vx += (Math.cos(a) * 18 - f.vx) * Math.min(1, dt * 1.5); f.vy += (Math.sin(a) * 18 - f.vy) * Math.min(1, dt * 1.5);
        if (d < 80 && f.cool <= 0 && o.y > 650) { f.state = 'lunge'; f.lunge = 0.8; api.sfx('whoosh'); }
      } else {
        f.lunge -= dt; const a = Math.atan2(o.y - f.y, o.x - f.x); f.vx += (Math.cos(a) * 120 - f.vx) * Math.min(1, dt * 5); f.vy += (Math.sin(a) * 120 - f.vy) * Math.min(1, dt * 5);
        if (f.lunge <= 0) { f.state = 'patrol'; f.cool = 3.2; }
      }
      f.x += f.vx * dt; f.y += f.vy * dt; f.y = Math.min(f.y, fy(f.x) - 10); if (Math.abs(f.vx) > 4) f.face = f.vx > 0 ? 1 : -1;
      if (d < 11 && f.state === 'lunge') { if (OG.danger.hit(0.32, 'angler', api, o, f.x)) { api.floater('Chomp!', o.x, o.y - 14, '#ffb7a3', 7); api.rumble(0.5, 0.8, 220); } f.state = 'patrol'; f.cool = 4; }
    }
    for (const v of vents) {
      if (Math.abs(o.x - v.x) > 40 || o.y < v.y - 140) continue;
      if (ventState(v, t) === 'jet' && Math.abs(o.x - v.x) < 8 && o.y > v.y - 100 && o.y < v.y + 2) {
        o.vy = Math.min(o.vy, -90);
        if (OG.danger.hit(0.22, 'vent', api, o, v.x, true)) { api.floater('Hot!', o.x, o.y - 14, '#ffb07a', 7); }
      }
    }
  };

  // ---------- drawing ----------
  A.draw = function (ctx, cam, t, G) {
    for (const s of shafts) {
      if (s.x1 < cam.x || s.x0 > cam.x + VW) continue;
      // glowing sea-pens and tube worms on the shaft floor
      for (let x = Math.max(s.x0, Math.floor(cam.x / 16) * 16); x < Math.min(s.x1, cam.x + VW + 16); x += 16) {
        const k = Math.sin(x * 12.9898) * 43758.5453, u = k - Math.floor(k); if (u < 0.45) continue;
        const sx = x - cam.x, sy = fy(x) - cam.y, h = 5 + u * 9, a = 0.6 + 0.4 * Math.sin(t * 2 + x);
        ctx.strokeStyle = 'rgba(90,60,140,0.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx, sy + 1); ctx.quadraticCurveTo(sx + 2, sy - h * 0.6, sx + Math.sin(t + x) * 1.5, sy - h); ctx.stroke();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'hsla(' + (170 + u * 150) + ',90%,65%,' + a * 0.85 + ')'; ctx.beginPath(); ctx.arc(sx + Math.sin(t + x) * 1.5, sy - h, 1.6, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
    for (const v of vents) {
      const sx = v.x - cam.x; if (sx < -30 || sx > VW + 30) continue;
      const sy = v.y - cam.y, st = ventState(v, G.t);
      ctx.fillStyle = '#2b2a38'; ctx.strokeStyle = '#121220'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(sx - 8, sy + 2); ctx.lineTo(sx - 3, sy - 7); ctx.lineTo(sx + 3, sy - 7); ctx.lineTo(sx + 8, sy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (st !== 'idle') {
        const warn = st === 'warn', h = warn ? 18 : 100;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(0, sy - 7, 0, sy - 7 - h); g.addColorStop(0, warn ? 'rgba(255,160,90,0.3)' : 'rgba(255,150,80,0.6)'); g.addColorStop(1, 'rgba(255,120,60,0)');
        ctx.fillStyle = g; ctx.fillRect(sx - (warn ? 3 : 6), sy - 7 - h, warn ? 6 : 12, h); ctx.restore();
        for (let k = 0; k < 6; k++) { const u = (G.t * 1.4 + k / 6) % 1; ctx.fillStyle = 'rgba(255,220,180,' + (0.5 * (1 - u)) + ')'; ctx.beginPath(); ctx.arc(sx + Math.sin(k * 3 + G.t * 4) * 3, sy - 8 - u * h, 1 + (k % 2), 0, TAU); ctx.fill(); }
      }
    }
    for (const f of fish) {
      const sx = f.x - cam.x, sy = f.y - cam.y; if (sx < -30 || sx > VW + 30 || sy < -30 || sy > VH + 30) continue;
      ctx.save(); ctx.translate(sx, sy); OG.eggs.SP[11].draw(ctx, 0, 0, f.face, t, f.ph); ctx.restore();
    }
  };

  // darkness that closes in as you go deeper, lit by your lantern, plus glows on top
  // the tamed glowlight jelly that follows you
  A.jelly = function (ctx, cam, t, G, o) {
    const gl = OG.lodge.lv.glow; if (gl < 2 || G.room) return;
    const hue = [0, 0, 190, 120, 50, 285][gl], bob = Math.sin(t * 2.2) * 2.5;
    const x = o.x - o.face * 13 - cam.x + Math.sin(t * 1.3) * 2, y = o.y - 14 - cam.y + bob, s = 0.8 + 0.18 * gl;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(x, y, 0, x, y, 16 * s); gg.addColorStop(0, 'hsla(' + hue + ',100%,75%,0.55)'); gg.addColorStop(1, 'hsla(' + hue + ',100%,60%,0)'); ctx.fillStyle = gg; ctx.fillRect(x - 18 * s, y - 18 * s, 36 * s, 36 * s);
    ctx.restore();
    ctx.strokeStyle = 'hsla(' + hue + ',90%,80%,0.7)'; ctx.lineWidth = 0.7;
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * 1.4 * s, y + 2 * s); ctx.quadraticCurveTo(x + k * 2.2 * s + Math.sin(t * 3 + k) * 1.4, y + 6 * s, x + k * 1.8 * s + Math.sin(t * 2.4 + k * 2) * 2, y + 10 * s); ctx.stroke(); }
    ctx.fillStyle = 'hsla(' + hue + ',100%,82%,0.9)'; ctx.beginPath(); ctx.ellipse(x, y, 4.2 * s, 3.2 * s, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 4.2 * s, y - 0.2, 8.4 * s, 2.2);
  };
  A.front = function (ctx, cam, t, G, o) {
    A.jelly(ctx, cam, t, G, o);
    const cy = cam.y + VH / 2, dark = clamp((cy - 640) / 330, 0, 0.93);
    if (dark <= 0.01) return;
    const R = OG.lodge.glowR(), sx = o.x - cam.x, sy = o.y - cam.y;
    const g = ctx.createRadialGradient(sx, sy, R * 0.25, sx, sy, R * 1.5);
    g.addColorStop(0, 'rgba(1,3,14,0)'); g.addColorStop(1, 'rgba(1,3,14,' + dark + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, rad, col) => { const gg = ctx.createRadialGradient(x, y, 0, x, y, rad); gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
    for (const f of fish) { const lx = f.x - cam.x + f.face * 14, ly = f.y - cam.y - 9; if (lx > -30 && lx < VW + 30 && ly > -30 && ly < VH + 30) glow(lx, ly, 20 + (f.state === 'lunge' ? 8 : 0), 'rgba(255,230,130,0.55)'); }
    for (const q of OG.lodge.nodes) if (q.mat === 'void' && !q.taken) { const x = q.x - cam.x, y = q.y - cam.y - 4; if (x > -30 && x < VW + 30 && y > -30 && y < VH + 30) glow(x, y, 22, 'rgba(190,110,255,' + (0.4 + 0.15 * Math.sin(t * 2 + q.ph)) + ')'); }
    ctx.restore();
  };

  A.hud = function (ctx, G, t) {
    const o = OG.otterRef; if (!o || o.y < 640 || G.state !== 'play' || G.room) return;
    const h = OG.hud._h, p = A.pressure(o.y), sh = A.at(o.x);
    h.panel(ctx, VW / 2 - 46, 140, 92, 16);
    h.text(ctx, (sh ? sh.name + '  ' : '') + Math.round(o.y - SURF) + ' m', VW / 2, 146, 5.6, '#dff3ff', 'center');
    if (p > 1.05) h.text(ctx, 'Pressure x' + p.toFixed(1), VW / 2, 152, 4.4, p > 2 ? '#ff9d8a' : '#ffd98a', 'center');
  };
  A.map = function (ctx, x0, y0, X, W) {};
})();
