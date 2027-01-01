// Art: the layered pixel-art ocean and the otter sprite. Everything is drawn in code.
// The canvas is 320x180; scaling up is done by CSS with crisp pixels.
// Layers, back to front: sky, water, far hills, light rays, mid dunes + kelp + fish,
// seabed + rocks + kelp (play layer), surface waves, foreground kelp, marine snow, depth tint.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});

  const VW = 320, VH = 180, W = 1600, H = 420, SURF = 44, FLOOR = 388;
  const MAXCY = H - VH;
  OG.C = { VW, VH, W, H, SURF, FLOOR, MAXCX: W - VW, MAXCY };

  // ---------- helpers ----------
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (a, n) => ((a % n) + n) % n;
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function hex(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function mix(a, b, t) {
    const A = hex(a), B = hex(b);
    return 'rgb(' + Math.round(lerp(A[0], B[0], t)) + ',' + Math.round(lerp(A[1], B[1], t)) + ',' + Math.round(lerp(A[2], B[2], t)) + ')';
  }
  function disc(ctx, cx, cy, r, col) {
    ctx.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      const hw = Math.round(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
    }
  }

  // Layer scroll offsets. Layers with factor f scroll at f x the camera speed,
  // and all layers line up at the very bottom of the world.
  const camXl = (cam, f) => Math.round(cam.x * f);
  const camYl = (cam, f) => Math.round(MAXCY + (cam.y - MAXCY) * f);
  const rangeOf = (f) => Math.ceil((W - VW) * f + VW) + 40;

  // ---------- terrain ----------
  const floorArr = new Int16Array(W + 1);
  for (let x = 0; x <= W; x++) {
    let y = FLOOR + Math.sin(x * 0.021) * 5 + Math.sin(x * 0.057 + 1.3) * 3;
    if (x < 190) { // gentle beach on the left, where the otter's cove will go
      const t = clamp((x - 40) / 150, 0, 1);
      y = lerp(SURF - 8, y, t * t * (3 - 2 * t));
    }
    floorArr[x] = Math.round(y);
  }
  OG.floorY = (x) => floorArr[clamp(Math.round(x), 0, W)];
  OG.vents = [420, 980, 1320].map((x) => ({ x, y: floorArr[x] }));

  // ---------- colors ----------
  const BAND = 6;
  const bands = [];
  for (let y = SURF + 2; y < H; y += BAND) {
    const t = (y - SURF) / (H - SURF);
    bands.push([y, mix('#46c1e6', '#0a2a52', Math.pow(t, 0.85))]);
  }
  const skyBands = [];
  for (let y = 0; y < SURF + 4; y += 4) skyBands.push([y, mix('#7fcdf2', '#e3f8ff', Math.min(1, y / SURF))]);

  const COL = {
    far: '#154f7a',
    dune: '#1a6388',
    midKelp: { body: '#1d8570', light: '#34a98a', leaf: '#2b9c82' },
    kelp: { body: '#239a55', light: '#56c878', leaf: '#3bb868' },
    grass: { body: '#2fae62', light: '#62d486', leaf: '#62d486' },
    fgKelp: { body: '#0b3a36', light: '#125049', leaf: '#0f4540' },
    sand: '#d9bd82', sandTop: '#ecd9a4', sandDeep: '#c2a56e',
    speck: ['#efdca6', '#b69a63'],
    rock: ['#6b7a8a', '#8d9cad', '#4b5967'],
  };

  // ---------- kelp ----------
  function drawKelp(ctx, bx, by, k, t, cols) {
    const n = k.n, seg = k.seg;
    for (let i = 0; i < n; i++) {
      const y = by - (i + 1) * seg;
      const sway = Math.sin(t * 1.4 + k.ph + i * 0.32) * (0.5 + i * k.amp);
      const x = Math.round(bx + sway);
      const w = i < n * 0.55 ? k.w : Math.max(1, k.w - 1);
      const lx = x - (w >> 1);
      ctx.fillStyle = cols.body; ctx.fillRect(lx, y, w, seg);
      if (w > 1) { ctx.fillStyle = cols.light; ctx.fillRect(lx, y, 1, seg); }
      if (k.leaf && i % 3 === 2) {
        ctx.fillStyle = cols.leaf;
        if (i % 2) { ctx.fillRect(lx + w, y + 1, 3, 2); ctx.fillRect(lx + w + 2, y, 1, 2); }
        else { ctx.fillRect(lx - 3, y + 1, 3, 2); ctx.fillRect(lx - 3, y, 1, 2); }
      }
    }
  }
  function drawKelpList(ctx, list, cx, cy, t, baseFn, cols) {
    for (const k of list) {
      const sx = k.x - cx;
      if (sx < -24 || sx > VW + 24) continue;
      const by = baseFn(k.x) - cy;
      if (by < 0 || by - k.n * k.seg > VH) continue;
      drawKelp(ctx, sx, by, k, t, cols);
    }
  }
  function genKelp(seed, f, count, nMin, nMax, opts) {
    const r = rng(seed), a = [], rg = rangeOf(f);
    for (let i = 0; i < count; i++) {
      a.push(Object.assign({ x: Math.round(r() * rg), n: nMin + Math.floor(r() * (nMax - nMin + 1)), ph: r() * 6.28 }, opts));
    }
    return a;
  }

  const midKelp = genKelp(11, 0.55, 34, 9, 24, { w: 3, seg: 4, amp: 0.16, leaf: true });
  const fgKelp = genKelp(13, 1.35, 9, 26, 40, { w: 5, seg: 5, amp: 0.22, leaf: true });
  const mainKelp = [];
  {
    const r = rng(21);
    for (let c = 0; c < 22; c++) {
      const cx = 230 + r() * (W - 260), cnt = 1 + Math.floor(r() * 3);
      for (let j = 0; j < cnt; j++) {
        mainKelp.push({ x: Math.round(cx + (r() - 0.5) * 16), n: 10 + Math.floor(r() * 18), ph: r() * 6.28, w: 3, seg: 4, amp: 0.18, leaf: true });
      }
    }
  }
  const grass = [];
  {
    const r = rng(22);
    for (let i = 0; i < 90; i++) {
      grass.push({ x: Math.round(60 + r() * (W - 80)), n: 2 + Math.floor(r() * 3), ph: r() * 6.28, w: 1, seg: 3, amp: 0.3, leaf: false });
    }
  }

  // ---------- rocks and sand speckles ----------
  const rocks = [];
  {
    const r = rng(31);
    for (let i = 0; i < 16; i++) rocks.push({ x: Math.round(200 + r() * (W - 240)), a: 7 + Math.floor(r() * 10), h: 5 + Math.floor(r() * 8) });
  }
  const speck = [];
  {
    const r = rng(41);
    for (let i = 0; i < 420; i++) speck.push([Math.floor(r() * W), 3 + Math.floor(r() * 40), r() < 0.5 ? 0 : 1]);
  }
  function drawRock(ctx, cx, baseY, a, h) {
    for (let j = h - 1; j >= 0; j--) {
      const hw = Math.round(a * Math.sqrt(1 - Math.pow((j + 0.5) / h, 2)));
      if (hw < 1) continue;
      const y = baseY - j - 1;
      ctx.fillStyle = COL.rock[0]; ctx.fillRect(cx - hw, y, hw * 2, 1);
      ctx.fillStyle = COL.rock[1]; ctx.fillRect(cx - hw, y, Math.max(1, Math.round(hw * 0.5)), 1);
      ctx.fillStyle = COL.rock[2]; ctx.fillRect(cx + hw - Math.max(1, Math.round(hw * 0.3)), y, Math.max(1, Math.round(hw * 0.3)), 1);
    }
  }

  // ---------- hills / dunes ----------
  const farH = (x) => 46 + 24 * Math.sin(x * 0.011 + 1) + 16 * Math.sin(x * 0.029 + 4) + 8 * Math.sin(x * 0.071);
  const duneH = (x) => 14 + 8 * Math.sin(x * 0.02 + 2) + 5 * Math.sin(x * 0.05);
  function drawHills(ctx, cam, f, baseY, col, hFn, step) {
    const cx = camXl(cam, f), cy = camYl(cam, f);
    ctx.fillStyle = col;
    for (let sx = 0; sx < VW; sx += step) {
      const top = baseY - Math.round(hFn(sx + cx)) - cy;
      if (top < VH) ctx.fillRect(sx, top, step, VH - top);
    }
  }

  // ---------- sky ----------
  const clouds = [[30, 7, 0], [150, 18, 1], [250, 5, 2]];
  function cloud(ctx, x, y) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 6, y, 12, 3); ctx.fillRect(x + 2, y + 3, 22, 3); ctx.fillRect(x, y + 6, 26, 3);
    ctx.fillStyle = '#d3eefb';
    ctx.fillRect(x + 2, y + 9, 22, 1);
  }
  function drawSky(ctx, cam, t) {
    if (cam.iy > SURF + 2) return;
    const oy = -cam.iy;
    const sx = 250 - Math.round(cam.ix * 0.05);
    disc(ctx, sx, 16 + oy, 13, '#f3fbff');
    disc(ctx, sx, 16 + oy, 9, '#fff4b8');
    disc(ctx, sx, 16 + oy, 6, '#fffbe0');
    for (const c of clouds) {
      const x = mod(c[0] + t * (2 + c[2]) - cam.ix * 0.15, VW + 60) - 40;
      cloud(ctx, Math.round(x), c[1] + oy);
    }
  }

  // ---------- light rays, fish, snow ----------
  const rayDefs = [];
  { const r = rng(51); for (let i = 0; i < 6; i++) rayDefs.push({ x: r() * (VW + 160), w: 12 + r() * 20, ph: r() * 6.28 }); }
  function drawRays(ctx, cam, t) {
    const sy0 = SURF - cam.iy, len = 220;
    if (sy0 + len < 0 || sy0 > VH) return;
    for (const r of rayDefs) {
      const x0 = mod(r.x - cam.ix * 0.2, VW + 160) - 100 + Math.sin(t * 0.3 + r.ph) * 6;
      const g = ctx.createLinearGradient(0, sy0, 0, sy0 + len);
      g.addColorStop(0, 'rgba(255,255,255,0.17)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0, sy0); ctx.lineTo(x0 + r.w, sy0);
      ctx.lineTo(x0 + r.w + len * 0.35, sy0 + len); ctx.lineTo(x0 + len * 0.35, sy0 + len);
      ctx.closePath(); ctx.fill();
    }
  }

  const schools = [];
  {
    const r = rng(61);
    for (let s = 0; s < 2; s++) {
      const dir = s ? -1 : 1, by = 110 + r() * 150, bx = r() * 900, sp = 9 + r() * 5, fish = [];
      for (let i = 0; i < 8; i++) fish.push([(r() - 0.5) * 34, (r() - 0.5) * 20, r() * 6.28]);
      schools.push({ dir, by, bx, sp, fish });
    }
  }
  function drawFish(ctx, cam, t) {
    const f = 0.55, cx = camXl(cam, f), cy = camYl(cam, f), R = rangeOf(f) + 60;
    for (const s of schools) {
      for (const p of s.fish) {
        const wx = mod(s.bx + s.dir * s.sp * t + p[0], R) - 30;
        const sx = Math.round(wx - cx), sy = Math.round(s.by + p[1] + Math.sin(t * 1.6 + p[2]) * 2 - cy);
        if (sx < -8 || sx > VW + 8 || sy < -4 || sy > VH + 4) continue;
        const d = s.dir, flick = Math.sin(t * 9 + p[2]) > 0 ? 1 : 0;
        ctx.fillStyle = '#6fb3cf'; ctx.fillRect(sx, sy, 5, 2);
        ctx.fillStyle = '#a9e0f0'; ctx.fillRect(sx + 1, sy + 2, 3, 1);
        ctx.fillStyle = '#6fb3cf'; ctx.fillRect(d > 0 ? sx - 2 : sx + 5, sy - flick + 1, 2, 2 + flick);
        ctx.fillStyle = '#10243a'; ctx.fillRect(d > 0 ? sx + 4 : sx, sy, 1, 1);
      }
    }
  }

  const snow = [];
  { const r = rng(71); for (let i = 0; i < 40; i++) snow.push([r() * VW, r() * VH, 2 + r() * 4, 3 + r() * 5]); }
  function drawSnow(ctx, cam, t) {
    ctx.fillStyle = 'rgba(210,240,255,0.45)';
    for (const p of snow) {
      const x = mod(p[0] - cam.ix * 1.1 + Math.sin(t * 0.5 + p[1]) * 6, VW);
      const y = mod(p[1] - cam.iy * 1.1 + t * p[2] * 0.6, VH);
      ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
    }
  }

  // ---------- render passes ----------
  const art = (OG.art = {});

  art.back = function (ctx, cam, t) {
    ctx.fillStyle = '#e3f8ff';
    ctx.fillRect(0, 0, VW, VH);
    for (const b of skyBands) {
      const sy = b[0] - cam.iy;
      if (sy >= VH || sy + 4 <= 0) continue;
      ctx.fillStyle = b[1]; ctx.fillRect(0, sy, VW, 4);
    }
    drawSky(ctx, cam, t);
    for (const b of bands) {
      const sy = b[0] - cam.iy;
      if (sy >= VH) break;
      if (sy + BAND <= 0) continue;
      ctx.fillStyle = b[1]; ctx.fillRect(0, sy, VW, BAND + 1);
    }
    drawHills(ctx, cam, 0.25, FLOOR + 14, COL.far, farH, 2);
    drawRays(ctx, cam, t);
    drawHills(ctx, cam, 0.55, FLOOR + 8, COL.dune, duneH, 1);
    drawKelpList(ctx, midKelp, camXl(cam, 0.55), camYl(cam, 0.55), t, (x) => FLOOR + 8 - Math.round(duneH(x)), COL.midKelp);
    drawFish(ctx, cam, t);
  };

  art.main = function (ctx, cam, t) {
    const cx = cam.ix, cy = cam.iy;
    // seabed
    for (let sx = 0; sx < VW; sx++) {
      const wx = sx + cx;
      if (wx < 0 || wx > W) continue;
      const sy = floorArr[wx] - cy;
      if (sy >= VH) continue;
      ctx.fillStyle = COL.sandTop; ctx.fillRect(sx, sy, 1, 2);
      ctx.fillStyle = COL.sand; ctx.fillRect(sx, sy + 2, 1, 10);
      ctx.fillStyle = COL.sandDeep; ctx.fillRect(sx, sy + 12, 1, VH);
    }
    for (const s of speck) {
      const sx = s[0] - cx, sy = floorArr[s[0]] + s[1] - cy;
      if (sx < 0 || sx >= VW || sy < 0 || sy >= VH) continue;
      ctx.fillStyle = COL.speck[s[2]]; ctx.fillRect(sx, sy, 1, 1);
    }
    for (const r of rocks) {
      const sx = r.x - cx;
      if (sx < -20 || sx > VW + 20) continue;
      drawRock(ctx, sx, floorArr[r.x] + 2 - cy, r.a, r.h);
    }
    const base = (x) => floorArr[clamp(x, 0, W)] + 2;
    drawKelpList(ctx, grass, cx, cy, t, base, COL.grass);
    drawKelpList(ctx, mainKelp, cx, cy, t, base, COL.kelp);
  };

  art.surface = function (ctx, cam, t) {
    const sy = SURF - cam.iy;
    if (sy < -6 || sy > VH + 2) return;
    for (let sx = 0; sx < VW; sx++) {
      const wx = sx + cam.ix;
      const s = Math.sin(wx * 0.09 + t * 2.2) + Math.sin(wx * 0.23 - t * 1.3) * 0.5;
      const off = s > 0.9 ? -1 : s < -0.6 ? 1 : 0;
      ctx.fillStyle = '#d6f6ff'; ctx.fillRect(sx, sy + off, 1, 1);
      ctx.fillStyle = '#7fd8f2'; ctx.fillRect(sx, sy + off + 1, 1, 2);
    }
  };

  art.front = function (ctx, cam, t) {
    drawKelpList(ctx, fgKelp, camXl(cam, 1.35), camYl(cam, 1.35), t, () => FLOOR + 20, COL.fgKelp);
    drawSnow(ctx, cam, t);
    const depth = clamp((cam.y + VH / 2 - SURF) / (H - SURF), 0, 1);
    ctx.fillStyle = 'rgba(4,16,36,' + (0.38 * depth).toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
  };

  // ---------- otter sprite ----------
  // Built from ellipses, shaded and outlined automatically. Faces right. 34x18, origin at (17,9).
  OG.OTTER_W = 34; OG.OTTER_H = 18;
  OG.makeOtterFrames = function () {
    const PAL = { 1: '#8a5a36', 2: '#bf8f58', 3: '#efdcb4', 4: '#1d1410', 5: '#ffffff', 6: '#3a2114', 7: '#a87548', 8: '#6a4226' };
    const w = OG.OTTER_W, h = OG.OTTER_H, frames = [];
    for (let f = 0; f < 2; f++) {
      const g = [];
      for (let y = 0; y < h; y++) g.push(new Uint8Array(w));
      const ell = (cx, cy, rx, ry, v, only) => {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1 && (!only || g[y][x] === only)) g[y][x] = v;
        }
      };
      const wig = f ? 1 : -1;
      ell(9, 9.5, 5, 3, 1);                       // tail base
      ell(6, 9.5 + wig, 3.5, 2, 1);               // tail middle
      ell(3.6, 9.5 + wig * 1.7, 2.2, 1.2, 1);     // tail tip
      ell(16.5, 9.5, 9.5, 5.6, 1);                // body
      ell(26, 8, 6, 4.6, 1);                      // head
      ell(11, 14.6, 3.4, 1.6, 1);                 // hind paddle
      ell(22, 13.5, 2.4, 1.6, 1);                 // front paw
      ell(23, 3.6, 1.5, 1.3, 1);                  // ear
      ell(17.5, 12, 7, 2.6, 2, 1);                // belly
      ell(28, 9, 4, 3.2, 3, 1);                   // muzzle / face
      ell(27, 6, 3.2, 1.6, 3, 1);                 // pale crown
      // top highlight and bottom shade on brown pixels
      const src = g.map((row) => row.slice());
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (src[y][x] !== 1) continue;
        if (y === 0 || src[y - 1][x] === 0) g[y][x] = 7;
        else if (y === h - 1 || src[y + 1][x] === 0) g[y][x] = 8;
      }
      // eye (with sparkle) and nose
      g[6][28] = 5; g[6][29] = 4; g[7][28] = 4; g[7][29] = 4;
      g[8][31] = 4; g[8][32] = 4; g[9][31] = 4; g[9][32] = 4;
      // outline
      const fill = g.map((row) => row.slice());
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (fill[y][x]) continue;
        if ((x > 0 && fill[y][x - 1]) || (x < w - 1 && fill[y][x + 1]) || (y > 0 && fill[y - 1][x]) || (y < h - 1 && fill[y + 1][x])) g[y][x] = 6;
      }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const cc = c.getContext('2d');
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!g[y][x]) continue;
        cc.fillStyle = PAL[g[y][x]];
        cc.fillRect(x, y, 1, 1);
      }
      frames.push(c);
    }
    return frames;
  };
})();
