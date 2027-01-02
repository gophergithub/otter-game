// World rendering (HD). Everything is drawn in "world units" on a 320x180 view; main.js scales the
// canvas so one unit is several real pixels, so all art here is smooth vector drawing.
// Layers back to front: sky, water, far hills, light rays, mid dunes + kelp + fish,
// seabed (with caustics) + rocks + kelp (play layer), [items/otter drawn by main],
// surface waves, foreground kelp, marine snow, depth tint + vignette.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});

  const VW = 320, VH = 180, W = 16000, H = 1180, SURF = 60, FLOOR = 1148, GH = 700;
  const MAXCY = H - VH;
  OG.C = { VW, VH, W, H, SURF, FLOOR, MAXCX: W - VW, MAXCY };
  const TAU = Math.PI * 2;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (a, n) => ((a % n) + n) % n;
  function rng(seed) {
    let s = seed >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  // Layers with scroll factor f move at f x the camera; all layers line up at the bottom of the world.
  const camXl = (cam, f) => cam.x * f;
  const camYl = (cam, f) => MAXCY + (cam.y - MAXCY) * f;
  const rangeOf = (f) => (W - VW) * f + VW + 40;

  // ---------- biomes and terrain ----------
  // Five zones going right, each with a deeper seabed and a deep trench to dive into. Breath level decides how
  // deep you may dive (main.js): shelf floors are reachable at the level in `need`, trench bottoms one level later.
  const BIOMES = [
    { id: 'shallows', name: 'Sunny Shallows', x0: 170, floor: 135, need: 1, tint: [255, 240, 170, 0.04], sand: [232, 212, 156] },
    { id: 'kelp', name: 'Kelp Forest', x0: 2020, floor: 215, need: 2, tint: [20, 120, 70, 0.17], sand: [196, 192, 136] },
    { id: 'reef', name: 'Coral Reef', x0: 3870, floor: 300, need: 3, tint: [255, 110, 150, 0.08], sand: [240, 226, 196] },
    { id: 'wreck', name: 'Shipwreck Bay', x0: 5720, floor: 405, need: 4, tint: [90, 120, 60, 0.13], sand: [170, 154, 124] },
    { id: 'deep', name: 'Deep Blue', x0: 7570, floor: 490, need: 4, tint: [20, 30, 120, 0.26], sand: [126, 124, 140] },
    { id: 'ruins', name: 'Sunken Ruins', x0: 9600, floor: 430, need: 4, tint: [230, 190, 90, 0.12], sand: [196, 182, 140] },
    { id: 'glacier', name: 'Frosty Bay', x0: 12800, floor: 290, need: 3, tint: [150, 215, 255, 0.16], sand: [214, 226, 238] },
  ];
  const NB = BIOMES.length;
  BIOMES.forEach((bm, i) => { bm.x1 = i < NB - 1 ? BIOMES[i + 1].x0 : W; });
  OG.BIOMES = BIOMES;
  OG.biomeAt = (x) => { for (let i = NB - 1; i >= 0; i--) if (x >= BIOMES[i].x0) return BIOMES[i]; return BIOMES[0]; };
  const smooth = (t) => t * t * (3 - 2 * t);
  function blendAt(x, key) {
    const cs = BIOMES.map((bm) => (bm.x0 + bm.x1) / 2);
    if (x <= cs[0]) return BIOMES[0][key];
    for (let i = 0; i < NB - 1; i++) {
      if (x <= cs[i + 1]) { const t = (x - cs[i]) / (cs[i + 1] - cs[i]); return BIOMES[i][key].map((v, k) => lerp(v, BIOMES[i + 1][key][k], t)); }
    }
    return BIOMES[NB - 1][key];
  }
  const tintAt = (x) => blendAt(x, 'tint');
  const sandAt = (x) => blendAt(x, 'sand');

  // a trench in each biome: flat bottom (half width wb) with sloped walls (width ww) plunging d below the shelf
  const TRENCHES = [
    { id: 'shallows', c: 800, wb: 55, ww: 105, d: 130 },
    { id: 'kelp', c: 2560, wb: 60, ww: 110, d: 140 },
    { id: 'reef', c: 4400, wb: 60, ww: 115, d: 155 },
    { id: 'wreck', c: 6250, wb: 65, ww: 120, d: 155 },
    { id: 'deep', c: 8080, wb: 70, ww: 125, d: 175, ab: { tier: 1, bottom: 835, wb: 26, ww: 44, name: 'Abyss I' } },
    { id: 'ruins', c: 10380, wb: 65, ww: 120, d: 160, ab: { tier: 2, bottom: 985, wb: 26, ww: 44, name: 'Abyss II' } },
    { id: 'glacier', c: 14380, wb: 60, ww: 115, d: 165, ab: { tier: 3, bottom: 1135, wb: 26, ww: 44, name: 'Abyss III' } },
  ];
  OG.TRENCHES = TRENCHES;
  // explorable structures sit on flattened ground (mazes of 3-cell blocks, 16 units per cell); js/struct.js builds them
  const SITES = [
    { id: 'grotto', x0: 1150, cw: 4, ch: 1, bi: 0 }, { id: 'hollow', x0: 3500, cw: 6, ch: 2, bi: 1 }, { id: 'labyrinth', x0: 5385, cw: 5, ch: 4, bi: 2 },
    { id: 'galleon', x0: 7255, cw: 5, ch: 3, bi: 3 }, { id: 'warren', x0: 9060, cw: 9, ch: 4, bi: 4 }, { id: 'temple', x0: 11950, cw: 14, ch: 4, bi: 5 },
    { id: 'palace', x0: 12990, cw: 18, ch: 4, bi: 6 },
  ];
  SITES.forEach((s) => { s.W = 3 * s.cw + 1; s.H = 3 * s.ch + 1; s.x1 = s.x0 + s.W * 16; s.base = BIOMES[s.bi].floor + 3; });
  OG.SITES = SITES;
  const caves = [
    { id: 'tide', x0: 1380, x1: 1700, hp: 56, T: 60, hue: 195, haz: 'puffer', n: 1, name: 'Tide Tunnel' },
    { id: 'kelp', x0: 3100, x1: 3460, hp: 54, T: 70, hue: 150, haz: 'eel', n: 1, name: 'Hidden Cave' },
    { id: 'reef', x0: 4960, x1: 5340, hp: 54, T: 110, hue: 320, haz: 'eel', n: 2, name: 'Crystal Cave' },
    { id: 'wreck', x0: 6820, x1: 7220, hp: 58, T: 90, hue: 45, haz: 'puffer', n: 3, name: 'Ship Hold' },
    { id: 'deep', x0: 8600, x1: 9020, hp: 56, T: 120, hue: 190, haz: 'eel', n: 3, name: 'Glow Cavern' },
    { id: 'ruins', x0: 11480, x1: 11900, hp: 56, T: 110, hue: 45, haz: 'eel', n: 3, name: 'Temple Hall' },
    { id: 'glacier', x0: 15080, x1: 15480, hp: 54, T: 100, hue: 200, haz: 'puffer', n: 3, name: 'Ice Grotto' },
  ];
  OG.caves = caves;
  OG.caveAt = (x) => { for (const c of caves) if (x > c.x0 && x < c.x1) return c; return null; };
  const nearCave = (x) => caves.some((c) => x > c.x0 - 30 && x < c.x1 + 30) || SITES.some((s) => x > s.x0 - 45 && x < s.x1 + 45);
  OG.nearCave = nearCave;
  const nearTrench = (x, pad) => TRENCHES.some((tr) => Math.abs(x - tr.c) < tr.wb + tr.ww + (pad || 0));
  OG.nearTrench = nearTrench;

  const floorArr = new Float32Array(W + 2);
  for (let x = 0; x <= W + 1; x++) {
    let y = BIOMES[0].floor;
    for (let i = 1; i < NB; i++) y = lerp(y, BIOMES[i].floor, smooth(clamp((x - (BIOMES[i].x0 - 120)) / 240, 0, 1)));
    y += Math.sin(x * 0.021) * 5 + Math.sin(x * 0.057 + 1.3) * 3 + Math.sin(x * 0.0061 + 0.7) * 9;
    for (const tr of TRENCHES) { const k = 1 - smooth(clamp((Math.abs(x - tr.c) - tr.wb) / tr.ww, 0, 1)); y += tr.d * k; }
    for (const c of caves) { const e = smooth(clamp(Math.min(x - c.x0, c.x1 - x) / 60, 0, 1)); y += e * (Math.sin(x * 0.045 + c.x0) * 7 + Math.sin(x * 0.013) * 5); }
    for (const s of SITES) { const k = smooth(clamp(Math.min(x - (s.x0 - 40), (s.x1 + 40) - x) / 40, 0, 1)); y = lerp(y, s.base, k); }
    if (x < 190) y = lerp(SURF - 8, y, smooth(clamp((x - 40) / 150, 0, 1))); // beach on the left
    floorArr[x] = y;
  }
  // the abyss shafts: a narrow pit in the bottom of three trenches, each deeper than the last
  for (const tr of TRENCHES) {
    if (!tr.ab) continue;
    tr.ab.d = tr.ab.bottom - floorArr[tr.c];
    for (let x = Math.floor(tr.c - tr.ab.wb - tr.ab.ww); x <= tr.c + tr.ab.wb + tr.ab.ww; x++) floorArr[x] += tr.ab.d * (1 - smooth(clamp((Math.abs(x - tr.c) - tr.ab.wb) / tr.ab.ww, 0, 1)));
  }
  OG.floorY = (x) => {
    x = clamp(x, 0, W);
    const i = Math.floor(x), f = x - i;
    return floorArr[i] * (1 - f) + floorArr[i + 1] * f;
  };
  OG.vents = [700, 1900, 2900, 3700, 4700, 5500, 6500, 7400, 8300, 9200, 9900, 10800, 11700, 12400, 13300, 14100, 14900, 15700].map((x) => ({ x, y: OG.floorY(x) }));

  // ---------- caves: a rock slab with a tunnel underneath (roof bottom = floor - hp, wobbling along the cave) ----------
  const hpAt = (c, x) => c.hp + 6 * Math.sin((x - c.x0) * 0.024 + c.x0);
  const thick = (c, x) => c.T * smooth(clamp(Math.min(x - c.x0, c.x1 - x) / 70, 0, 1));
  const roofB = (c, x) => OG.floorY(x) - hpAt(c, x);
  const slabT = (c, x) => { const th = thick(c, x); return roofB(c, x) - th - (Math.sin(x * 0.31) * 1.4 + Math.sin(x * 0.09 + 1) * 3) * (th / c.T); };
  OG.roofY = (x) => { const c = OG.caveAt(x); return c ? roofB(c, x) : null; };
  OG.slabTop = (x) => { const c = OG.caveAt(x); return c ? slabT(c, x) : null; };
  caves.forEach((c, i) => {
    const r = rng(77 + i), L = c.x1 - c.x0;
    c.tites = Array.from({ length: Math.round(L / 22) }, () => ({ x: c.x0 + 35 + r() * (L - 70), len: 5 + r() * 13, w: 3 + r() * 5 }));
    c.mites = Array.from({ length: Math.round(L / 33) }, () => ({ x: c.x0 + 35 + r() * (L - 70), len: 4 + r() * 10, w: 3 + r() * 5 }));
    c.crystals = Array.from({ length: 9 }, (_, k) => ({ x: c.x0 + 60 + (k + r() * 0.8) * ((L - 100) / 9), roof: r() < 0.4, s: 0.7 + r() * 0.9, hue: c.hue + (r() - 0.5) * 40, ph: r() * TAU }));
  });

  const rocks = [];
  {
    const r = rng(31);
    for (let i = 0; i < 150; i++) {
      const rx = Math.round(200 + r() * (W - 240)); if (nearCave(rx)) continue;
      rocks.push({ x: rx, a: 8 + r() * 11, h: 6 + r() * 9, pts: Array.from({ length: 9 }, () => 0.86 + r() * 0.28), moss: r() < 0.5 });
    }
  }
  OG.rocks = rocks;

  const speck = [];
  {
    const r = rng(41);
    for (let i = 0; i < 3000; i++) speck.push([r() * W, 2 + r() * 46, 0.3 + r() * 0.5, r() < 0.5 ? 0 : 1, r() < 0.12]);
  }

  function traceFloor(ctx, cam) {
    const x0 = Math.floor(cam.x / 3) * 3 - 3;
    ctx.beginPath();
    ctx.moveTo(x0 - cam.x, VH + 12);
    let x = x0;
    for (; x <= cam.x + VW + 6; x += 3) ctx.lineTo(x - cam.x, OG.floorY(x) - cam.y);
    ctx.lineTo(x - 3 - cam.x, VH + 12);
    ctx.closePath();
  }

  // ---------- caustics: a seamless texture of bright wobbly lines ----------
  let causticCanvas = null, causticPat = null;
  function makeCaustics() {
    const n = 256, c = document.createElement('canvas');
    c.width = c.height = n;
    const cx = c.getContext('2d'), id = cx.createImageData(n, n), d = id.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x / n) * TAU, v = (y / n) * TAU;
      const w1 = Math.sin(2 * u + Math.sin(v * 2 + 1) * 1.2);
      const w2 = Math.sin(3 * v + Math.sin(u * 3) * 1.1 + 2);
      const w3 = Math.sin(u + 2 * v + Math.sin(2 * u - v) * 1.4);
      const s = (w1 + w2 + w3) / 3;
      const i = (y * n + x) * 4;
      d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(Math.exp(-s * s * 38) * 255);
    }
    cx.putImageData(id, 0, 0);
    return c;
  }
  function drawCaustics(ctx, cam, t) {
    if (!causticCanvas) causticCanvas = makeCaustics();
    if (!causticPat) causticPat = ctx.createPattern(causticCanvas, 'repeat');
    const fade = clamp(1 - (cam.y + VH * 0.5 - SURF) / (GH - SURF), 0.22, 1);
    ctx.save();
    traceFloor(ctx, cam); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const layers = [{ k: 0.17, dx: 4, dy: 1.5, a: 0.3 }, { k: 0.11, dx: -2.5, dy: 2, a: 0.24 }];
    for (const L of layers) {
      ctx.globalAlpha = L.a * fade;
      const px = -cam.x + t * L.dx, py = -cam.y + t * L.dy;
      ctx.save();
      ctx.translate(px, py); ctx.scale(L.k, L.k);
      ctx.fillStyle = causticPat;
      ctx.fillRect(-px / L.k, -py / L.k, VW / L.k + 2, VH / L.k + 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- kelp (smooth ribbons) ----------
  const COLS = {
    mid: { body: '#1c7f6e', light: '#2fa08a', leaf: '#259480' },
    main: { body: '#21944f', light: '#4bcd7c', leaf: '#38b968' },
    grass: { body: '#2aa35c', light: '#62d88a', leaf: '#4cc878' },
    fg: { body: '#052e2b', light: '#0a443d', leaf: '#073a35' },
  };
  function kelp(ctx, bx, by, len, w, ph, amp, t, cols, leaves) {
    const N = Math.max(5, Math.round(len / 5));
    const P = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const sway = (Math.sin(t * 1.25 + ph + u * 3.4) * 0.6 + Math.sin(t * 0.63 + ph * 1.7 + u * 1.7) * 0.4) * amp * len * u * u * 0.22;
      P.push(bx + sway, by - u * len);
    }
    const wid = (u) => w * (1 - 0.72 * u);
    function ribbon(scale, off, fill) {
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const x = P[i * 2] + off - wid(i / N) * scale * 0.5; i ? ctx.lineTo(x, P[i * 2 + 1]) : ctx.moveTo(x, P[i * 2 + 1]); }
      for (let i = N; i >= 0; i--) ctx.lineTo(P[i * 2] + off + wid(i / N) * scale * 0.5, P[i * 2 + 1]);
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    }
    ribbon(1, 0, cols.body);
    ribbon(0.38, -w * 0.14, cols.light);
    if (leaves) {
      ctx.fillStyle = cols.leaf;
      for (let i = 2; i < N; i += 2) {
        const u = i / N, dir = (i / 2) % 2 ? 1 : -1;
        ctx.beginPath();
        ctx.ellipse(P[i * 2] + dir * (w * 0.4 + 2.4), P[i * 2 + 1] - 0.5, 3.6 * (1 - 0.4 * u), 1.2, dir * -0.55, 0, TAU);
        ctx.fill();
      }
    }
  }
  function kelpList(ctx, list, cx, cy, t, baseFn, cols, leaves) {
    for (const k of list) {
      const sx = k.x - cx;
      if (sx < -26 || sx > VW + 26) continue;
      const by = baseFn(k.x) - cy;
      if (by < 0 || by - k.len > VH) continue;
      kelp(ctx, sx, by, k.len, k.w, k.ph, k.amp, t, cols, leaves);
    }
  }
  function genKelp(seed, f, count, lMin, lMax, w, amp) {
    const r = rng(seed), a = [], rg = rangeOf(f);
    for (let i = 0; i < count; i++) a.push({ x: r() * rg, len: lMin + r() * (lMax - lMin), w, ph: r() * TAU, amp });
    return a;
  }
  const midKelp = genKelp(11, 0.55, 170, 40, 105, 3.2, 1);
  const fgKelp = genKelp(13, 1.35, 44, 110, 200, 8, 0.9);
  const mainKelp = [], grass = [], corals = [], glowPlants = [], jellies = [], props = [], critters = [], airs = [], chests = [];
  const B = (id) => BIOMES.find((bm) => bm.id === id);
  {
    const r = rng(21), fy = OG.floorY;
    const cluster = (x0, x1, count, lMin, lMax) => {
      for (let c = 0; c < count; c++) {
        const cx = x0 + r() * (x1 - x0), n = 1 + Math.floor(r() * 3);
        if (nearCave(cx)) continue;
        for (let j = 0; j < n; j++) mainKelp.push({ x: cx + (r() - 0.5) * 16, len: lMin + r() * (lMax - lMin), w: 3.6, ph: r() * TAU, amp: 1 });
      }
    };
    cluster(200, 2020, 17, 22, 44);        // shallows: low kelp
    cluster(2020, 3870, 58, 70, 140);      // kelp forest: tall, with clearings to swim through
    cluster(3870, 5720, 16, 45, 90);       // a few tall stalks on the reef to hide in
    cluster(5720, 7570, 16, 40, 85);
    cluster(7570, 9560, 14, 50, 110);
    cluster(9650, 12750, 12, 35, 75);      // ruins: a few old kelp stalks among the stones
    const g = rng(22);
    const blades = (x0, x1, n) => { for (let i = 0; i < n; i++) { const x = x0 + g() * (x1 - x0); if (!nearCave(x)) grass.push({ x, len: 8 + g() * 9, w: 1.3, ph: g() * TAU, amp: 2.2 }); } };
    blades(60, 2020, 260); blades(2020, 3870, 110); blades(3870, 5720, 60); blades(5720, 7570, 26); blades(9650, 12750, 50);
    const cr = rng(23);   // coral grows in patches with open sand between
    const coralPatches = (x0, x1, np, big) => {
      for (let p = 0; p < np; p++) {
        const px = x0 + (p + 0.15 + cr() * 0.7) * ((x1 - x0) / np);
        if (nearCave(px) || nearTrench(px, -30)) continue;
        const n = 3 + Math.floor(cr() * 4);
        for (let k = 0; k < n; k++) {
          const kd = cr();
          corals.push({ x: px + (cr() - 0.5) * 80, kind: kd < 0.45 ? 'branch' : kd < 0.72 ? 'dome' : 'fan', s: (0.8 + cr() * 0.9) * (big || 1), hue: [340, 18, 290, 45, 170][Math.floor(cr() * 5)], ph: cr() * TAU });
        }
      }
    };
    coralPatches(3960, 5660, 22); coralPatches(5760, 7500, 5, 0.8); coralPatches(2700, 3000, 2, 0.7);
    const gp = rng(24);
    const glow = (x0, x1, np) => {
      for (let p = 0; p < np; p++) {
        const px = x0 + (p + 0.2 + gp() * 0.6) * ((x1 - x0) / np);
        if (nearCave(px)) continue;
        const n = 2 + Math.floor(gp() * 3);
        for (let k = 0; k < n; k++) glowPlants.push({ x: px + (gp() - 0.5) * 50, len: 14 + gp() * 20, ph: gp() * TAU });
      }
    };
    glow(7640, 9560, 22); glow(4330, 4470, 2); glow(6180, 6320, 2); glow(9700, 12700, 12);
    const jl = (x0, x1, n, yLo) => { for (let i = 0; i < n; i++) { const x = x0 + gp() * (x1 - x0); if (nearCave(x)) continue; const ymax = fy(x) - 40; jellies.push({ x, y: Math.min(yLo + gp() * 150, ymax), ph: gp() * TAU, s: 0.8 + gp() * 0.6, sp: 0.15 + gp() * 0.2 }); } };
    jl(9700, 12700, 16, 300); jl(12850, 15950, 12, 150); jl(7640, 9540, 26, 330); jl(4300, 4500, 4, 330); jl(6150, 6350, 4, 380); jl(5800, 7400, 6, 300);

    // ---- sea-floor decorations, different in every biome ----
    const pr = rng(26);
    const sprinkle = (kind, x0, x1, n, extra) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + pr() * (x1 - x0); if (nearCave(x) || x < 230) continue;
        props.push(Object.assign({ kind, x, s: 0.8 + pr() * 0.6, hue: Math.floor(pr() * 360), ph: pr() * TAU }, extra ? extra(pr) : null));
      }
    };
    const sf = (pr2) => ({ hue: [8, 24, 330, 48, 290][Math.floor(pr2() * 5)] });
    sprinkle('star', 240, 2020, 46, sf); sprinkle('star', 3870, 5720, 30, sf); sprinkle('star', 2020, 3870, 14, sf);
    sprinkle('anemone', 3960, 5660, 34, (q) => ({ hue: [330, 20, 280, 160][Math.floor(q() * 4)] })); sprinkle('anemone', 500, 2000, 10, (q) => ({ hue: [330, 20][Math.floor(q() * 2)] }));
    sprinkle('sponge', 3900, 5700, 26, (q) => ({ hue: [40, 20, 310, 200][Math.floor(q() * 4)] })); sprinkle('sponge', 5730, 7560, 26, (q) => ({ hue: [30, 190, 280][Math.floor(q() * 3)] }));
    sprinkle('sponge', 7580, 9560, 24, (q) => ({ hue: [190, 260, 160][Math.floor(q() * 3)] }));
    [5890, 6560, 7390].forEach((x, i) => props.push({ kind: 'wreck', x, s: [1.15, 0.9, 1.3][i], ph: i, hue: 0 }));
    // sunken ruins: broken columns, arches and three stone otter statues guarding treasure
    sprinkle('pillar', 9650, 12750, 26, (q) => ({ h: 22 + q() * 30 }));
    sprinkle('arch', 9700, 12700, 7);
    [10050, 11150, 12330].forEach((x, i) => props.push({ kind: 'statue', x, s: 1.1, ph: i * 2, hue: 0 }));
    sprinkle('sponge', 9650, 12750, 18, (q) => ({ hue: [40, 180, 300][Math.floor(q() * 3)] }));
    sprinkle('star', 9650, 12750, 14, (q) => ({ hue: [8, 24, 330][Math.floor(q() * 3)] }));
    // frosty bay: ice spires on the seabed
    sprinkle('icespire', 12850, 15950, 44, (q) => ({ h: 14 + q() * 24 }));
    sprinkle('star', 12850, 15950, 16, () => ({ hue: 200 }));

    // ---- swimming critters (ambient; they share the water with you) ----
    const cr2 = rng(27);
    const crit = (kind, x0, x1, y0, y1, n, o) => {
      for (let i = 0; i < n; i++) critters.push(Object.assign({ kind, x0, x1, y: y0 + cr2() * (y1 - y0), sp: 7 + cr2() * 7, ph: cr2(), bob: 0.8 + cr2(), amp: 3 + cr2() * 4, s: 1 }, o || null));
    };
    crit('turtle', 250, 2000, 70, 130, 3, { sp: 6 }); crit('turtle', 2050, 3850, 90, 190, 3, { sp: 6 }); crit('turtle', 3900, 5700, 90, 200, 2, { sp: 7 });
    crit('ray', 3900, 5700, 140, 240, 3, { sp: 10 }); crit('ray', 5750, 7550, 230, 330, 3, { sp: 9 });
    crit('puffer', 3900, 5700, 120, 250, 5, { sp: 6 }); crit('puffer', 5750, 7550, 260, 360, 6, { sp: 5 });
    const SCH = [['#ffd34a', 'shallows', 250, 2000, 70, 150], ['#9fd6ff', 'kelp', 2050, 3850, 90, 200], ['#ffe85a', 'reef', 3900, 5700, 120, 260], ['#ff8fb0', 'reef', 3900, 5700, 150, 280], ['#8fe0d0', 'wreck', 5750, 7550, 240, 380], ['#c7b9ff', 'wreck', 5750, 7550, 260, 400], ['#9fd6ff', 'shallows', 250, 2000, 100, 140], ['#ffffff', 'kelp', 2050, 3850, 150, 260]];
    SCH.forEach((sc, i) => crit('school', sc[2], sc[3], sc[4], sc[5], 2, { col: sc[0], n: 6 + (i % 3) * 2, sp: 12 + cr2() * 9, amp: 6 }));
    crit('lantern', 7600, 9550, 330, 600, 24, { sp: 5 });
    // more life everywhere, and the two new biomes
    crit('turtle', 5750, 7550, 200, 300, 2, { sp: 6 }); crit('turtle', 9650, 12750, 150, 330, 4, { sp: 6 });
    crit('manta', 2050, 3850, 130, 200, 1, { sp: 8 }); crit('manta', 5750, 7550, 260, 360, 2, { sp: 7 }); crit('manta', 7600, 9550, 330, 520, 2, { sp: 7 }); crit('manta', 9650, 12750, 250, 400, 3, { sp: 7 });
    crit('ray', 250, 2000, 90, 130, 2, { sp: 9 }); crit('ray', 9650, 12750, 280, 380, 2, { sp: 9 });
    crit('puffer', 250, 2000, 80, 120, 3, { sp: 5 }); crit('puffer', 9650, 12750, 260, 380, 4, { sp: 5 });
    crit('penguin', 12850, 15950, 70, 200, 14, { sp: 16 }); crit('narwhal', 12850, 15950, 120, 240, 4, { sp: 8 });
    const SCH2 = [['#ffd34a', 9650, 12750, 200, 400], ['#9fd6ff', 9650, 12750, 180, 340], ['#ff8fb0', 9650, 12750, 260, 420], ['#ffffff', 12850, 15950, 90, 250], ['#9fd6ff', 12850, 15950, 120, 260], ['#8fe0d0', 12850, 15950, 150, 280], ['#ffe85a', 250, 2000, 90, 140], ['#ff8fb0', 2050, 3850, 110, 220], ['#c7b9ff', 5750, 7550, 300, 440], ['#ffd34a', 7600, 9550, 360, 520]];
    SCH2.forEach((sc, i) => crit('school', sc[1], sc[2], sc[3], sc[4], 2, { col: sc[0], n: 7 + (i % 3) * 2, sp: 11 + cr2() * 9, amp: 6 }));
    crit('lantern', 12850, 15950, 260, 440, 6, { sp: 4 }); crit('lantern', 9650, 12750, 350, 580, 10, { sp: 5 });
    const octo = (x0, x1, n, hues) => { for (let i = 0; i < n; i++) { const x = x0 + cr2() * (x1 - x0); if (nearCave(x) || nearTrench(x, 10)) continue; critters.push({ kind: 'octopus', x, y: fy(x) + 1, ph: cr2() * TAU, hue: hues[i % hues.length], still: true, s: 0.9 + cr2() * 0.4 }); } };
    octo(3960, 5660, 6, [330, 20, 280]); octo(5760, 7500, 5, [200, 30, 150]); octo(7620, 9500, 4, [260, 190]); octo(9650, 12750, 10, [20, 330, 40, 180]);
    crit('lantern', 4250, 4550, 300, 440, 4, { sp: 4 }); crit('lantern', 6130, 6370, 420, 540, 4, { sp: 4 });
    for (let i = 0; i < 16; i++) {
      const x = 2080 + cr2() * 1720; if (nearCave(x)) continue;
      critters.push({ kind: 'seahorse', x, y: fy(x) - 18 - cr2() * 40, ph: cr2() * TAU, hue: [320, 30, 190, 60][Math.floor(cr2() * 4)], still: true });
    }
    for (let i = 0; i < 16; i++) {
      const x = 260 + cr2() * 1700; if (nearCave(x)) continue;
      critters.push({ kind: 'seahorse', x, y: fy(x) - 14 - cr2() * 20, ph: cr2() * TAU, hue: [50, 20][i % 2], still: true });
    }
    for (let i = 0; i < 16; i++) {   // seahorses sway in the ruins too
      const x = 9700 + cr2() * 3000; if (nearCave(x)) continue;
      critters.push({ kind: 'seahorse', x, y: fy(x) - 16 - cr2() * 40, ph: cr2() * TAU, hue: [50, 190, 320][i % 3], still: true });
    }
    // clownfish pairs hover near reef anemones
    props.filter((q) => q.kind === 'anemone' && q.x > 3900).forEach((q, i) => { if (i % 2 === 0) critters.push({ kind: 'clown', x: q.x, y: fy(q.x) - 16, ph: cr2() * TAU, still: true }); });

    // ---- air bubbles: big bubbles you can breathe from. A few on the shelf, columns in trenches, one in every cave ----
    const ar = rng(28);
    for (let x = 420; x < W - 200; x += 480 + ar() * 260) {
      if (nearCave(x) || nearTrench(x, 20)) continue;
      airs.push({ x, y: clamp(fy(x) - 48 - ar() * 40, SURF + 40, H - 30) });
    }
    TRENCHES.forEach((tr, i) => {
      const bot = fy(tr.c);
      for (let y = SURF + 70, k = 0; y < bot - 24; y += 62, k++) airs.push({ x: tr.c + Math.sin(k * 1.9 + i) * (tr.ab ? 16 : 46), y });
      airs.push({ x: tr.c - tr.wb - tr.ww * 0.55, y: fy(tr.c - tr.wb - tr.ww * 0.55) - 30 });
    });
    caves.forEach((c) => { const x = (c.x0 + c.x1) / 2 + 20; airs.push({ x, y: (roofB(c, x) + fy(x)) / 2 }); });

    // ---- treasure chests: one at the bottom of each trench, one in each shipwreck ----
    TRENCHES.slice(0, 5).forEach((tr, i) => chests.push({ x: tr.c + (i % 2 ? 22 : -22), v: [8, 14, 22, 34, 160][i], open: false }));
    props.filter((q) => q.kind === 'wreck').forEach((q) => chests.push({ x: q.x - 16 * q.s, v: 18, open: false }));
    TRENCHES.slice(5).forEach((tr, i) => chests.push({ x: tr.c + (i % 2 ? 22 : -22), v: [420, 900][i], open: false }));
    props.filter((q) => q.kind === 'statue').forEach((q, i) => chests.push({ x: q.x + 20, v: 36 + i * 4, open: false }));
    chests.forEach((c, i) => { c.id = i; c.y = fy(c.x) - 5; });
  }
  airs.forEach((a, i) => { a.id = i; });
  OG.airs = airs; OG.chests = chests; OG.kelpStalks = mainKelp;

  // ---------- rocks ----------
  function drawRock(ctx, rk, sx, baseY) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(sx + 1, baseY + 0.5, rk.a * 1.05, 1.6, 0, 0, TAU); ctx.fill();
    const P = [];
    for (let k = 0; k <= 8; k++) {
      const ang = Math.PI + (Math.PI * k) / 8;
      P.push(sx + Math.cos(ang) * rk.a * rk.pts[k], baseY + 0.8 + Math.sin(ang) * rk.h * rk.pts[k]);
    }
    ctx.beginPath();
    ctx.moveTo(P[0], baseY + 1);
    for (let k = 0; k < 8; k++) {
      const mx = (P[k * 2] + P[k * 2 + 2]) / 2, my = (P[k * 2 + 1] + P[k * 2 + 3]) / 2;
      ctx.quadraticCurveTo(P[k * 2], P[k * 2 + 1], mx, my);
    }
    ctx.lineTo(P[16], P[17]); ctx.lineTo(P[16], baseY + 1); ctx.closePath();
    const g = ctx.createLinearGradient(sx - rk.a, baseY - rk.h, sx + rk.a, baseY);
    g.addColorStop(0, '#93a3b4'); g.addColorStop(0.55, '#5d6e80'); g.addColorStop(1, '#3a4856');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.35)'; ctx.lineWidth = 0.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(sx - rk.a * 0.3, baseY - rk.h * 0.62, rk.a * 0.35, rk.h * 0.16, -0.4, 0, TAU); ctx.fill();
    if (rk.moss) {
      ctx.fillStyle = 'rgba(64,160,90,0.55)';
      ctx.beginPath(); ctx.ellipse(sx + rk.a * 0.15, baseY - rk.h * 0.85, rk.a * 0.45, rk.h * 0.16, 0.2, 0, TAU); ctx.fill();
    }
  }

  // ---------- reef and deep-sea life ----------
  function branch(ctx, x, y, a, L, w, d, sway) {
    const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
    ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
    if (d > 0) {
      branch(ctx, x2, y2, a - 0.55 + sway, L * 0.7, w * 0.72, d - 1, sway);
      branch(ctx, x2, y2, a + 0.5 + sway, L * 0.7, w * 0.72, d - 1, sway);
      if (d > 1) branch(ctx, x2, y2, a + sway * 0.5, L * 0.62, w * 0.7, d - 1, sway);
    }
  }
  function drawCoral(ctx, c, sx, sy, t) {
    const col = 'hsl(' + c.hue + ',72%,62%)', dark = 'hsl(' + c.hue + ',60%,38%)';
    const sway = Math.sin(t * 0.9 + c.ph) * 0.05;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(c.s, c.s); ctx.lineCap = 'round';
    if (c.kind === 'branch') {
      ctx.strokeStyle = dark; branch(ctx, 0, 1, -Math.PI / 2, 7, 2.3, 2, sway);
      ctx.strokeStyle = col; branch(ctx, 0, 1, -Math.PI / 2, 7, 1.5, 2, sway);
    } else if (c.kind === 'dome') {
      const g = ctx.createRadialGradient(-2, -6, 1, 0, -3, 9);
      g.addColorStop(0, 'hsl(' + c.hue + ',80%,76%)'); g.addColorStop(1, dark);
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 1, 8, 7, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 0.5;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, 1, 8 - i * 1.8, 7 - i * 1.6, 0, Math.PI, TAU); ctx.stroke(); }
    } else {
      ctx.fillStyle = col; ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.moveTo(0, 1); ctx.arc(0, 1, 10, Math.PI * 1.1 + sway, Math.PI * 1.9 + sway); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = dark; ctx.lineWidth = 0.4;
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.15 + i * 0.12) + sway; ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(Math.cos(a) * 10, 1 + Math.sin(a) * 10); ctx.stroke(); }
    }
    ctx.restore();
  }
  function drawGlowPlant(ctx, g, sx, sy, t) {
    const sw = Math.sin(t * 1.1 + g.ph) * 2;
    ctx.strokeStyle = '#1b5d6e'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + sw, sy - g.len * 0.5, sx + sw * 1.4, sy - g.len); ctx.stroke();
    const bx = sx + sw * 1.4, by = sy - g.len, p = 0.7 + 0.3 * Math.sin(t * 2 + g.ph);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(bx, by, 0, bx, by, 11);
    rg.addColorStop(0, 'rgba(120,255,230,' + 0.7 * p + ')'); rg.addColorStop(0.25, 'rgba(60,220,210,' + 0.3 * p + ')'); rg.addColorStop(1, 'rgba(40,160,200,0)');
    ctx.fillStyle = rg; ctx.fillRect(bx - 12, by - 12, 24, 24); ctx.restore();
    ctx.fillStyle = 'rgba(210,255,248,0.95)'; ctx.beginPath(); ctx.arc(bx, by, 1.5, 0, TAU); ctx.fill();
  }
  function drawJelly(ctx, j, cam, t) {
    const x = j.x + Math.sin(t * j.sp + j.ph) * 14 - cam.x, y = j.y + Math.sin(t * 0.8 + j.ph) * 7 - cam.y;
    if (x < -24 || x > VW + 24 || y < -40 || y > VH + 40) return;
    const pulse = 1 + Math.sin(t * 2.2 + j.ph) * 0.08;
    ctx.save(); ctx.translate(x, y); ctx.scale(j.s, j.s); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(150,200,255,0.4)'; ctx.lineWidth = 0.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 2.2, 2);
      for (let k = 1; k <= 6; k++) ctx.lineTo(i * 2.2 + Math.sin(t * 2 + k * 0.9 + i + j.ph) * 1.6, 2 + k * 3.2);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(0, -2, 1, 0, 0, 9);
    g.addColorStop(0, 'rgba(200,245,255,0.7)'); g.addColorStop(1, 'rgba(120,120,255,0.18)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 8 * pulse, 6.5 / pulse, 0, Math.PI, TAU);
    for (let i = 4; i >= -4; i--) ctx.lineTo(i * 2 * pulse, 1.2 + (i % 2 ? 0.8 : 0));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // ---------- hills / dunes ----------
  const farH = (x) => 52 + 26 * Math.sin(x * 0.011 + 1) + 17 * Math.sin(x * 0.029 + 4) + 8 * Math.sin(x * 0.071);
  const duneH = (x) => 16 + 9 * Math.sin(x * 0.02 + 2) + 5 * Math.sin(x * 0.05);
  function drawHills(ctx, cam, f, baseY, hFn, c0, c1, reach) {
    const cx = camXl(cam, f), cy = camYl(cam, f);
    const top = baseY - reach - cy;
    const g = ctx.createLinearGradient(0, top, 0, baseY - cy + 6);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-2, VH + 10);
    for (let sx = -2; sx <= VW + 6; sx += 4) ctx.lineTo(sx, baseY - hFn(sx + cx) - cy);
    ctx.lineTo(VW + 6, VH + 10);
    ctx.closePath(); ctx.fill();
  }

  // ---------- sky ----------
  function puff(ctx, x, y, s) {
    const parts = [[-11, 2, 9, 4.2], [0, -1.5, 12, 6.4], [11, 1, 9.5, 4.8], [-2, 3.2, 17, 3.6]];
    ctx.fillStyle = 'rgba(190,222,242,0.55)';
    for (const p of parts) { ctx.beginPath(); ctx.ellipse(x + p[0] * s, y + (p[1] + 1.6) * s, p[2] * s, p[3] * s, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    for (const p of parts) { ctx.beginPath(); ctx.ellipse(x + p[0] * s, y + p[1] * s, p[2] * s, p[3] * s, 0, 0, TAU); ctx.fill(); }
  }
  const clouds = [[30, 14, 1.0, 2.2], [160, 30, 0.8, 1.6], [270, 10, 1.1, 2.8], [110, 6, 0.6, 1.2], [60, -40, 0.9, 1.8], [230, -75, 1.0, 2.4], [130, -110, 0.7, 1.4], [20, -150, 1.1, 2.0], [250, -185, 0.8, 1.7], [140, -225, 1.0, 2.6], [50, -265, 0.7, 1.2], [270, -300, 0.9, 2.1]];
  function drawSky(ctx, cam, t) {
    const sy = SURF - cam.y;
    const g = ctx.createLinearGradient(0, sy - 340, 0, sy);
    g.addColorStop(0, '#2b63c4'); g.addColorStop(0.55, '#4fb0ea'); g.addColorStop(0.88, '#a9dcf5'); g.addColorStop(1, '#eaf9ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    if (sy < -40) return;
    // sun with glow
    const sx = 250 - cam.x * 0.05, syy = 28 - cam.y;
    const sg = ctx.createRadialGradient(sx, syy, 0, sx, syy, 46);
    sg.addColorStop(0, 'rgba(255,250,210,1)'); sg.addColorStop(0.18, 'rgba(255,245,180,0.85)');
    sg.addColorStop(0.45, 'rgba(255,240,170,0.25)'); sg.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = sg; ctx.fillRect(sx - 50, syy - 50, 100, 100);
    // far island on the horizon
    ctx.fillStyle = 'rgba(120,175,190,0.55)';
    ctx.beginPath(); ctx.moveTo(-2 - cam.x * 0.08 + 150, sy + 1);
    for (let i = 0; i <= 40; i++) { const x = 150 + i * 3 - cam.x * 0.08; ctx.lineTo(x, sy - Math.max(0, Math.sin(i / 40 * Math.PI)) * (9 + 3 * Math.sin(i * 0.9))); }
    ctx.lineTo(150 + 120 - cam.x * 0.08, sy + 1); ctx.closePath(); ctx.fill();
    for (const c of clouds) {
      const x = mod(c[0] + t * c[3] - cam.x * 0.15, VW + 90) - 45;
      puff(ctx, x, c[1] - cam.y, c[2]);
    }
  }

  // ---------- light rays, fish, snow ----------
  const rayDefs = [];
  { const r = rng(51); for (let i = 0; i < 7; i++) rayDefs.push({ x: r() * (VW + 160), w: 10 + r() * 26, ph: r() * TAU, a: 0.09 + r() * 0.08 }); }
  function drawRays(ctx, cam, t) {
    const sy0 = SURF - cam.y, len = 240;
    if (sy0 + len < 0 || sy0 > VH) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const r of rayDefs) {
      const x0 = mod(r.x - cam.x * 0.2, VW + 160) - 100 + Math.sin(t * 0.3 + r.ph) * 7;
      const sh = 0.32 + Math.sin(t * 0.2 + r.ph) * 0.04;
      const g = ctx.createLinearGradient(0, sy0, 0, sy0 + len);
      g.addColorStop(0, 'rgba(210,245,255,' + r.a + ')');
      g.addColorStop(1, 'rgba(210,245,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0, sy0); ctx.lineTo(x0 + r.w, sy0);
      ctx.lineTo(x0 + r.w * 1.6 + len * sh, sy0 + len); ctx.lineTo(x0 + len * sh, sy0 + len);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  const schools = [];
  {
    const r = rng(61);
    for (let s = 0; s < 14; s++) {
      const dir = s % 2 ? -1 : 1, by = 150 + r() * 400, bx = r() * 5400, sp = 9 + r() * 5, fish = [];
      for (let i = 0; i < 9; i++) fish.push([(r() - 0.5) * 40, (r() - 0.5) * 22, r() * TAU]);
      schools.push({ dir, by, bx, sp, fish });
    }
  }
  function drawFish(ctx, cam, t) {
    const f = 0.55, cx = camXl(cam, f), cy = camYl(cam, f), R = rangeOf(f) + 60;
    for (const s of schools) {
      for (const p of s.fish) {
        const x = mod(s.bx + s.dir * s.sp * t + p[0], R) - 30 - cx;
        const y = s.by + p[1] + Math.sin(t * 1.6 + p[2]) * 2 - cy;
        if (x < -10 || x > VW + 10 || y < -6 || y > VH + 6) continue;
        ctx.save(); ctx.translate(x, y); ctx.scale(s.dir, 1);
        const flick = Math.sin(t * 9 + p[2]) * 0.9;
        ctx.fillStyle = '#86c5dc';
        ctx.beginPath(); ctx.moveTo(-2.4, 0); ctx.lineTo(-5.4, -1.8 + flick); ctx.lineTo(-5.4, 1.8 + flick); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 1.45, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#c4ecf7'; ctx.beginPath(); ctx.ellipse(0.2, 0.55, 2.4, 0.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#10243a'; ctx.beginPath(); ctx.arc(1.9, -0.3, 0.38, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
  }

  const snow = [];
  { const r = rng(71); for (let i = 0; i < 60; i++) snow.push([r() * VW, r() * VH, 2 + r() * 4, 0.3 + r() * 0.45]); }
  function drawSnow(ctx, cam, t) {
    ctx.fillStyle = 'rgba(215,242,255,0.5)';
    for (const p of snow) {
      const x = mod(p[0] - cam.x * 1.1 + Math.sin(t * 0.5 + p[1]) * 6, VW);
      const y = mod(p[1] - cam.y * 1.1 + t * p[2] * 0.6, VH);
      ctx.beginPath(); ctx.arc(x, y, p[3], 0, TAU); ctx.fill();
    }
  }

  function drawProps(ctx, cam, t) {
    const F = OG.fauna;
    for (const q of props) {
      const sx = q.x - cam.x, span = q.kind === 'wreck' ? 60 : q.kind === 'arch' ? 50 : 16;
      if (sx < -span || sx > VW + span) continue;
      const fy = OG.floorY(q.x) - cam.y;
      if (q.kind === 'star') F.starfish(ctx, sx, fy + 1, q.hue, q.s);
      else if (q.kind === 'anemone') F.anemone(ctx, sx, fy + 1, q.hue, q.s, t, q.ph);
      else if (q.kind === 'sponge') F.sponge(ctx, sx, fy + 1.5, q.hue, q.s);
      else if (q.kind === 'wreck') F.wreck(ctx, sx, fy, q.s, t);
      else if (F[q.kind]) F[q.kind](ctx, sx, fy + 1, q.s, t, q.ph, q);
    }
  }
  function drawCritters(ctx, cam, t) {
    const F = OG.fauna;
    for (const c of critters) {
      let x, y, dir = 1;
      if (c.still) { x = c.x; y = c.y; } else {
        const span = c.x1 - c.x0, u = (c.ph * span * 2 + t * c.sp) % (span * 2);
        x = u < span ? c.x0 + u : c.x1 - (u - span); dir = u < span ? 1 : -1;
        y = c.y + Math.sin(t * c.bob * 0.6 + c.ph * 9) * c.amp;
      }
      const sx = x - cam.x, sy = y - cam.y;
      if (sx < -70 || sx > VW + 70 || sy < -40 || sy > VH + 40) continue;
      switch (c.kind) {
        case 'turtle': F.turtle(ctx, sx, sy, dir, t, c.ph * 9); break;
        case 'ray': F.ray(ctx, sx, sy, dir, t, c.ph * 9); break;
        case 'puffer': F.puffer(ctx, sx, sy, dir, t, c.ph * 9); break;
        case 'school': F.school(ctx, sx, sy, dir, t, c.col, c.n, c.ph * 9); break;
        case 'lantern': F.lantern(ctx, sx, sy, dir, t, c.ph * 9); break;
        case 'seahorse': F.seahorse(ctx, sx, sy, t, c.ph, c.hue); break;
        case 'octopus': F.octopus(ctx, sx, sy, c.s || 1, t, c.hue, c.ph); break;
        case 'clown': F.clown(ctx, sx + Math.cos(t * 0.8 + c.ph) * 9, sy + Math.sin(t * 1.3 + c.ph) * 3, Math.sin(t * 0.8 + c.ph) > 0 ? -1 : 1, t, c.ph); F.clown(ctx, sx + Math.cos(t * 0.8 + c.ph + 2.4) * 7, sy - 3 + Math.sin(t * 1.1 + c.ph) * 3, Math.sin(t * 0.8 + c.ph + 2.4) > 0 ? -1 : 1, t, c.ph + 2); break;
        default: if (F[c.kind]) F[c.kind](ctx, sx, sy, dir, t, c.ph * 9); break;
      }
    }
  }
  const whales = [{ bx: 600, y: 540, sp: 5, dir: 1, ph: 0 }, { bx: 2200, y: 500, sp: 4, dir: -1, ph: 2 }];
  function drawWhales(ctx, cam, t) {
    const f = 0.35, cx = camXl(cam, f), cy = camYl(cam, f), R = rangeOf(f) + 260;
    for (const w of whales) {
      const x = mod(w.bx + w.dir * w.sp * t, R) - 130 - cx, y = w.y - cy;
      if (x < -90 || x > VW + 90 || y < -40 || y > VH + 40) continue;
      OG.fauna.whale(ctx, x, y, w.dir, t, w.ph);
    }
  }

  // ---------- render passes ----------
  const art = (OG.art = {});

  art.back = function (ctx, cam, t) {
    drawSky(ctx, cam, t);
    const sy = SURF - cam.y;
    if (sy > VH + 30) return;
    const wg = ctx.createLinearGradient(0, sy, 0, GH - cam.y);
    wg.addColorStop(0, '#45c4ea'); wg.addColorStop(0.18, '#2b9fd3'); wg.addColorStop(0.5, '#1370a9');
    wg.addColorStop(0.8, '#0a3f78'); wg.addColorStop(1, '#061f45');
    ctx.fillStyle = wg;
    ctx.fillRect(0, Math.max(0, sy), VW, VH);
    drawHills(ctx, cam, 0.25, FLOOR + 16, farH, '#1a6aa0', '#0d3d6e', 100);
    drawRays(ctx, cam, t);
    drawWhales(ctx, cam, t);
    drawHills(ctx, cam, 0.55, FLOOR + 10, duneH, '#1c7aa0', '#0f4a76', 40);
    kelpList(ctx, midKelp, camXl(cam, 0.55), camYl(cam, 0.55), t, (x) => FLOOR + 10 - duneH(x), COLS.mid, true);
    drawFish(ctx, cam, t);
  };

  art.main = function (ctx, cam, t) {
    const cx = cam.x, cy = cam.y;
    // seabed: sand gradient + bright rim
    traceFloor(ctx, cam);
    const sgx = ctx.createLinearGradient(0, 0, VW, 0);
    [0, 0.5, 1].forEach((u) => { const a = sandAt(cx + VW * u); sgx.addColorStop(u, 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')'); });
    ctx.fillStyle = sgx; ctx.fill();
    const sgy = ctx.createLinearGradient(0, 0, 0, VH);   // the seabed darkens the further down you look
    sgy.addColorStop(0, 'rgba(60,40,20,0)'); sgy.addColorStop(1, 'rgba(40,28,14,0.35)');
    ctx.fillStyle = sgy; ctx.fill();
    // beach sand is lit by the sun, so brighten near the surface
    const bg = ctx.createLinearGradient(0, SURF - 10 - cy, 0, SURF + 70 - cy);
    bg.addColorStop(0, 'rgba(255,246,205,0.55)'); bg.addColorStop(1, 'rgba(255,246,205,0)');
    ctx.fillStyle = bg; ctx.fill();
    ctx.beginPath();
    for (let x = Math.floor(cx / 3) * 3 - 3, first = true; x <= cx + VW + 6; x += 3) {
      const y = OG.floorY(x) - cy; first ? ctx.moveTo(x - cx, y) : ctx.lineTo(x - cx, y); first = false;
    }
    ctx.strokeStyle = 'rgba(255,248,215,0.6)'; ctx.lineWidth = 0.9; ctx.stroke();
    {
      const a0 = tintAt(cam.x), a1 = tintAt(cam.x + VW / 2), a2 = tintAt(cam.x + VW);
      const tg = ctx.createLinearGradient(0, 0, VW, 0);
      [a0, a1, a2].forEach((a, i) => tg.addColorStop(i / 2, 'rgba(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ',' + Math.min(0.55, a[3] * 2.4).toFixed(3) + ')'));
      traceFloor(ctx, cam); ctx.fillStyle = tg; ctx.fill();
    }
    drawCaustics(ctx, cam, t);
    for (const s of speck) {
      const sx = s[0] - cx; if (sx < -1 || sx > VW + 1) continue;
      const sy = OG.floorY(s[0]) + s[1] - cy; if (sy < 0 || sy > VH) continue;
      ctx.fillStyle = s[3] ? 'rgba(255,245,200,0.45)' : 'rgba(110,90,55,0.4)';
      ctx.beginPath(); ctx.arc(sx, sy, s[2], 0, TAU); ctx.fill();
    }
    for (const rk of rocks) {
      const sx = rk.x - cx; if (sx < -30 || sx > VW + 30) continue;
      drawRock(ctx, rk, sx, OG.floorY(rk.x) + 1 - cy);
    }
    const base = (x) => OG.floorY(x) + 1.5;
    for (const c of corals) { const sx = c.x - cx; if (sx < -16 || sx > VW + 16) continue; drawCoral(ctx, c, sx, base(c.x) - cy, t); }
    kelpList(ctx, grass, cx, cy, t, base, COLS.grass, false);
    kelpList(ctx, mainKelp, cx, cy, t, base, COLS.main, true);
    for (const g of glowPlants) { const sx = g.x - cx; if (sx < -16 || sx > VW + 16) continue; drawGlowPlant(ctx, g, sx, base(g.x) - cy, t); }
    for (const j of jellies) drawJelly(ctx, j, cam, t);
    drawProps(ctx, cam, t);
    drawCritters(ctx, cam, t);
  };

  // the home raft (upgrade shop)
  OG.RAFTS = [150, 2100, 3950, 5800, 7650, 9680, 12880]; OG.RAFT_X = 150;
  OG.homeLevel = 1;
  function drawRaft(ctx, cam, t, rx, idx) {
    const lvl = idx === 0 ? OG.homeLevel || 1 : 1, planks = idx === 0 ? 2 + lvl : 3, half = planks * 5.75;
    const sx = rx - cam.x;
    if (sx < -half - 40 || sx > VW + half + 40) return;
    const sy = SURF - cam.y + Math.sin(t * 1.6) * 0.5;
    ctx.save(); ctx.translate(sx, sy);
    for (let i = 0; i < planks; i++) {
      const x = -half + i * 11.5, g = ctx.createLinearGradient(0, -3, 0, 3);
      g.addColorStop(0, '#c99a62'); g.addColorStop(1, '#8a5f34');
      ctx.fillStyle = g; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.roundRect(x, -3.2, 12, 6, 2.6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e6c38d'; ctx.beginPath(); ctx.ellipse(x + 1.8, 0, 1, 2, 0, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#d9c79a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-half, -1); ctx.lineTo(half, -1); ctx.stroke();
    // flag mast at the right end
    const mx = half - 8;
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(mx, -20, 1.6, 17);
    ctx.fillStyle = idx === 0 ? '#ff6f91' : '#ff7a59'; ctx.beginPath(); ctx.moveTo(mx + 1.6, -20); ctx.lineTo(mx + 10.5, -17 + Math.sin(t * 4) * 0.7); ctx.lineTo(mx + 1.6, -14); ctx.closePath(); ctx.fill();
    // little shop sign at the left end
    const lx = -half + 4;
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(lx + 6.6, -9.4, 1.4, 6.4);
    ctx.fillStyle = '#ecdcae'; ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.roundRect(lx, -17, 14, 9.6, 1.6); ctx.fill(); ctx.stroke();
    if (idx === 0 && lvl >= 2) {   // a cosy hut in the middle
      const hx = -4;
      ctx.fillStyle = '#7a5530'; ctx.fillRect(hx - 9, -15, 1.3, 12); ctx.fillRect(hx + 7.8, -15, 1.3, 12);
      ctx.fillStyle = '#d96b4a'; ctx.strokeStyle = '#7a2e1c'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(hx - 12, -14.5); ctx.lineTo(hx, -24); ctx.lineTo(hx + 12, -14.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2a48a'; for (const d of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(hx + d - 2, -14.8); ctx.lineTo(hx + d, -21.6 + Math.abs(d) * 0.4); ctx.lineTo(hx + d + 2, -14.8); ctx.fill(); }
    }
    if (idx === 0 && lvl >= 3) {   // lanterns and bunting
      for (const lx2 of [-half + 1.5, half - 2.5]) {
        ctx.fillStyle = '#6b4a2a'; ctx.fillRect(lx2, -14, 1.2, 11);
        const p = 0.75 + 0.25 * Math.sin(t * 3 + lx2);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(lx2 + 0.6, -15, 0, lx2 + 0.6, -15, 13); rg.addColorStop(0, 'rgba(255,215,120,' + 0.6 * p + ')'); rg.addColorStop(1, 'rgba(255,190,80,0)'); ctx.fillStyle = rg; ctx.fillRect(lx2 - 13, -28, 27, 27); ctx.restore();
        ctx.fillStyle = '#ffe9a6'; ctx.strokeStyle = '#8a5a1e'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.roundRect(lx2 - 1.4, -17, 4.2, 4.2, 1); ctx.fill(); ctx.stroke();
      }
      const cols = ['#ff7a59', '#ffd84a', '#7fd6ff', '#ff8fb0', '#9be58a'];
      for (let i = 0; i < 9; i++) { const u = i / 8, bx = lerp(-half + 2, half - 2, u), by = -14 + Math.sin(u * Math.PI) * 4.2; ctx.fillStyle = cols[i % 5]; ctx.beginPath(); ctx.moveTo(bx - 1.3, by); ctx.lineTo(bx + 1.3, by); ctx.lineTo(bx, by + 2.6); ctx.closePath(); ctx.fill(); }
    }
    ctx.restore();
    OG.drawClam(ctx, sx + lx + 7, sy - 9.6, 0.9, undefined, true);
    OG.drawClam(ctx, sx + lx + 15, sy - 2.2, 0.55, undefined, true);
    OG.drawClam(ctx, sx + lx + 18, sy - 2.2, 0.5, undefined, true);
  }
  art.raft = function (ctx, cam, t) { OG.RAFTS.forEach((rx, i) => drawRaft(ctx, cam, t, rx, i)); };

  art.surface = function (ctx, cam, t) {
    const sy = SURF - cam.y;
    if (sy < -8 || sy > VH + 4) return;
    const wave = (wx) => sy + Math.sin(wx * 0.09 + t * 2.2) * 0.7 + Math.sin(wx * 0.23 - t * 1.3) * 0.4;
    ctx.beginPath();
    ctx.moveTo(0, wave(cam.x));
    for (let x = 2; x <= VW + 2; x += 2) ctx.lineTo(x, wave(x + cam.x));
    ctx.lineTo(VW + 2, sy + 3); ctx.lineTo(0, sy + 3); ctx.closePath();
    ctx.fillStyle = 'rgba(110,205,238,0.5)'; ctx.fill();
    const g = ctx.createLinearGradient(0, sy, 0, sy + 10);
    g.addColorStop(0, 'rgba(225,250,255,0.32)'); g.addColorStop(1, 'rgba(225,250,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, sy, VW, 10);
    ctx.beginPath();
    for (let x = 0; x <= VW + 2; x += 2) { const y = wave(x + cam.x); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = 'rgba(240,253,255,0.95)'; ctx.lineWidth = 0.8; ctx.stroke();
  };

  // dark back wall + the rock slab that forms the cave roof (drawn behind items and the otter)
  function caveXs(c, cam) {
    const xs = Math.max(c.x0, Math.floor(cam.x / 3) * 3 - 3), xe = Math.min(c.x1, cam.x + VW + 6), pts = [];
    for (let x = xs; x < xe; x += 3) pts.push(x);
    pts.push(xe); return pts;
  }
  const caveVisible = (c, cam) => !(c.x1 < cam.x - 20 || c.x0 > cam.x + VW + 20);
  function tunnelPath(ctx, c, cam, pts) {
    ctx.beginPath();
    pts.forEach((x, i) => { const y = roofB(c, x) - 1 - cam.y; i ? ctx.lineTo(x - cam.x, y) : ctx.moveTo(x - cam.x, y); });
    for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i] - cam.x, OG.floorY(pts[i]) + 2 - cam.y);
    ctx.closePath();
  }
  function fadeGrad(ctx, c, cam, rgb, a) {
    const g = ctx.createLinearGradient(c.x0 - cam.x, 0, c.x1 - cam.x, 0);
    g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(0.15, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(0.85, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    return g;
  }
  art.caveBack = function (ctx, cam, t) {
    for (const c of caves) {
      if (!caveVisible(c, cam)) continue;
      const pts = caveXs(c, cam);
      tunnelPath(ctx, c, cam, pts); ctx.fillStyle = fadeGrad(ctx, c, cam, '20,22,46', 0.94); ctx.fill();
      ctx.fillStyle = 'rgba(48,52,84,0.95)';
      for (const m of c.mites) { if (m.x < cam.x - 10 || m.x > cam.x + VW + 10) continue; const fy = OG.floorY(m.x) + 1 - cam.y; ctx.beginPath(); ctx.moveTo(m.x - m.w / 2 - cam.x, fy); ctx.lineTo(m.x - cam.x, fy - m.len); ctx.lineTo(m.x + m.w / 2 - cam.x, fy); ctx.fill(); }
      // rock slab
      const topAvg = roofB(c, (c.x0 + c.x1) / 2) - c.T - 6 - cam.y, botAvg = roofB(c, (c.x0 + c.x1) / 2) - cam.y;
      const sg = ctx.createLinearGradient(0, topAvg, 0, botAvg);
      sg.addColorStop(0, '#64778a'); sg.addColorStop(0.5, '#43526a'); sg.addColorStop(1, '#262d42');
      ctx.beginPath();
      pts.forEach((x, i) => { const y = slabT(c, x) - cam.y; i ? ctx.lineTo(x - cam.x, y) : ctx.moveTo(x - cam.x, y); });
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i] - cam.x, roofB(c, pts[i]) + 1.5 - cam.y);
      ctx.closePath(); ctx.fillStyle = sg; ctx.fill();
      ctx.beginPath(); pts.forEach((x, i) => { const y = slabT(c, x) - cam.y; i ? ctx.lineTo(x - cam.x, y) : ctx.moveTo(x - cam.x, y); });
      ctx.strokeStyle = 'rgba(190,215,235,0.55)'; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.beginPath(); pts.forEach((x, i) => { const y = roofB(c, x) + 1.5 - cam.y; i ? ctx.lineTo(x - cam.x, y) : ctx.moveTo(x - cam.x, y); });
      ctx.strokeStyle = 'rgba(8,10,26,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#2c3349';
      for (const m of c.tites) { if (m.x < cam.x - 10 || m.x > cam.x + VW + 10) continue; const ry = roofB(c, m.x) + 1 - cam.y; ctx.beginPath(); ctx.moveTo(m.x - m.w / 2 - cam.x, ry); ctx.lineTo(m.x - cam.x, ry + m.len); ctx.lineTo(m.x + m.w / 2 - cam.x, ry); ctx.fill(); }
    }
  };
  // shade over the tunnel and glowing crystals to light the way (drawn over everything)
  art.caveFront = function (ctx, cam, t) {
    for (const c of caves) {
      if (!caveVisible(c, cam)) continue;
      const pts = caveXs(c, cam);
      tunnelPath(ctx, c, cam, pts); ctx.fillStyle = fadeGrad(ctx, c, cam, '3,6,24', 0.4); ctx.fill();
      for (const k of c.crystals) {
        const sx = k.x - cam.x; if (sx < -20 || sx > VW + 20) continue;
        const y0 = (k.roof ? roofB(c, k.x) + 1 : OG.floorY(k.x) + 1) - cam.y, dir = k.roof ? 1 : -1, p = 0.75 + 0.25 * Math.sin(t * 1.8 + k.ph);
        ctx.save(); ctx.translate(sx, y0); ctx.scale(k.s, k.s * dir);
        ctx.fillStyle = 'hsl(' + k.hue + ',75%,68%)'; ctx.strokeStyle = 'hsl(' + k.hue + ',60%,85%)'; ctx.lineWidth = 0.4;
        for (const [dx, h, w] of [[-3, -7, 2.2], [0, -11, 2.6], [3.2, -6, 2]]) { ctx.beginPath(); ctx.moveTo(dx - w, 0); ctx.lineTo(dx - w * 0.3, h); ctx.lineTo(dx + w * 0.4, h + 1); ctx.lineTo(dx + w, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gy = y0 + dir * -7 * k.s, rg = ctx.createRadialGradient(sx, gy, 0, sx, gy, 22 * k.s);
        rg.addColorStop(0, 'hsla(' + k.hue + ',90%,65%,' + 0.5 * p + ')'); rg.addColorStop(1, 'hsla(' + k.hue + ',90%,60%,0)');
        ctx.fillStyle = rg; const gr = 22 * k.s; ctx.fillRect(sx - gr, gy - gr, gr * 2, gr * 2); ctx.restore();
      }
    }
  };

  art.front = function (ctx, cam, t) {
    kelpList(ctx, fgKelp, camXl(cam, 1.35), camYl(cam, 1.35), t, () => FLOOR + 34, COLS.fg, true);
    drawSnow(ctx, cam, t);
    const tn = tintAt(cam.x + VW / 2);
    ctx.fillStyle = 'rgba(' + Math.round(tn[0]) + ',' + Math.round(tn[1]) + ',' + Math.round(tn[2]) + ',' + tn[3].toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
    const lim = OG.depthLimit || H, ly = lim - cam.y;
    if (lim < H - 1 && ly < VH + 40) { // water below your breath limit fades to dark
      const hg = ctx.createLinearGradient(0, ly - 36, 0, ly);
      hg.addColorStop(0, 'rgba(6,16,50,0)'); hg.addColorStop(1, 'rgba(6,16,50,0.62)');
      ctx.fillStyle = hg; ctx.fillRect(0, ly - 36, VW, 36);
      ctx.fillStyle = 'rgba(6,16,50,0.62)'; ctx.fillRect(0, ly, VW, VH);
      ctx.strokeStyle = 'rgba(150,200,255,0.25)'; ctx.lineWidth = 0.6;
      ctx.setLineDash([3, 4]); ctx.lineDashOffset = -t * 6;
      ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(VW, ly); ctx.stroke(); ctx.setLineDash([]);
    }
    const depth = clamp((cam.y + VH / 2 - SURF) / (GH - SURF), 0, 1);
    ctx.fillStyle = 'rgba(3,14,34,' + (0.4 * depth).toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.5, VW / 2, VH / 2, VH * 1.15);
    vg.addColorStop(0, 'rgba(0,8,24,0)'); vg.addColorStop(1, 'rgba(0,8,24,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  };
})();
