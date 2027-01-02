// Explorable structures (v0.15): a tidepool grotto, kelp hollow, coral labyrinth, galleon, crystal warren, temple and ice palace.
// Each is a generated maze (1 tile = 16 units, passages 2 tiles wide) with a way in at the top, levers that open gates,
// big air bubbles, chests at the dead ends, veins to chisel and stinging anemones. They get bigger and trickier with depth.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const { SURF, VW, VH } = OG.C;
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = (OG.struct = {});
  const T = 16;
  const rng = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  const hash = (a, b) => { const k = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return k - Math.floor(k); };

  // per-site settings: gates, braid share (extra loops, only where there are no gates), chest size, theme
  const CFG = {
    grotto: { name: 'Tidepool Grotto', theme: 'rock', gates: 0, braid: 0.2, chest: 24, anem: 0.0, ent: 1 },
    hollow: { name: 'Kelp Hollow', theme: 'kelp', gates: 0, braid: 0.12, chest: 44, anem: 0.05, ent: 2 },
    labyrinth: { name: 'Coral Labyrinth', theme: 'coral', gates: 1, braid: 0, chest: 85, anem: 0.1, ent: 1 },
    galleon: { name: 'The Galleon', theme: 'hull', gates: 1, braid: 0, chest: 130, anem: 0.08, ent: 3 },
    warren: { name: 'Crystal Warren', theme: 'crystal', gates: 2, braid: 0, chest: 210, anem: 0.12, ent: 4 },
    temple: { name: 'Sunken Temple', theme: 'temple', gates: 2, braid: 0, chest: 300, anem: 0.1, ent: 6 },
    palace: { name: 'Ice Palace', theme: 'ice', gates: 3, braid: 0, chest: 480, anem: 0.12, ent: 8 },
  };
  const TH = {
    rock: { base: '#5f6e70', dark: '#46555b', lite: '#97a8a5', back: 'rgba(2,14,24,0.42)' },
    kelp: { base: '#3e5a35', dark: '#2b4228', lite: '#6f9a4c', back: 'rgba(4,24,14,0.46)' },
    coral: { base: '#d66a88', dark: '#a84466', lite: '#ffb0c0', back: 'rgba(40,6,24,0.4)' },
    hull: { base: '#7b5631', dark: '#573a1e', lite: '#b4864f', back: 'rgba(16,8,2,0.5)' },
    crystal: { base: '#4b3f8e', dark: '#33296a', lite: '#b59cff', back: 'rgba(8,4,34,0.52)' },
    temple: { base: '#b7aa85', dark: '#8d8160', lite: '#e7dcb8', back: 'rgba(22,16,4,0.5)' },
    ice: { base: '#a2d3ec', dark: '#74afd0', lite: '#eafaff', back: 'rgba(4,30,58,0.4)' },
  };

  const sites = OG.SITES.map((s0) => {
    const cfg = CFG[s0.id], r = rng(7000 + s0.x0), s = Object.assign({}, s0, cfg);
    const cw = s.cw, ch = s.ch, W = s.W, H = s.H;
    s.top = s.base - H * T;
    const tile = new Uint8Array(W * H).fill(1), gateAt = new Int8Array(W * H).fill(-1);
    const carveCell = (i, j) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) tile[(3 * j + 1 + b) * W + 3 * i + 1 + a] = 0; };
    const conn = (i, j, k, l) => {   // tiles between two neighbouring cells
      const out = [];
      if (l === j) for (let b = 0; b < 2; b++) out.push([3 * Math.min(i, k) + 3, 3 * j + 1 + b]);
      else for (let a = 0; a < 2; a++) out.push([3 * i + 1 + a, 3 * Math.min(j, l) + 3]);
      return out;
    };
    const idx = (i, j) => j * cw + i;
    const adj = Array.from({ length: cw * ch }, () => []);
    const link = (a, b) => { adj[a].push(b); adj[b].push(a); };
    // depth-first maze from the entrance
    const ent = Math.min(cw - 1, s.ent), seen = new Uint8Array(cw * ch), stack = [[ent, 0]]; seen[idx(ent, 0)] = 1;
    while (stack.length) {
      const [i, j] = stack[stack.length - 1], nb = [];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = i + dx, b = j + dy; if (a >= 0 && b >= 0 && a < cw && b < ch && !seen[idx(a, b)]) nb.push([a, b]); });
      if (!nb.length) { stack.pop(); continue; }
      const [a, b] = nb[Math.floor(r() * nb.length)]; seen[idx(a, b)] = 1; link(idx(i, j), idx(a, b)); stack.push([a, b]);
    }
    if (s.braid) for (let i = 0; i < cw; i++) for (let j = 0; j < ch; j++) {
      [[1, 0], [0, 1]].forEach(([dx, dy]) => { const a = i + dx, b = j + dy; if (a < cw && b < ch && !adj[idx(i, j)].includes(idx(a, b)) && r() < s.braid) link(idx(i, j), idx(a, b)); });
    }
    for (let i = 0; i < cw; i++) for (let j = 0; j < ch; j++) carveCell(i, j);
    for (let c = 0; c < cw * ch; c++) adj[c].forEach((d) => { if (d > c) { const i = c % cw, j = (c / cw) | 0, k = d % cw, l = (d / cw) | 0; conn(i, j, k, l).forEach(([x, y]) => { tile[y * W + x] = 0; }); } });
    tile[0 * W + 3 * ent + 1] = 0; tile[0 * W + 3 * ent + 2] = 0;   // the way in, from the open water above
    // distances and the solution path to the farthest cell
    const dist = new Int16Array(cw * ch).fill(-1), par = new Int16Array(cw * ch).fill(-1), q = [idx(ent, 0)]; dist[q[0]] = 0;
    for (let h = 0; h < q.length; h++) adj[q[h]].forEach((n) => { if (dist[n] < 0) { dist[n] = dist[q[h]] + 1; par[n] = q[h]; q.push(n); } });
    let goal = q[q.length - 1]; const path = []; for (let c = goal; c >= 0; c = par[c]) path.unshift(c);
    // gates on the solution path, each with a lever in the part you can already reach
    s.gates = []; s.levers = [];
    for (let k = 0; k < cfg.gates; k++) {
      const e = Math.max(1, Math.min(path.length - 1, Math.round(path.length * (k + 1) / (cfg.gates + 1))));
      const a = path[e - 1], b = path[e], i = a % cw, j = (a / cw) | 0, ii = b % cw, jj = (b / cw) | 0;
      const tiles = conn(i, j, ii, jj); tiles.forEach(([x, y]) => { tile[y * W + x] = 2; gateAt[y * W + x] = k; });
      s.gates.push({ tiles, open: false, a, b });
    }
    for (let k = 0; k < cfg.gates; k++) {
      // region reachable with gates < k open and gates >= k shut
      const shut = new Set(); for (let m = k; m < cfg.gates; m++) { shut.add(s.gates[m].a + ',' + s.gates[m].b); shut.add(s.gates[m].b + ',' + s.gates[m].a); }
      const reg = [idx(ent, 0)], inR = new Set(reg), dd = { [reg[0]]: 0 };
      for (let h = 0; h < reg.length; h++) adj[reg[h]].forEach((n) => { if (!shut.has(reg[h] + ',' + n) && !inR.has(n)) { inR.add(n); dd[n] = dd[reg[h]] + 1; reg.push(n); } });
      const used = s.levers.map((l) => l.cell);
      let best = -1, bc = reg[reg.length - 1];
      reg.forEach((c) => { if (c === goal || used.includes(c) || c === idx(ent, 0)) return; const sc = dd[c] + (adj[c].length === 1 ? 3 : 0) + r(); if (sc > best) { best = sc; bc = c; } });
      s.levers.push({ gate: k, cell: bc, x: s.x0 + (3 * (bc % cw) + 2) * T, y: s.top + (3 * ((bc / cw) | 0) + 3) * T - 4, pulled: false });
    }
    s.tile = tile; s.gateAt = gateAt; s.goal = goal; s.dist = dist; s.adj = adj;
    const cpos = (c) => [s.x0 + (3 * (c % cw) + 2) * T, s.top + (3 * ((c / cw) | 0) + 3) * T];   // bottom-centre of a maze cell
    // treasure, air, veins, anemones
    const taken = new Set([goal, idx(ent, 0), ...s.levers.map((l) => l.cell)]);
    const dead = []; for (let c = 0; c < cw * ch; c++) if (adj[c].length === 1 && !taken.has(c)) dead.push(c);
    dead.sort((a, b) => dist[b] - dist[a]);
    const addChest = (c, v) => { const [x, y] = cpos(c); OG.chests.push({ x, y: y - 5, v, open: false, id: OG.chests.length, site: s.id }); taken.add(c); };
    const [gx, gy] = cpos(goal);
    OG.chests.push({ x: gx, y: gy - 5, v: cfg.chest, open: false, id: OG.chests.length, site: s.id });
    dead.slice(0, Math.max(1, Math.round(Math.sqrt(cw * ch) / 2))).forEach((c) => addChest(c, Math.round(cfg.chest * 0.3)));
    const lodge = OG.lodge && OG.lodge.nodes, mats = OG.lodge && OG.lodge.MATS;
    dead.filter((c) => !taken.has(c)).slice(0, 1 + (s.bi > 1 ? 1 : 0) + (s.bi > 3 ? 1 : 0)).forEach((c) => {
      const [x, y] = cpos(c); taken.add(c);
      if (lodge && mats) { const bi = Math.min(s.bi, 6); lodge.push({ id: lodge.length, x, y: y - 8, mat: mats[bi].id, bi, vein: true, n: 2 + (s.bi >> 1), taken: false, at: 0, ph: r() * TAU, crack: 0, site: s.id }); }
    });
    s.anem = []; s.airs = [];
    for (let c = 0; c < cw * ch; c++) {
      const [x, y] = cpos(c), i = c % cw, j = (c / cw) | 0;
      if (((i * 3 + j * 5) % 7 === 2 || c === goal) && c !== idx(ent, 0)) { const a = { x, y: y - 22, id: OG.airs.length }; OG.airs.push(a); s.airs.push(a); }
      if (!taken.has(c) && c !== idx(ent, 0) && hash(c, s.x0) < cfg.anem * 2.2 && adj[c].length >= 1) s.anem.push({ x: x + (hash(c, 3) < 0.5 ? -9 : 9), y: y - 2, ph: hash(c, 9) * TAU });
    }
    // an air bubble right at the mouth so nobody gets stuck short of breath
    { const [x, y] = cpos(idx(ent, 0)); const a = { x, y: y - 20, id: OG.airs.length }; OG.airs.push(a); s.airs.push(a); }
    return s;
  });
  S.sites = sites;
  // chests placed elsewhere that landed inside a structure get moved to its doorstep
  OG.chests.forEach((c) => { if (c.site) return; const s = sites.find((q) => c.x > q.x0 - 14 && c.x < q.x1 + 14); if (s) { c.x = s.x1 + 34; c.y = OG.floorY(c.x) - 5; } });
  S.at = (x) => sites.find((s) => x > s.x0 - 30 && x < s.x1 + 30) || null;

  const solidAt = (s, gx, gy) => {
    if (gx < 0 || gx >= s.W || gy < 0) return false;
    if (gy >= s.H) return true;
    const t = s.tile[gy * s.W + gx];
    return t === 1 || (t === 2 && !s.gates[s.gateAt[gy * s.W + gx]].open);
  };
  S.collide = function (o) {
    const hx = 7, hy = 4.5;
    for (const s of sites) {
      if (o.x < s.x0 - 20 || o.x > s.x1 + 20 || o.y < s.top - 20 || o.y > s.base + 10) continue;
      for (let pass = 0; pass < 2; pass++) {
        const gx0 = Math.floor((o.x - hx - s.x0) / T), gx1 = Math.floor((o.x + hx - s.x0) / T), gy0 = Math.floor((o.y - hy - s.top) / T), gy1 = Math.floor((o.y + hy - s.top) / T);
        for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
          if (!solidAt(s, gx, gy)) continue;
          const l = s.x0 + gx * T, rr = l + T, tp = s.top + gy * T, bt = tp + T;
          const px = o.x < (l + rr) / 2 ? l - (o.x + hx) : rr - (o.x - hx), py = o.y < (tp + bt) / 2 ? tp - (o.y + hy) : bt - (o.y - hy);
          if (o.x + hx <= l || o.x - hx >= rr || o.y + hy <= tp || o.y - hy >= bt) continue;
          if (Math.abs(px) <= Math.abs(py)) { o.x += px; if (o.vx * px < 0) o.vx = 0; } else { o.y += py; if (o.vy * py < 0) o.vy = 0; }
        }
      }
    }
  };

  // ---------- levers ----------
  S.nearest = function (o) {
    for (const s of sites) for (const l of s.levers) { if (!l.pulled && Math.abs(o.x - l.x) < 15 && Math.abs(o.y - l.y) < 16) return { kind: 'lodge', what: 'lever', lever: l, site: s, x: l.x, y: l.y - 18 }; }
    return null;
  };
  S.act = function (n, api, G) {
    const l = n.lever, g = n.site.gates[l.gate]; l.pulled = true; g.open = true;
    api.sfx('chest'); api.rumble(0.3, 0.5, 220); api.toast('Clunk! A gate opened somewhere...'); api.save();
  };
  S.update = function (dt, o, G, api, playing) {
    S.t = (S.t || 0) + dt;
    if (!playing) return;
    for (const s of sites) {
      if (o.x > s.x0 && o.x < s.x1 && o.y > s.top - 10 && o.y < s.base) {
        if (!s.seen) { s.seen = true; G.banner = { name: s.name, sub: s.gates.length ? 'Find the levers to open the gates' : 'Explore inside!' }; G.bannerT = 3.4; G.bannerAt = G.t; api.save(); }
        for (const a of s.anem) if (Math.abs(o.x - a.x) < 11 && Math.abs(o.y - a.y) < 11) OG.danger.hit(0.18, 'anemone', api, o, a.x);
      }
    }
  };
  // the deeper structures are dark inside: only your lantern and glowlight jelly show the way
  S.front = function (ctx, cam, t, G, o) {
    for (const s of sites) {
      if (s.bi < 4) continue;
      const k = clamp(Math.min(o.x - (s.x0 - 25), (s.x1 + 25) - o.x, o.y - (s.top - 30), (s.base + 6) - o.y) / 30, 0, 1); if (k <= 0) continue;
      const dark = [0.62, 0.74, 0.85][s.bi - 4] * k, R = OG.lodge.glowR() * 1.15, sx = o.x - cam.x, sy = o.y - cam.y;
      const g = ctx.createRadialGradient(sx, sy, R * 0.25, sx, sy, R * 1.25); g.addColorStop(0, 'rgba(1,3,14,0)'); g.addColorStop(1, 'rgba(1,3,14,' + dark + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    }
  };
  S.dump = () => sites.map((s) => ({ g: s.gates.map((g) => (g.open ? 1 : 0)).join(''), s: s.seen ? 1 : 0 }));
  S.load = (a) => {
    if (!Array.isArray(a)) return;
    sites.forEach((s, i) => { const d = a[i]; if (!d) return; s.seen = !!d.s; s.gates.forEach((g, k) => { g.open = d.g && d.g[k] === '1'; }); s.levers.forEach((l) => { l.pulled = s.gates[l.gate].open; }); });
  };

  // ---------- drawing ----------
  const deco = (ctx, th, s, sx, sy, gx, gy, t, h) => {
    const x = sx + 8;
    if (th === 'kelp') { ctx.strokeStyle = '#5c8f3a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x, sy); ctx.quadraticCurveTo(x + Math.sin(t * 1.5 + gx) * 3, sy - 7, x + Math.sin(t * 1.5 + gx + 1) * 4, sy - 12 - h * 6); ctx.stroke(); }
    else if (th === 'coral') { ctx.fillStyle = h < 0.5 ? '#ff8fae' : '#ffd070'; ctx.beginPath(); ctx.arc(x - 3, sy - 2, 2.6, 0, TAU); ctx.arc(x + 2, sy - 3.5, 3.2, 0, TAU); ctx.fill(); }
    else if (th === 'crystal') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(190,160,255,0.75)'; ctx.beginPath(); ctx.moveTo(x - 3, sy); ctx.lineTo(x, sy - 6 - h * 6); ctx.lineTo(x + 3, sy); ctx.fill(); ctx.restore(); }
    else if (th === 'ice') { ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.moveTo(x - 3, sy); ctx.lineTo(x - 1, sy - 5 - h * 5); ctx.lineTo(x + 3, sy); ctx.fill(); }
    else if (th === 'temple') { if (h > 0.6) { ctx.fillStyle = '#6f9a52'; ctx.fillRect(x - 4, sy - 2, 8, 2); } }
  };
  S.draw = function (ctx, cam, t, G) {
    for (const s of sites) {
      if (s.x1 < cam.x - 20 || s.x0 > cam.x + VW + 20) continue;
      const th = TH[s.theme], X0 = s.x0 - cam.x, Y0 = s.top - cam.y;
      ctx.fillStyle = th.back; ctx.fillRect(X0, Y0, s.W * T, s.H * T);
      const gA = Math.max(0, Math.floor((cam.x - s.x0) / T)), gB = Math.min(s.W - 1, Math.floor((cam.x + VW - s.x0) / T));
      const gC = Math.max(0, Math.floor((cam.y - s.top) / T)), gD = Math.min(s.H - 1, Math.floor((cam.y + VH - s.top) / T));
      for (let gy = gC; gy <= gD; gy++) for (let gx = gA; gx <= gB; gx++) {
        const v = s.tile[gy * s.W + gx]; if (v === 0) continue;
        const sx = X0 + gx * T, sy = Y0 + gy * T, h = hash(gx + s.x0, gy);
        if (v === 2) {   // gate bars
          const open = s.gates[s.gateAt[gy * s.W + gx]].open;
          ctx.globalAlpha = open ? 0.18 : 1; ctx.fillStyle = '#39424d'; ctx.fillRect(sx, sy, T, T);
          ctx.fillStyle = open ? '#7ad69a' : '#c9a23c'; for (let b = 1; b < 4; b++) ctx.fillRect(sx + b * 4 - 1, sy, 2, T);
          ctx.globalAlpha = 1; continue;
        }
        ctx.fillStyle = h < 0.3 ? th.dark : th.base; ctx.fillRect(sx, sy, T + 0.4, T + 0.4);
        if (s.theme === 'hull') { ctx.fillStyle = th.dark; ctx.fillRect(sx, sy + 5, T, 1); ctx.fillRect(sx, sy + 11, T, 1); if (h > 0.8) { ctx.fillStyle = '#2a1a0c'; ctx.beginPath(); ctx.arc(sx + 8, sy + 8, 2.6, 0, TAU); ctx.fill(); ctx.strokeStyle = '#d2a85c'; ctx.lineWidth = 0.8; ctx.stroke(); } }
        else if (s.theme === 'temple') { ctx.fillStyle = th.dark; ctx.fillRect(sx, sy + 15, T, 1); ctx.fillRect(sx + ((gy & 1) ? 4 : 11), sy, 1, T); }
        else if (h > 0.55) { ctx.fillStyle = th.lite; ctx.globalAlpha = 0.18; ctx.fillRect(sx + h * 6, sy + 3 + h * 5, 5, 2); ctx.globalAlpha = 1; }
        const up = gy > 0 && s.tile[(gy - 1) * s.W + gx] !== 1, dn = gy < s.H - 1 && s.tile[(gy + 1) * s.W + gx] !== 1;
        const lf = gx > 0 && s.tile[gy * s.W + gx - 1] !== 1, rt = gx < s.W - 1 && s.tile[gy * s.W + gx + 1] !== 1;
        ctx.fillStyle = th.lite; if (up) ctx.fillRect(sx, sy, T, 1.4); if (lf) ctx.fillRect(sx, sy, 1, T); 
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; if (dn) ctx.fillRect(sx, sy + T - 1.4, T, 1.4); if (rt) ctx.fillRect(sx + T - 1, sy, 1, T);
        if (up && h > 0.35) deco(ctx, s.theme, s, sx, sy, gx, gy, t, h);
      }
      if (s.theme === 'hull') {   // mast, crow's nest and tattered sail on top of the hull
        const mx = X0 + s.W * T * 0.6;
        ctx.fillStyle = '#4a3119'; ctx.fillRect(mx - 2, Y0 - 60, 4, 60); ctx.fillRect(mx - 22, Y0 - 50, 44, 3);
        ctx.fillStyle = 'rgba(230,220,190,0.8)'; ctx.beginPath(); ctx.moveTo(mx - 20, Y0 - 47); ctx.lineTo(mx + 20, Y0 - 47); ctx.lineTo(mx + 15 + Math.sin(t * 1.3) * 3, Y0 - 16); ctx.lineTo(mx - 16, Y0 - 20); ctx.fill();
        ctx.fillStyle = '#4a3119'; ctx.fillRect(mx - 7, Y0 - 66, 14, 6);
      }
      for (const l of s.levers) {   // levers
        const sx = l.x - cam.x, sy = l.y - cam.y;
        ctx.fillStyle = '#39424d'; ctx.fillRect(sx - 6, sy + 1, 12, 3);
        ctx.strokeStyle = l.pulled ? '#7ad69a' : '#e0b84a'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy + 1); ctx.lineTo(sx + (l.pulled ? 7 : -7), sy - 9); ctx.stroke();
        ctx.fillStyle = l.pulled ? '#a8ffc8' : '#ff6a5a'; ctx.beginPath(); ctx.arc(sx + (l.pulled ? 7 : -7), sy - 9, 2.2, 0, TAU); ctx.fill();
      }
      for (const a of s.anem) {   // stinging anemones
        const sx = a.x - cam.x, sy = a.y - cam.y;
        for (let k = -2; k <= 2; k++) { ctx.strokeStyle = k & 1 ? '#ff5a9a' : '#ff8fc0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx + k * 1.6, sy + 3); ctx.quadraticCurveTo(sx + k * 3 + Math.sin(t * 2.4 + a.ph + k) * 1.5, sy - 3, sx + k * 3.6 + Math.sin(t * 2 + a.ph + k) * 2, sy - 7); ctx.stroke(); }
        ctx.fillStyle = '#ffd0e4'; ctx.beginPath(); ctx.arc(sx, sy + 3, 2, 0, TAU); ctx.fill();
      }
    }
  };
})();
