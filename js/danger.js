// Hazards (v0.11): underwater volcanoes, stinging jelly blooms, deep-sea pressure and cold.
// Getting hurt never ends the game: it slows you and makes you hungrier until you rest (nap at the raft or lodge).
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const D = (OG.danger = {});
  const { SURF, VW, VH } = OG.C;
  const B = OG.BIOMES;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rngS = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

  D.hurt = 0; D.flash = 0; D.imm = 0; D.hinted = false; D.src = '';
  const bi = (x) => B.indexOf(OG.biomeAt(x));
  D.breathMul = (x) => [1, 1, 1, 1.1, 1.25, 1.3, 1.15][bi(x)] || 1;     // pressure
  D.coldMul = (x) => (bi(x) === 6 ? 1.5 : bi(x) === 5 ? 1.12 : 1);       // Frosty Bay is cold
  D.speedMul = () => 1 - 0.35 * D.hurt;
  D.bellyMul = () => 1 + 0.6 * D.hurt;

  // ---------- volcanoes ----------
  const vol = [];
  {
    const r = rngS(733), fy = OG.floorY;
    const okx = (x) => !OG.nearCave(x) && !OG.nearTrench(x, 40) && Math.abs(fy(x + 14) - fy(x - 14)) < 10 && OG.RAFTS.every((rx) => Math.abs(rx - x) > 80);
    for (let i = 2; i < 7; i++) {
      const bm = B[i], c0 = bm.x0 + (bm.x1 - bm.x0) * (0.38 + 0.2 * r());
      for (let d = 0; d < 700; d += 12) {
        const x = c0 + (d % 24 ? d : -d) * 0.5; if (x < bm.x0 + 60 || x > bm.x1 - 60 || !okx(x)) continue;
        vol.push({ id: vol.length, x, y: fy(x), bi: i, P: 13 - (i - 2) * 0.8, off: r() * 9 }); break;
      }
    }
  }
  D.volcanoes = vol;
  const bombs = [];
  const phase = (v, t) => { const p = (t + v.off) % v.P; return p > v.P - 1.7 ? 2 : p > v.P - 3.6 ? 1 : 0; };   // 0 idle, 1 warning, 2 erupting

  // ---------- jelly blooms ----------
  const blooms = [];
  {
    const r = rngS(811), fy = OG.floorY;
    for (let i = 3; i < 7; i++) {
      const n = i === 3 ? 2 : 3, bm = B[i];
      for (let k = 0, tries = 0; k < n && tries < 200; tries++) {
        const x = bm.x0 + 120 + r() * (bm.x1 - bm.x0 - 240);
        if (OG.nearCave(x) || OG.nearTrench(x, 30) || blooms.some((b) => Math.abs(b.x - x) < 300) || vol.some((v) => Math.abs(v.x - x) < 110)) continue;
        const y = Math.max(SURF + 110, fy(x) - 70 - r() * 90);
        blooms.push({ x, y, bi: i, js: Array.from({ length: 5 }, (_, j) => ({ a: r() * TAU, rx: 10 + r() * 16, ry: 6 + r() * 10, s: 0.35 + r() * 0.3, z: 0.8 + r() * 0.5 })) });
        k++;
      }
    }
  }
  D.blooms = blooms;
  const jpos = (b, j, t) => ({ x: b.x + Math.cos(j.a + t * j.s) * j.rx, y: b.y + Math.sin(j.a * 1.7 + t * j.s * 1.3) * j.ry });

  D.hit = function (amt, src, api, o, fromX, soft) {
    if (D.imm > 0) return false;
    if (OG.lodge && (src === 'vent' || src === 'volcano' || src === 'lava')) amt *= OG.lodge.charmMul();
    if (OG.moves && OG.moves.absorb(api)) return false;
    D.hurt = Math.min(1, D.hurt + amt); D.flash = 0.6; D.imm = 1.6; D.src = src;
    if (o && !soft) { o.vx = Math.sign(o.x - (fromX === undefined ? o.x - 1 : fromX) || 1) * 95; o.vy = -45; }
    api.sfx('hurt');
    if (!D.hinted) { D.hinted = true; api.toast('Ouch! Rest at the raft or lodge to heal'); }
    return true;
  };
  D.heal = function (api) { if (D.hurt > 0.02) { D.hurt = 0; if (api) api.toast('All healed up!'); } D.hurt = 0; };

  D.jelly = jelly; D.JCOL = [['rgba(255,80,160,0.75)', 'rgba(255,110,200,0.55)', '#ffb8de'], ['rgba(190,80,255,0.75)', 'rgba(210,120,255,0.55)', '#f0b4ff']];
  D.update = function (dt, o, G, api, playing) {
    const t = G.t;
    if (D.imm > 0) D.imm -= dt; if (D.flash > 0) D.flash -= dt;
    if (D.hurt > 0) D.hurt = Math.max(0, D.hurt - dt / (G.inLodge ? 18 : 140));
    for (const v of vol) {
      const ph = phase(v, t), dx = o.x - v.x;
      if (Math.abs(dx) > 260) { v.ph = ph; continue; }
      if (ph === 1 && v.ph !== 1) api.sfx('rumble');
      if (ph === 2 && v.ph !== 2) { api.sfx('boom'); v.bt = 0; }
      v.ph = ph;
      if (ph === 2) {
        v.bt = (v.bt || 0) - dt;
        while (v.bt <= 0) { v.bt += 0.07; bombs.push({ x: v.x + (Math.random() - 0.5) * 10, y: v.y - 22, vx: (Math.random() - 0.5) * 70, vy: -70 - Math.random() * 55, life: 2.4, r: 2.2 + Math.random() * 2 }); }
        if (playing && Math.abs(dx) < 15 && o.y > v.y - 120 && o.y < v.y) D.hit(0.35, 'volcano', api, o, v.x);
      }
    }
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i]; b.life -= dt; b.vy += 58 * dt; b.vx *= 1 - dt * 0.6; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.life <= 0) { bombs.splice(i, 1); continue; }
      if (playing && Math.abs(b.x - o.x) < b.r + 5 && Math.abs(b.y - o.y) < b.r + 4) { D.hit(0.3, 'lava', api, o, b.x); bombs.splice(i, 1); }
    }
    if (playing) for (const b of blooms) {
      if (Math.abs(b.x - o.x) > 60) continue;
      for (const j of b.js) { const p = jpos(b, j, t); if (Math.hypot(p.x - o.x, p.y - o.y) < 7 * j.z + 3) { D.hit(0.24, 'sting', api, o, p.x); api.sfx('zap'); api.spark(o.x, o.y, 8, '#ff9cf0', 28); break; } }
    }
  };

  // ---------- drawing ----------
  function jelly(ctx, x, y, s, t, ph, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const pulse = 1 + 0.12 * Math.sin(t * 3 + ph);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 16); g.addColorStop(0, col[1]); g.addColorStop(1, 'rgba(255,80,200,0)'); ctx.fillStyle = g; ctx.fillRect(-16, -16, 32, 32); ctx.restore();
    ctx.strokeStyle = col[2]; ctx.lineWidth = 0.7; ctx.lineCap = 'round';
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 2.2, 2); for (let u = 1; u <= 4; u++) ctx.lineTo(k * 2.2 + Math.sin(t * 3 + ph + u + k) * 1.6, 2 + u * 3.4); ctx.stroke(); }
    ctx.fillStyle = col[0]; ctx.strokeStyle = col[2]; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.ellipse(0, 0, 7.4 * pulse, 5.6 / pulse, 0, Math.PI, TAU); ctx.quadraticCurveTo(0, 3.4, -7.4 * pulse, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(-2.6, -2.6, 1.1, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function cone(ctx, v, x, y, warn, erupt, t) {
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, -28, 0, 3); g.addColorStop(0, '#5a4a52'); g.addColorStop(1, '#2c2228');
    ctx.fillStyle = g; ctx.strokeStyle = '#17111a'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(-30, 4); ctx.quadraticCurveTo(-14, -6, -8, -26); ctx.lineTo(8, -26); ctx.quadraticCurveTo(14, -6, 30, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.moveTo(6, -26); ctx.quadraticCurveTo(13, -6, 30, 4); ctx.lineTo(10, 4); ctx.closePath(); ctx.fill();
    const hot = erupt ? 1 : warn ? 0.5 + 0.4 * Math.sin(t * 14) : 0.22 + 0.08 * Math.sin(t * 2 + v.off);
    ctx.fillStyle = 'rgba(255,' + Math.round(110 + 90 * hot) + ',40,' + (0.55 + 0.4 * hot) + ')'; ctx.beginPath(); ctx.ellipse(0, -26, 8.4, 2.8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,140,50,' + 0.55 * hot + ')'; ctx.lineWidth = 0.9;
    for (const k of [-1, 0.2, 1]) { ctx.beginPath(); ctx.moveTo(k * 3, -26); ctx.quadraticCurveTo(k * 9, -14, k * 17, 1); ctx.stroke(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rad = 26 + 44 * hot;
    const gg = ctx.createRadialGradient(0, -26, 0, 0, -26, rad); gg.addColorStop(0, 'rgba(255,150,60,' + 0.5 * hot + ')'); gg.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = gg; ctx.fillRect(-rad, -26 - rad, rad * 2, rad * 2); ctx.restore();
    ctx.restore();
  }
  D.draw = function (ctx, cam, t, G) {
    for (const v of vol) {
      const sx = v.x - cam.x; if (sx < -70 || sx > VW + 70) continue;
      const ph = phase(v, t), sy = v.y - cam.y;
      cone(ctx, v, sx, sy, ph === 1, ph === 2, t);
      // smoke bubbles rising from the crater
      ctx.fillStyle = 'rgba(200,220,240,0.35)';
      for (let k = 0; k < 6; k++) { const u = ((t * (ph ? 0.9 : 0.35) + k / 6 + v.off) % 1); ctx.beginPath(); ctx.arc(sx + Math.sin(u * 9 + k) * 5, sy - 28 - u * 60, 1 + u * 1.2, 0, TAU); ctx.fill(); }
      if (ph === 1) { ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.arc(sx, sy - 70, 3.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 5.6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', sx, sy - 69.8); }
    }
    for (const b of bombs) {
      const sx = b.x - cam.x; if (sx < -8 || sx > VW + 8) continue;
      const sy = b.y - cam.y;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(sx, sy, 0, sx, sy, b.r * 3); gg.addColorStop(0, 'rgba(255,170,60,0.8)'); gg.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = gg; ctx.fillRect(sx - b.r * 3, sy - b.r * 3, b.r * 6, b.r * 6); ctx.restore();
      ctx.fillStyle = '#ffdc8a'; ctx.beginPath(); ctx.arc(sx, sy, b.r * 0.7, 0, TAU); ctx.fill();
    }
    for (const b of blooms) {
      if (Math.abs(b.x - cam.x - VW / 2) > VW / 2 + 60) continue;
      const col = b.bi >= 5 ? ['rgba(190,80,255,0.75)', 'rgba(210,120,255,0.55)', '#f0b4ff'] : ['rgba(255,80,160,0.75)', 'rgba(255,110,200,0.55)', '#ffb8de'];
      for (const j of b.js) { const p = jpos(b, j, t); jelly(ctx, p.x - cam.x, p.y - cam.y, j.z, t, j.a, col); }
    }
  };
  D.hud = function (ctx, G, t) {
    if (D.hurt > 0.01) {
      const h = OG.hud._h, w = 46, x = 8, y = 53;
      h.rr(ctx, x, y, w + 12, 8.6, 4.3); ctx.fillStyle = 'rgba(6,28,56,0.55)'; ctx.fill();
      ctx.fillStyle = '#ff8fa0'; ctx.font = 'bold 6px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('\u2665', x + 6, y + 4.6);
      h.rr(ctx, x + 11, y + 2.4, w - 2, 3.8, 1.9); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
      h.rr(ctx, x + 11, y + 2.4, Math.max(3, (w - 2) * (1 - D.hurt)), 3.8, 1.9); ctx.fillStyle = D.hurt > 0.6 ? '#ff6a5a' : '#ffb14a'; ctx.fill();
    }
    const a = Math.max(D.hurt * 0.3, D.flash * 0.5);
    if (a > 0.01) { const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.95); g.addColorStop(0, 'rgba(220,30,40,0)'); g.addColorStop(1, 'rgba(220,30,40,' + a + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  };
  // minimap marks for the volcanoes
  D.map = function (ctx, X, y0) { ctx.fillStyle = '#ff6a3a'; for (const v of vol) ctx.fillRect(X(v.x) - 0.6, y0 + 3.6, 1.2, 1.4); };
})();
