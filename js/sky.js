// Weather (per biome, changes every few minutes) and shore islets you can haul out onto (v0.11).
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const { SURF, VW, VH } = OG.C;
  const B = OG.BIOMES;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const W = (OG.weather = {}), S = (OG.shore = {});
  const E = (ctx, x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); };

  // ---------- weather ----------
  const POOL = [
    ['clear', 'clear', 'rain', 'storm', 'clear'], ['clear', 'fog', 'rain', 'clear', 'fog'], ['clear', 'clear', 'rain', 'storm', 'rain'],
    ['fog', 'storm', 'clear', 'fog', 'rain'], ['clear', 'rain', 'fog', 'clear', 'storm'], ['fog', 'clear', 'storm', 'fog', 'clear'], ['snow', 'clear', 'blizzard', 'snow', 'clear'],
  ];
  const EPOCH = 200000;
  const hash = (a, b) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
  const typeAt = (bi, now) => POOL[bi][hash(bi, Math.floor(now / EPOCH)) % 5];
  W.typeAt = typeAt;
  const K = { rain: 0, storm: 0, fog: 0, snow: 0, blizzard: 0 };
  W.k = K; W.cur = 'clear'; W.flash = 0; let lightT = 6, thunderT = -1;
  const NAMES = { rain: 'It started to rain! The pups dig happier', storm: 'A storm is rolling in!', fog: 'Fog rolls over the water', snow: 'It is snowing', blizzard: 'A blizzard! Stay warm and fed' };
  const biomeIdx = (x) => B.indexOf(OG.biomeAt(x));
  W.update = function (dt, o, G, api, playing) {
    const bi = biomeIdx(o.x), ty = typeAt(bi, Date.now());
    if (ty !== W.cur) { W.cur = ty; if (playing && NAMES[ty] && G.t > 3) api.toast(NAMES[ty]); }
    for (const k in K) K[k] += ((k === ty ? 1 : 0) - K[k]) * Math.min(1, dt * 0.6);
    if (W.flash > 0) W.flash -= dt;
    if (K.storm > 0.5) {
      lightT -= dt;
      if (lightT <= 0) { lightT = 6 + Math.random() * 9; W.flash = 0.5; thunderT = 0.5 + Math.random() * 1.5; }
    }
    if (thunderT > 0) { thunderT -= dt; if (thunderT <= 0) api.sfx('thunder'); }
  };
  W.push = (o) => (K.storm > 0.3 && o.y < SURF + 14 ? 30 * K.storm * ((Math.floor(Date.now() / EPOCH) & 1) ? 1 : -1) : 0);
  W.bellyMul = (o) => 1 + 0.35 * K.blizzard * (o.y < SURF + 40 ? 1 : 0.4);
  W.pileMul = () => (biomeIdx(OG.RAFTS[0]) === 0 && typeAt(0, Date.now()) === 'rain' ? 1.25 : 1);

  const sun = (ctx, x, y, a) => {
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 58); g.addColorStop(0, 'rgba(255,250,200,0.95)'); g.addColorStop(0.2, 'rgba(255,240,170,0.5)'); g.addColorStop(1, 'rgba(255,230,140,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 58, y - 58, 116, 116); ctx.fillStyle = '#fff8d0'; ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill(); ctx.restore();
  };
  const cloud = (ctx, x, y, s, a) => {
    ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
    for (const p of [[-12, 2, 10, 4.6], [0, -2, 13, 7], [12, 1, 10, 5], [-2, 3, 19, 4]]) { ctx.beginPath(); ctx.ellipse(x + p[0] * s, y + p[1] * s, p[2] * s, p[3] * s, 0, 0, TAU); ctx.fill(); }
  };
  // sky extras behind everything: sun and high clouds (you see these when you leap)
  W.back = function (ctx, cam, t) {
    if (cam.y > 40) return;
    const cover = Math.min(1, K.rain + K.storm + K.fog + K.snow + K.blizzard), sy = SURF - cam.y;
    sun(ctx, 230 - cam.x * 0.02, 20 - cam.y, (1 - cover * 0.9) * clamp((40 - cam.y) / 60, 0, 1));
    for (let i = 0; i < 6; i++) {
      const wx = ((i * 211 + t * (3 + i)) % 520) - 100 - cam.x * 0.3, wy = -6 - i * 9 - cam.y;
      if (wy > sy - 8) continue;
      cloud(ctx, wx, wy + (i % 2) * 4, 0.7 + (i % 3) * 0.3, 0.82 - cover * 0.35);
    }
    if (cover > 0.05) { const a = K.storm * 0.55 + K.rain * 0.3 + K.fog * 0.35 + K.snow * 0.2 + K.blizzard * 0.45; ctx.fillStyle = (K.storm + K.rain > 0.3 ? 'rgba(70,84,110,' : 'rgba(210,224,236,') + a * 0.85 + ')'; ctx.fillRect(0, 0, VW, Math.max(0, sy)); }
  };
  W.front = function (ctx, cam, t) {
    const sy = SURF - cam.y;
    const rainK = K.rain + K.storm * 1.4;
    if (rainK > 0.04 && sy > 0) {
      const n = Math.round(110 * rainK); ctx.strokeStyle = 'rgba(205,225,245,0.6)'; ctx.lineWidth = 0.55; ctx.beginPath();
      for (let i = 0; i < n; i++) { const x = (i * 53.7 + ((t * 70) % 40) * 0.2) % (VW + 20) - 10, y = ((i * 37.1 + t * (170 + (i % 5) * 14)) % (sy + 8)); ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 6); }
      ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.4;
      for (let i = 0; i < 16 * rainK; i++) { const x = (i * 71.3 + (t * 9 * (i % 3 + 1))) % VW, p = ((t * 2 + i * 0.37) % 1); E(ctx, x, sy + 0.4, 1 + p * 3.2, 0.4 + p * 0.5); ctx.globalAlpha = 1 - p; ctx.stroke(); ctx.globalAlpha = 1; }
    }
    const snowK = K.snow + K.blizzard * 1.6;
    if (snowK > 0.04) {
      const n = Math.round(70 * snowK); ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < n; i++) { const lim = Math.max(8, sy + 6); const x = (i * 47.3 + Math.sin(t * 0.8 + i) * 6 + t * (K.blizzard > 0.3 ? 40 : 6)) % (VW + 10), y = (i * 29.9 + t * (22 + (i % 4) * 7)) % lim; ctx.beginPath(); ctx.arc(x, y, 0.7 + (i % 3) * 0.3, 0, TAU); ctx.fill(); }
    }
    if (K.fog > 0.03) {
      const g = ctx.createLinearGradient(0, 0, 0, Math.max(10, sy + 50)); g.addColorStop(0, 'rgba(225,235,242,' + 0.55 * K.fog + ')'); g.addColorStop(0.7, 'rgba(225,235,242,' + 0.4 * K.fog + ')'); g.addColorStop(1, 'rgba(225,235,242,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, Math.max(10, sy + 50));
    }
    if (K.storm > 0.03) { ctx.fillStyle = 'rgba(8,16,40,' + 0.22 * K.storm + ')'; ctx.fillRect(0, 0, VW, VH); }
    if (K.blizzard > 0.03) { ctx.fillStyle = 'rgba(220,235,250,' + 0.16 * K.blizzard + ')'; ctx.fillRect(0, 0, VW, VH); }
    if (W.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.7, W.flash * 1.4) * (Math.floor(W.flash * 14) % 2 ? 1 : 0.5) + ')'; ctx.fillRect(0, 0, VW, VH); }
  };

  // ---------- shore islets ----------
  const HT = [13, 15, 14, 17, 15, 18, 16], PAL = [['#ecd9a0', '#b89b5e'], ['#7fa05c', '#4d6a3a'], ['#dcb490', '#9a6a52'], ['#927048', '#5a4028'], ['#40405a', '#262640'], ['#c2baa2', '#7e765e'], ['#f2f8fd', '#a9c6dc']];
  const isl = [];
  B.forEach((bm, i) => {
    let x = bm.x0 + (bm.x1 - bm.x0) * (i ? 0.55 : 0.5); if (OG.RAFTS.some((rx) => Math.abs(rx - x) < 130)) x += 170;
    isl.push({ id: i, x, w: 100, h: HT[i], bi: i });
  });
  // v0.25: two special islets sit on top of cave areas (Tide Tunnel and Hidden Cave)
  isl.push({ id: 7, x: 1540, w: 130, h: 24, bi: 0, wild: 'slide' }, { id: 8, x: 3280, w: 130, h: 26, bi: 1, wild: 'forest' });
  S.islets = isl;
  const hgt = (q, x) => { const u = (x - q.x) / (q.w / 2); if (Math.abs(u) >= 1) return 0; return q.h * Math.min(1, Math.pow(1 - u * u, 0.7) * 1.35); };
  S.topAt = (x) => { for (const q of isl) { if (Math.abs(x - q.x) < q.w / 2) { const h = hgt(q, x); if (h > 2) return SURF - h; } } return null; };
  const finds = [];
  isl.forEach((q) => [-0.32, 0.02, 0.34].forEach((f, k) => finds.push({ id: finds.length, q, k, x: q.x + f * q.w, taken: false, at: 0 })));
  S.finds = finds;
  const RESET = 30 * 60 * 1000;
  S.dump = () => finds.filter((f) => f.taken).map((f) => [f.id, f.at || Date.now()]);
  S.load = (d) => { (Array.isArray(d) ? d : []).forEach((e) => { const f = finds[e[0]]; if (f) { f.taken = true; f.at = e[1]; } }); };

  // called every frame: keeps the otter standing on an islet when it swims up onto one
  S.pin = function (o, G, dt) {
    const top = S.topAt(o.x);
    if (top !== null && (G.onLand || o.y < SURF + 2)) {
      G.onLand = true; o.y += (top - 5 - o.y) * Math.min(1, dt * 12); o.vy = 0; return true;
    }
    G.onLand = false; return false;
  };
  S.landed = (o) => { const top = S.topAt(o.x); return top !== null && o.y >= top - 5 ? top : null; };
  const LOOT = [
    (i, api, L) => { const n = 8 + 5 * i; api.shells(n); return 'Shells!'; },
    (i, api, L) => { L.add(i, 2); return 'Washed-up ' + L.MATS[i].name; },
    (i, api, L) => { const n = 14 + 8 * i; api.shells(n); L.add(Math.min(6, i + 1), 1); return 'Treasure!'; },
  ];
  S.update = function (dt, o, G, api, playing) {
    const now = Date.now();
    for (const f of finds) {
      if (f.taken) { if (now - f.at > RESET) { f.taken = false; f.at = 0; } continue; }
      if (!playing || !G.onLand) continue;
      if (Math.abs(o.x - f.x) < 7) {
        f.taken = true; f.at = now;
        const msg = LOOT[f.k](f.q.bi, { shells: api.shells, floater: api.floater }, OG.lodge);
        if (f.k === 0) api.floater('+' + (8 + 5 * f.q.bi), f.x, o.y - 14, '#ffe28a', 6.4);
        api.toast(msg); api.sfx('perfect'); api.spark(f.x, o.y - 4, 14, '#fff6b0', 30); api.save();
      }
    }
  };
  const blob = (ctx, q, cx, by) => {
    const w = q.w / 2, pal = PAL[q.bi];
    const g = ctx.createLinearGradient(0, by - q.h, 0, by + 16); g.addColorStop(0, pal[0]); g.addColorStop(0.45, pal[1]); g.addColorStop(1, 'rgba(20,30,50,0.85)');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(30,22,10,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(cx - w - 8, by + 1);
    for (let x = -w; x <= w; x += 4) { ctx.lineTo(cx + x, by - hgt(q, q.x + x)); }
    ctx.lineTo(cx + w + 8, by + 1); ctx.lineTo(cx + w - 6, by + 16); ctx.lineTo(cx - w + 6, by + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  const deco = (ctx, q, cx, by, t) => {
    const top = (dx) => by - hgt(q, q.x + dx);
    if (q.wild === 'slide') {   // a snowy peak with a ribbon of slide winding down
      ctx.fillStyle = '#9fb4c8'; ctx.beginPath(); ctx.moveTo(cx - 34, top(-34) + 2); ctx.lineTo(cx + 2, top(0) - 44); ctx.lineTo(cx + 36, top(34) + 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2f8ff'; ctx.beginPath(); ctx.moveTo(cx - 9, top(0) - 32); ctx.lineTo(cx + 2, top(0) - 44); ctx.lineTo(cx + 12, top(0) - 30); ctx.lineTo(cx + 5, top(0) - 34); ctx.lineTo(cx - 2, top(0) - 29); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#46c0ff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + 2, top(0) - 40); ctx.bezierCurveTo(cx - 20, top(0) - 30, cx + 22, top(0) - 20, cx - 6, top(0) - 8); ctx.bezierCurveTo(cx - 16, top(0) - 3, cx - 10, top(0) + 1, cx - 24, top(-24) + 1); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; ctx.stroke();
      return;
    }
    if (q.wild === 'forest') {   // dark pines
      for (const [dx, sc] of [[-34, 0.9], [-18, 1.2], [-2, 1.0], [16, 1.3], [32, 0.85]]) {
        const bx = cx + dx, by2 = top(dx) + 1; ctx.fillStyle = '#4a3420'; ctx.fillRect(bx - 1, by2 - 5, 2, 6);
        ctx.fillStyle = '#1f5a36'; for (let k = 0; k < 3; k++) { const w = (9 - k * 2.2) * sc, yy = by2 - 5 - k * 6 * sc; ctx.beginPath(); ctx.moveTo(bx - w, yy); ctx.lineTo(bx, yy - 9 * sc); ctx.lineTo(bx + w, yy); ctx.closePath(); ctx.fill(); }
      }
      return;
    }
    if (q.bi === 0) { const px = -16; ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + px, top(px)); ctx.quadraticCurveTo(cx + px + 3, top(px) - 12, cx + px + 1.5, top(px) - 22); ctx.stroke(); ctx.strokeStyle = '#3f9a4c'; ctx.lineWidth = 1.3; for (const a of [-2.6, -1.9, -1.2, -0.5]) { ctx.beginPath(); ctx.moveTo(cx + px + 1.5, top(px) - 22); ctx.quadraticCurveTo(cx + px + 1.5 + Math.cos(a) * 7, top(px) - 22 + Math.sin(a) * 6 - 2 + Math.sin(t * 1.4 + a) * 0.6, cx + px + 1.5 + Math.cos(a) * 12, top(px) - 22 + Math.sin(a) * 2 + 7); ctx.stroke(); } }
    else if (q.bi === 1) { ctx.strokeStyle = '#4d8a3a'; ctx.lineWidth = 0.8; for (let k = -5; k <= 5; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 6, top(k * 6)); ctx.quadraticCurveTo(cx + k * 6 + Math.sin(t + k) * 1.5, top(k * 6) - 7, cx + k * 6 + 2 + Math.sin(t * 1.2 + k), top(k * 6) - 11 - (k % 2) * 3); ctx.stroke(); } }
    else if (q.bi === 2) { for (const dx of [-22, -6, 14, 26]) { ctx.fillStyle = ['#ff8fb0', '#ffd0a0', '#fff0d8', '#f7a0d0'][(dx + 22) % 4]; E(ctx, cx + dx, top(dx) - 2, 3, 2.2); ctx.fill(); } }
    else if (q.bi === 3) { ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx + 14, top(14) + 2); ctx.lineTo(cx + 16, top(14) - 22); ctx.stroke(); ctx.fillStyle = '#c4433a'; ctx.beginPath(); ctx.moveTo(cx + 16, top(14) - 22); ctx.lineTo(cx + 27, top(14) - 19 + Math.sin(t * 3) * 1); ctx.lineTo(cx + 16, top(14) - 15); ctx.fill(); }
    else if (q.bi === 4) { for (const dx of [-20, 4, 22]) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx + dx, top(dx) - 4, 0, cx + dx, top(dx) - 4, 10); g.addColorStop(0, 'rgba(120,230,255,0.6)'); g.addColorStop(1, 'rgba(60,160,255,0)'); ctx.fillStyle = g; ctx.fillRect(cx + dx - 10, top(dx) - 14, 20, 20); ctx.restore(); ctx.fillStyle = '#9ff0ff'; ctx.beginPath(); ctx.moveTo(cx + dx - 2, top(dx)); ctx.lineTo(cx + dx, top(dx) - 9); ctx.lineTo(cx + dx + 2, top(dx)); ctx.fill(); } }
    else if (q.bi === 5) { ctx.fillStyle = '#d8d2bd'; ctx.strokeStyle = '#7e765e'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(cx - 19, top(-16) - 16, 7, 18, 1); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(cx + 12, top(18) - 9, 7, 11, 1); ctx.fill(); ctx.stroke(); }
    else { OG.fauna.penguin && OG.fauna.penguin(ctx, cx - 12, top(-12) - 5, 1, t, 0); OG.fauna.penguin && OG.fauna.penguin(ctx, cx + 16, top(16) - 5, -1, t, 2); }
  };
  S.draw = function (ctx, cam, t, G) {
    for (const q of isl) {
      const cx = q.x - cam.x; if (cx < -70 || cx > VW + 70) continue;
      const by = SURF - cam.y; blob(ctx, q, cx, by); deco(ctx, q, cx, by, t);
    }
    for (const f of finds) {
      if (f.taken) continue; const sx = f.x - cam.x; if (sx < -10 || sx > VW + 10) continue;
      const top = SURF - hgt(f.q, f.x) - cam.y, a = 0.55 + 0.35 * Math.sin(t * 4 + f.id);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(sx, top - 3, 0, sx, top - 3, 8); g.addColorStop(0, 'rgba(255,245,170,' + a + ')'); g.addColorStop(1, 'rgba(255,220,100,0)'); ctx.fillStyle = g; ctx.fillRect(sx - 8, top - 11, 16, 16); ctx.restore();
      OG.drawClam(ctx, sx, top - 2 + Math.sin(t * 3 + f.id) * 0.6, 0.55, undefined, true);
    }
  };
  S.map = function (ctx, X, y0) { ctx.fillStyle = '#fff6b0'; for (const q of isl) ctx.fillRect(X(q.x) - 0.7, y0 - 3.4, 1.4, 1.2); };
})();
