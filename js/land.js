// Land (v0.20): every shore islet has a path inland. Walk a little island: shake trees for Timber, tap golden resin for Amber,
// dig Moss from mossy rocks, forage berries, pet the critters and find the chest at the far end.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const { SURF, VW, VH } = OG.C;
  const A = (OG.land = {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rngS = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const H = () => OG.hud._h;
  const WD = 780, GY = 138;
  const RESET = { tree: 25, bush: 20, rock: 25, amber: 40, chest: 30, crit: 6 };   // minutes of play
  const PAL = [
    { name: 'Sunny Cove', sky: ['#8fd8ff', '#e8f6ff'], far: '#a8d8c0', mid: '#6fb07a', grass: '#8fcf62', dirt: '#b89b5e', leaf: ['#4fae52', '#2f8040'], trunk: '#8a6238', berry: '#ff6a7a', tree: 'palm' },
    { name: 'Kelp Woods', sky: ['#7ac0a8', '#cfe9d0'], far: '#5a9a7a', mid: '#2f7a52', grass: '#4a9a4a', dirt: '#6a5a3a', leaf: ['#2f8a4a', '#1a5a32'], trunk: '#5a4028', berry: '#b04aff', tree: 'oak' },
    { name: 'Blossom Meadow', sky: ['#ffc8e0', '#fff0f6'], far: '#e8a8c0', mid: '#c880a0', grass: '#9ad77a', dirt: '#b08a6a', leaf: ['#ff9ec4', '#e0609a'], trunk: '#7a5038', berry: '#ffd24a', tree: 'blossom' },
    { name: 'Driftwood Grove', sky: ['#c8b890', '#f0e6cc'], far: '#8a8a60', mid: '#5f6e3a', grass: '#7a9a46', dirt: '#6a4a2c', leaf: ['#4a6a2a', '#2f4a1a'], trunk: '#6a4a2a', berry: '#ff8a3a', tree: 'pine' },
    { name: 'Glowcap Hollow', sky: ['#0a0f2e', '#1c2a5a'], far: '#1a2a5a', mid: '#12304a', grass: '#1f5a5a', dirt: '#1a2a3a', leaf: ['#3ae0c0', '#1a9a90'], trunk: '#3a4a6a', berry: '#8affd0', tree: 'shroom' },
    { name: 'Old Stone Grove', sky: ['#f2d890', '#fff4d0'], far: '#c8b070', mid: '#a88a48', grass: '#b9b060', dirt: '#8a7448', leaf: ['#9a9a3a', '#6a7a2a'], trunk: '#7a5a30', berry: '#e0505a', tree: 'acacia' },
    { name: 'Frost Pines', sky: ['#9ac8ee', '#eef8ff'], far: '#b8d4e8', mid: '#8ab0cc', grass: '#eef6ff', dirt: '#b8cede', leaf: ['#3a7a6a', '#245a50'], trunk: '#5a4a3a', berry: '#5ab0ff', tree: 'snowpine' },
  ];
  A.PAL = PAL;
  A.st = {};   // bi -> { idx: playMs taken }
  A.seen = {};
  A.S = null;
  const isl = () => OG.shore.islets;
  const tk = (bi) => A.st[bi] || (A.st[bi] = {});
  A.dump = () => ({ t: A.st, s: A.seen, w: OG.wilds.dump() });
  A.load = (d) => { if (!d) return; try { OG.wilds.load(d.w); } catch (_) {} for (const k in (d.t || {})) { const o = {}; for (const i in d.t[k]) if (typeof d.t[k][i] === 'number') o[i] = d.t[k][i]; A.st[k] = o; } A.seen = d.s || {}; };
  A.active = (G) => !!(G.room && G.room.indexOf('l:') === 0);
  // v0.25/0.26: the Slide Mountain and Deep Forest doors stand on top of the rock slabs of the Tide Tunnel and Hidden Cave
  const WILD = [{ id: 'slide', cave: 0, name: 'Slide Mountain' }, { id: 'forest', cave: 1, name: 'Deep Forest' }];
  const doorOf = (w) => {
    if (w.x !== undefined) return w;
    const c = OG.caves[w.cave]; let bx = (c.x0 + c.x1) / 2, by = 1e9;
    for (let x = c.x0 + 6; x <= c.x1 - 6; x += 2) { const y = OG.slabTop(x); if (y !== null && y >= SURF + 6 && y < by) { by = y; bx = x; } }
    if (by > 1e8) { bx = c.x0 + 20; by = SURF + 10; }
    w.x = bx; w.y = by; return w;
  };
  A.doors = () => WILD.map(doorOf);
  A.exitX = (id) => { const k = id.slice(2), w = WILD.find((z) => z.id === k); return w ? doorOf(w).x : isl().find((z) => String(z.bi) === k).x; };
  A.exitY = (id) => { const w = WILD.find((z) => z.id === id.slice(2)); return w ? doorOf(w).y - 9 : undefined; };

  // ---------- the path on the islet ----------
  A.nearest = function (o, G) {
    for (const w of A.doors()) if (Math.abs(o.x - w.x) < 20 && Math.abs(o.y - (w.y - 8)) < 26) return { kind: 'lodge', what: 'enter-land', bi: w.id, x: w.x, y: w.y - 24 };
    if (!G.onLand) return null;
    for (const q of isl()) if (Math.abs(o.x - (q.x + 2)) < 16) return { kind: 'lodge', what: 'enter-land', bi: q.wild || q.bi, x: q.x + 2, y: SURF - q.h - 20 };
    return null;
  };
  A.draw = function (ctx, cam, t, G) {
    for (const w of A.doors()) {
      const sx = w.x - cam.x; if (sx < -40 || sx > VW + 40) continue;
      const sy = w.y - cam.y; ctx.save(); ctx.translate(sx, sy);
      ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-9, -16); ctx.moveTo(9, 2); ctx.lineTo(9, -16); ctx.stroke();
      ctx.fillStyle = w.id === 'slide' ? '#cfeaff' : '#2f7a44'; ctx.strokeStyle = '#4a3218'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.roundRect(-11, -26, 22, 12, 3); ctx.fill(); ctx.stroke();
      if (w.id === 'slide') { ctx.fillStyle = '#9fb4c8'; ctx.beginPath(); ctx.moveTo(-7, -15); ctx.lineTo(0, -24); ctx.lineTo(7, -15); ctx.fill(); ctx.strokeStyle = '#2aa0ff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -23); ctx.quadraticCurveTo(-5, -20, 1, -18); ctx.quadraticCurveTo(5, -16.5, -2, -15); ctx.stroke(); }
      else { ctx.fillStyle = '#0f3a22'; for (const dx of [-5, 4]) { ctx.beginPath(); ctx.moveTo(dx - 4, -15); ctx.lineTo(dx, -24); ctx.lineTo(dx + 4, -15); ctx.fill(); } }
      if (!A.seen[w.id]) { const b = Math.sin(t * 3) * 1.2; ctx.fillStyle = 'rgba(255,245,170,0.95)'; ctx.beginPath(); ctx.arc(0, -34 + b, 3.6, 0, TAU); ctx.fill(); H().text(ctx, '!', 0, -33.8 + b, 5.4, '#a06a10', 'center'); }
      ctx.restore();
    }
    for (const q of isl()) {
      const sx = q.x + 2 - cam.x; if (sx < -30 || sx > VW + 30) continue;
      const by = SURF - cam.y - q.h + 1;
      ctx.save(); ctx.translate(sx, by);
      ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -13); ctx.stroke();
      ctx.fillStyle = '#c9a26a'; ctx.strokeStyle = '#4a3218'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(5, -14); ctx.lineTo(9, -11.2); ctx.lineTo(5, -8.4); ctx.lineTo(-8, -8.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#3a2610'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-5, -11.2); ctx.lineTo(3, -11.2); ctx.moveTo(1, -13); ctx.lineTo(3, -11.2); ctx.lineTo(1, -9.4); ctx.stroke();
      if (!A.seen[q.wild || q.bi]) { const b = Math.sin(t * 3) * 1.2; ctx.fillStyle = 'rgba(255,245,170,0.95)'; ctx.beginPath(); ctx.arc(0, -22 + b, 3.6, 0, TAU); ctx.fill(); H().text(ctx, '!', 0, -21.8 + b, 5.4, '#a06a10', 'center'); }
      ctx.restore();
    }
  };

  // ---------- an island ----------
  const build = (bi) => {
    const r = rngS(bi * 977 + 13), P = PAL[bi], items = []; let x = 86 + r() * 20;
    const crit = (ty, hx) => items.push({ k: 'crit', ty, x: hx, hx, vx: 0, face: 1, ph: r() * TAU, pause: 0 });
    while (x < WD - 110) {
      const q = r(); let k = q < 0.44 ? 'tree' : q < 0.66 ? 'bush' : q < 0.84 ? 'rock' : null;
      if (k) items.push({ k, x, s: 0.8 + r() * 0.5, v: Math.floor(r() * 3) });
      x += 40 + r() * 40;
    }
    // one resin tree around the middle
    let bm = null, bd = 1e9; items.forEach((it) => { if (it.k === 'tree') { const d = Math.abs(it.x - WD * 0.55); if (d < bd) { bd = d; bm = it; } } });
    if (bm) { bm.k = 'amber'; bm.s = 1.15; }
    items.push({ k: 'chest', x: WD - 52, s: 1 });
    const ct = ['bunny', 'squirrel', 'moth', 'penguin'][bi === 6 ? 3 : bi === 4 ? 2 : bi === 1 || bi === 3 ? 1 : 0];
    for (let i = 0; i < 3; i++) crit(ct, 150 + i * 200 + r() * 60);
    items.push({ k: 'exit', x: 30 });
    items.sort((a, b) => a.x - b.x); items.forEach((it, i) => { it.i = i; it.hits = 0; it.shake = 0; });
    return items;
  };
  A.begin = function (bi) {
    A.seen[bi] = 1;
    if (typeof bi === 'string') { A.S = null; OG.wilds.begin(bi); return; }
    OG.wilds.S = null;
    A.S = { bi, items: build(bi), P: { x: 44, face: 1, vx: 0, ph: 0, mv: false }, fl: [], pt: [], t: 0, msgT: 0 };
  };
  const ready = (S, it) => { const v = tk(S.bi)[it.i]; return v === undefined || OG.playMs - v >= (RESET[it.k] || 25) * 60000; };
  const mark = (S, it) => { tk(S.bi)[it.i] = OG.playMs; };
  const add = (id, n) => { const L = OG.lodge, a = Math.min(n, 24 - L.mats[id]); if (a > 0) L.mats[id] += a; return a; };
  const nameOf = (id) => OG.lodge.MATS.find((m) => m.id === id).name;
  const fl = (S, x, y, s, c) => S.fl.push({ x, y, s, c, t: 1.1 });
  const burst = (S, x, y, col, n) => { for (let i = 0; i < n; i++) S.pt.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, t: 0.7 + Math.random() * 0.4, c: col }); };

  function nearThing(S) {
    let b = null, bd = 18;
    for (const it of S.items) {
      const d = Math.abs(it.x - S.P.x); if (d >= bd) continue;
      if (it.k === 'exit') { b = { it, label: 'Beach' }; bd = d; continue; }
      if (it.k === 'crit') { b = { it, label: 'Pet' }; bd = d; continue; }
      const rd = ready(S, it);
      b = { it, label: it.k === 'tree' ? (rd ? 'Shake' : 'Bare') : it.k === 'bush' ? (rd ? 'Forage' : 'Picked') : it.k === 'rock' ? (rd ? 'Dig moss' : 'Dug') : it.k === 'amber' ? (rd ? 'Tap resin' : 'Dry') : rd ? 'Open' : 'Empty' }; bd = d;
    }
    return b;
  }
  function act(S, n, G, api) {
    const it = n.it, bi = S.bi, r = Math.random, base = GY - 10;
    if (it.k === 'exit') { OG.rooms.leave(); return; }
    if (it.k === 'crit') {
      it.pause = 1.4; it.face = S.P.x < it.x ? -1 : 1; fl(S, it.x, GY - 22, '\u2665', '#ff8fb0'); api.sfx('pup');
      const v = tk(bi)['c' + it.i];
      if (v === undefined || OG.playMs - v >= RESET.crit * 60000) { if (r() < 0.4) { tk(bi)['c' + it.i] = OG.playMs; const s = 2 + bi; G.shells += s; fl(S, it.x, GY - 34, '+' + s, '#ffe28a'); api.sfx('collect'); api.save(); } }
      return;
    }
    if (!ready(S, it)) { api.sfx('ui'); return; }
    if (it.k === 'tree') {
      it.shake = 0.6; mark(S, it); api.sfx('thud'); burst(S, it.x, GY - 44, PAL[bi].leaf[0], 10);
      const n = 1 + (r() < 0.5 ? 1 : 0), a = add('timber', n);
      fl(S, it.x, GY - 50, a ? '+' + a + ' Timber' : 'Timber full', '#fff4c0');
      if (r() < 0.3) { const f = 0.08; G.belly = Math.min(1, G.belly + f); fl(S, it.x + 10, GY - 40, 'Yum, fruit!', '#ffb0c0'); }
      if (r() < 0.1) { const s = 3 + bi * 2; G.shells += s; fl(S, it.x - 10, GY - 38, '+' + s, '#ffe28a'); }
      api.save();
    } else if (it.k === 'bush') {
      it.shake = 0.4; mark(S, it); api.sfx('eat'); burst(S, it.x, GY - 12, PAL[bi].berry, 8);
      G.belly = Math.min(1, G.belly + 0.14); const s = 1 + (r() < 0.5 ? 1 : 0); G.shells += s; fl(S, it.x, GY - 26, 'Berries! +' + s, '#ffb0c0'); api.save();
    } else if (it.k === 'rock') {
      it.shake = 0.3; mark(S, it); api.sfx('thud'); burst(S, it.x, GY - 8, '#7fc85a', 8);
      const a = add('moss', 1 + (r() < 0.5 ? 1 : 0)); fl(S, it.x, GY - 22, a ? '+' + a + ' Moss' : 'Moss full', '#cfffb0'); api.save();
    } else if (it.k === 'amber') {
      it.hits++; it.shake = 0.3; api.sfx('thud'); burst(S, it.x + 4, GY - 30, '#ffc24a', 5); fl(S, it.x, GY - 64, it.hits < 3 ? 'Tap ' + it.hits + '/3' : '', '#ffd870');
      if (it.hits >= 3) { it.hits = 0; mark(S, it); const a = add('amber', 1 + (bi >= 4 && r() < 0.5 ? 1 : 0)); fl(S, it.x, GY - 68, a ? '+' + a + ' Amber' : 'Amber full', '#ffd24a'); api.sfx('perfect'); burst(S, it.x, GY - 30, '#ffe070', 14); api.save(); }
    } else if (it.k === 'chest') {
      mark(S, it); api.sfx('chest'); burst(S, it.x, GY - 16, '#ffd24a', 14);
      const s = 14 + 6 * bi; G.shells += s; const got = ['+' + s + ' shells'];
      const a1 = add(OG.lodge.MATS[bi].id, 2), a2 = add('timber', 1); if (a1) got.push('+' + a1 + ' ' + OG.lodge.MATS[bi].name); if (a2) got.push('+1 Timber');
      api.toast('Island chest! ' + got.join(', ')); api.save();
    }
  }

  // ---------- update ----------
  A.update = function (dt, inp, G, api) {
    if (OG.wilds.S) { OG.wilds.update(dt, inp, G, api); return; }
    const S = A.S; if (!S) return; const P = S.P;
    S.t += dt; G.rnear = null; G.actDim = false; G.throwLabel = 'Beach';
    const boost = inp.boost, sp = 46 * (1 + 0.12 * (G.up.speed - 1)) * (boost ? 1.7 : 1);
    P.vx += (inp.x * sp - P.vx) * Math.min(1, dt * 9); P.x = clamp(P.x + P.vx * dt, 14, WD - 14);
    if (Math.abs(inp.x) > 0.15) P.face = inp.x > 0 ? 1 : -1; P.mv = Math.abs(P.vx) > 6; P.ph += dt * (P.mv ? 3 + Math.abs(P.vx) * 0.09 : 1.2);
    const n = nearThing(S); G.actLabel = n ? n.label : 'Walk'; G.actDim = !n;
    if (inp.actionPressed) { inp.actionPressed = false; if (n) act(S, n, G, api); }
    if (inp.throwPressed) { inp.throwPressed = false; OG.rooms.leave(); }
    for (const it of S.items) {
      if (it.shake > 0) it.shake -= dt;
      if (it.k === 'crit') {
        it.ph += dt * 5; if (it.pause > 0) { it.pause -= dt; it.vx = 0; continue; }
        if (Math.random() < dt * 0.5) it.vx = (Math.random() < 0.3 ? 0 : (Math.random() - 0.5) * 34);
        if (it.x < it.hx - 70) it.vx = Math.abs(it.vx) || 14; if (it.x > it.hx + 70) it.vx = -Math.abs(it.vx) || -14;
        it.x += it.vx * dt; if (Math.abs(it.vx) > 2) it.face = it.vx > 0 ? 1 : -1;
      }
    }
    S.fl.forEach((f) => { f.t -= dt; f.y -= 12 * dt; }); S.fl = S.fl.filter((f) => f.t > 0);
    S.pt.forEach((p) => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; }); S.pt = S.pt.filter((p) => p.t > 0);
  };

  // ---------- drawing ----------
  const tree = (ctx, it, P, t, rd) => {
    const s = it.s, sw = it.shake > 0 ? Math.sin(it.shake * 40) * it.shake * 6 : Math.sin(t * 1.2 + it.x) * 0.6;
    ctx.save(); ctx.scale(s, s); const ty = P.tree;
    const crown = (cx, cy, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx + sw, cy, rx, ry, 0, 0, TAU); ctx.fill(); };
    ctx.fillStyle = P.trunk; ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.5;
    if (ty === 'palm') {
      ctx.strokeStyle = P.trunk; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -24, 4 + sw * 0.4, -46); ctx.stroke();
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55; ctx.strokeStyle = rd ? P.leaf[i % 2] : '#9a9a5a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(4 + sw * 0.4, -46); ctx.quadraticCurveTo(4 + Math.cos(a) * 14 + sw, -46 + Math.sin(a) * 10 - 4, 4 + Math.cos(a) * 24 + sw, -46 + Math.sin(a) * 6 + 10); ctx.stroke(); }
    } else if (ty === 'pine' || ty === 'snowpine') {
      ctx.fillRect(-2.4, -14, 4.8, 14); for (let i = 0; i < 4; i++) { ctx.fillStyle = rd ? P.leaf[i % 2] : '#8a8a60'; const w = 17 - i * 3.4, y = -10 - i * 11; ctx.beginPath(); ctx.moveTo(-w + sw * 0.3, y); ctx.lineTo(sw + (i === 3 ? 0 : 0), y - 16); ctx.lineTo(w + sw * 0.3, y); ctx.closePath(); ctx.fill(); if (ty === 'snowpine') { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(-w * 0.6 + sw * 0.3, y - 6); ctx.lineTo(sw, y - 16); ctx.lineTo(w * 0.6 + sw * 0.3, y - 6); ctx.closePath(); ctx.fill(); } }
    } else if (ty === 'shroom') {
      ctx.fillStyle = '#b8d8e0'; ctx.fillRect(-3, -30, 6, 30);
      ctx.fillStyle = rd ? P.leaf[0] : '#4a6a7a'; ctx.beginPath(); ctx.ellipse(sw, -34, 22, 13, 0, Math.PI, TAU); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; { const ga = rd ? 0.4 + 0.12 * Math.sin(t * 2 + it.x) : 0.08, gg = ctx.createRadialGradient(sw, -32, 2, sw, -32, 34); gg.addColorStop(0, 'rgba(120,255,220,' + ga + ')'); gg.addColorStop(1, 'rgba(120,255,220,0)'); ctx.fillStyle = gg; ctx.fillRect(sw - 36, -70, 72, 72); } ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (const d of [[-10, -38], [2, -43], [11, -37]]) { ctx.beginPath(); ctx.arc(d[0] + sw, d[1], 1.8, 0, TAU); ctx.fill(); }
    } else if (ty === 'acacia') {
      ctx.strokeStyle = P.trunk; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-3, -22, 4, -36); ctx.stroke(); ctx.beginPath(); ctx.moveTo(1, -26); ctx.lineTo(-12, -38); ctx.stroke();
      crown(4, -40, 24, 7, rd ? P.leaf[0] : '#8a8a60'); crown(-12, -41, 12, 5, rd ? P.leaf[1] : '#7a7a50');
    } else {
      ctx.fillRect(-3, -26, 6, 26); if (ty === 'blossom') { ctx.strokeStyle = P.trunk; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(-9, -30); ctx.moveTo(0, -20); ctx.lineTo(9, -32); ctx.stroke(); }
      crown(0, -38, 20, 16, rd ? P.leaf[1] : '#a89088'); crown(-8, -42, 13, 11, rd ? P.leaf[0] : '#b8a098'); crown(9, -40, 12, 10, rd ? P.leaf[0] : '#b8a098');
      if (rd && ty === 'oak') { ctx.fillStyle = P.berry; for (const d of [[-8, -36], [6, -44], [10, -34]]) { ctx.beginPath(); ctx.arc(d[0] + sw, d[1], 1.6, 0, TAU); ctx.fill(); } }
    }
    ctx.restore();
  };
  const bush = (ctx, it, P, t, rd) => {
    const sw = it.shake > 0 ? Math.sin(it.shake * 40) * 1.6 : 0; ctx.save(); ctx.scale(it.s, it.s);
    ctx.fillStyle = P.leaf[1]; ctx.beginPath(); ctx.ellipse(sw, -7, 13, 8, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = P.leaf[0]; ctx.beginPath(); ctx.ellipse(-4 + sw, -9, 8, 6, 0, Math.PI, TAU); ctx.fill();
    if (rd) { ctx.fillStyle = P.berry; for (const d of [[-6, -8], [2, -11], [7, -7], [-1, -6]]) { ctx.beginPath(); ctx.arc(d[0] + sw, d[1], 1.7, 0, TAU); ctx.fill(); } }
    ctx.restore();
  };
  const rock = (ctx, it, P, t, rd) => {
    ctx.save(); ctx.scale(it.s, it.s); ctx.fillStyle = '#8a8a90'; ctx.strokeStyle = '#4a4a52'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.quadraticCurveTo(-10, -11, -1, -12); ctx.quadraticCurveTo(10, -11, 12, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (rd) { ctx.fillStyle = '#6fc04a'; ctx.beginPath(); ctx.ellipse(-2, -11, 8, 3.4, 0, Math.PI, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, -5, 3, 4, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#9ade6a'; ctx.lineWidth = 0.7; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 2.4 - 2, -12); ctx.lineTo(i * 2.4 - 2, -15); ctx.stroke(); } }
    ctx.restore();
  };
  const amberTree = (ctx, it, P, t, rd) => {
    tree(ctx, it, { tree: 'oak', trunk: '#8a5a20', leaf: ['#e0a830', '#b87a1a'], berry: '#ffd24a' }, t, rd);
    if (rd) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.5 + 0.3 * Math.sin(t * 3); const g = ctx.createRadialGradient(4, -14, 0, 4, -14, 12); g.addColorStop(0, 'rgba(255,200,70,' + a + ')'); g.addColorStop(1, 'rgba(255,160,40,0)'); ctx.fillStyle = g; ctx.fillRect(-10, -28, 28, 28); ctx.restore(); ctx.fillStyle = '#ffc24a'; ctx.beginPath(); ctx.ellipse(4, -14 + it.hits, 2.2, 3.6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#a06a10'; ctx.lineWidth = 0.5; ctx.stroke(); }
  };
  const chest = (ctx, it, P, t, rd) => {
    ctx.fillStyle = '#8a5a2a'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.roundRect(-11, -12, 22, 12, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = rd ? '#a8743a' : '#6a4a28'; ctx.beginPath(); ctx.roundRect(-11, -18, 22, 7, [5, 5, 0, 0]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(-1.6, -13, 3.2, 4.4); if (rd) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,230,120,' + (0.25 + 0.15 * Math.sin(t * 4)) + ')'; ctx.beginPath(); ctx.arc(0, -10, 16, 0, TAU); ctx.fill(); ctx.restore(); }
  };
  const critter = (ctx, it, t) => {
    ctx.save(); ctx.scale(it.face, 1); const hop = Math.abs(it.vx) > 2 ? Math.abs(Math.sin(it.ph)) * 3 : 0; ctx.translate(0, -hop);
    if (it.ty === 'bunny') { ctx.fillStyle = '#f0e6da'; ctx.beginPath(); ctx.ellipse(0, -5, 6, 4.4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(5, -8, 3.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(4.4, -13, 1.2, 3.4, 0.2, 0, TAU); ctx.ellipse(6.4, -13, 1.2, 3.4, 0.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-6, -6, 1.8, 0, TAU); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(6, -9, 1, 1); }
    else if (it.ty === 'squirrel') { ctx.fillStyle = '#b8743a'; ctx.beginPath(); ctx.ellipse(0, -5, 5, 4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(5, -8, 3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(-6, -10, 3.4, 7, -0.3, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8c090'; ctx.beginPath(); ctx.ellipse(1, -4, 3, 2.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(6, -9, 1, 1); }
    else if (it.ty === 'moth') { const f = Math.sin(t * 16 + it.ph) * 3; ctx.translate(0, -16 + Math.sin(t * 2 + it.ph) * 3); ctx.save(); ctx.globalCompositeOperation = 'lighter'; { const mg = ctx.createRadialGradient(0, 0, 0, 0, 0, 10); mg.addColorStop(0, 'rgba(140,255,220,0.5)'); mg.addColorStop(1, 'rgba(140,255,220,0)'); ctx.fillStyle = mg; ctx.fillRect(-10, -10, 20, 20); } ctx.restore(); ctx.fillStyle = '#c8fff0'; ctx.beginPath(); ctx.ellipse(-3, -1, 3, 1.5 + Math.abs(f) * 0.3, -0.3, 0, TAU); ctx.ellipse(3, -1, 3, 1.5 + Math.abs(f) * 0.3, 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a5a5a'; ctx.fillRect(-0.8, -3, 1.6, 6); }
    else { ctx.fillStyle = '#1c2a3a'; ctx.beginPath(); ctx.ellipse(0, -7, 5, 7.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.ellipse(1, -6, 3.2, 5.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.moveTo(4, -10); ctx.lineTo(8, -9); ctx.lineTo(4, -8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(2.4, -12, 1.2, 1.2); }
    ctx.restore();
  };
  const signboard = (ctx) => { ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20); ctx.stroke(); ctx.fillStyle = '#c9a26a'; ctx.strokeStyle = '#4a3218'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(10, -26); ctx.lineTo(-8, -26); ctx.lineTo(-13, -21.5); ctx.lineTo(-8, -17); ctx.lineTo(10, -17); ctx.closePath(); ctx.fill(); ctx.stroke(); H().text(ctx, 'Beach', 0, -21.6, 4.4, '#3a2610', 'center'); };
  const prompt = (ctx, sx, sy, G, label, t) => {
    const h = H(), w = 16 + label.length * 3.2; sy += Math.sin(t * 3);
    h.rr(ctx, sx - w / 2, sy - 6.5, w, 13, 4); ctx.fillStyle = 'rgba(6,28,56,0.7)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5; ctx.stroke();
    OG.drawGlyph(ctx, sx - w / 2 + 7, sy, G.device, 'action', 0.9); h.text(ctx, label, sx - w / 2 + 14, sy + 0.4, 5, '#fff', 'left');
  };
  A.room = function (ctx, t, G) {
    if (OG.wilds.S) { OG.wilds.room(ctx, t, G); return; }
    const S = A.S; if (!S) return; const P = PAL[S.bi], pl = S.P, cx = clamp(pl.x - VW / 2, 0, WD - VW), night = S.bi === 4;
    const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    if (night) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 83) % VW, (i * 37) % 80, 1, 1); }
    else { ctx.fillStyle = 'rgba(255,250,210,0.9)'; ctx.beginPath(); ctx.arc(250 - cx * 0.02, 30, 9, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 5; i++) { const x = ((i * 190 + t * 4) % 560) - 120 - cx * 0.1; ctx.fillStyle = 'rgba(255,255,255,' + (night ? 0.08 : 0.55) + ')'; ctx.beginPath(); ctx.ellipse(x, 24 + (i % 3) * 14, 26, 6, 0, 0, TAU); ctx.ellipse(x + 14, 20 + (i % 3) * 14, 16, 7, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = P.far; ctx.beginPath(); ctx.moveTo(0, GY); for (let x = 0; x <= VW + 8; x += 8) { const wx = x + cx * 0.25; ctx.lineTo(x, GY - 40 - Math.sin(wx * 0.013) * 14 - Math.sin(wx * 0.031) * 6); } ctx.lineTo(VW, GY); ctx.fill();
    ctx.fillStyle = P.mid; ctx.beginPath(); ctx.moveTo(0, GY); for (let x = 0; x <= VW + 8; x += 6) { const wx = x + cx * 0.55; ctx.lineTo(x, GY - 16 - Math.abs(Math.sin(wx * 0.04)) * 16 - Math.sin(wx * 0.11) * 3); } ctx.lineTo(VW, GY); ctx.fill();
    ctx.fillStyle = P.grass; ctx.fillRect(0, GY - 2, VW, 8); ctx.fillStyle = P.dirt; ctx.fillRect(0, GY + 6, VW, VH - GY); ctx.fillStyle = 'rgba(0,0,0,0.1)'; for (let x = -((cx * 1) % 24); x < VW; x += 24) ctx.fillRect(x, GY + 12, 10, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, GY - 2, VW, 1.2);
    for (const it of S.items) {
      const sx = it.x - cx; if (sx < -50 || sx > VW + 50) continue;
      ctx.save(); ctx.translate(sx, GY);
      const rd = it.k === 'crit' || it.k === 'exit' ? true : ready(S, it);
      if (it.k === 'tree') tree(ctx, it, P, t, rd); else if (it.k === 'bush') bush(ctx, it, P, t, rd); else if (it.k === 'rock') rock(ctx, it, P, t, rd); else if (it.k === 'amber') amberTree(ctx, it, P, t, rd);
      else if (it.k === 'chest') chest(ctx, it, P, t, rd); else if (it.k === 'crit') critter(ctx, it, t); else signboard(ctx);
      ctx.restore();
    }
    OG.drawOtter(ctx, { x: pl.x - cx, y: GY - 6, face: pl.face, tilt: 0, phase: pl.ph, flip: 0, moving: pl.mv, shiver: false, t });
    for (const p of S.pt) { ctx.fillStyle = p.c; ctx.globalAlpha = clamp(p.t * 2, 0, 1); ctx.fillRect(p.x - cx, p.y, 1.8, 1.8); ctx.globalAlpha = 1; }
    if (S.bi === 4 || S.bi === 5) { ctx.fillStyle = 'rgba(255,250,150,0.85)'; for (let i = 0; i < 16; i++) { const x = ((i * 67 + Math.sin(t * 0.7 + i) * 14 - cx * 0.9) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = 70 + (i * 13) % 60 + Math.sin(t + i * 2) * 5; ctx.beginPath(); ctx.arc(x, y, 0.9 + 0.5 * Math.sin(t * 3 + i), 0, TAU); ctx.fill(); } }
    if (S.bi === 6) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 50; i++) { const x = (i * 47 + t * 8 + Math.sin(t + i) * 6) % VW, y = (i * 29 + t * (18 + i % 4 * 6)) % GY; ctx.fillRect(x, y, 1, 1); } }
    if (S.bi === 2) { ctx.fillStyle = 'rgba(255,180,210,0.9)'; for (let i = 0; i < 20; i++) { const x = (i * 53 + t * 12 + Math.sin(t + i) * 8) % VW, y = (i * 31 + t * (10 + i % 3 * 4)) % GY; ctx.fillRect(x, y, 1.6, 1.2); } }
    for (const f of S.fl) H().text(ctx, f.s, f.x - cx, f.y, 5.6, f.c, 'center');
    const n = nearThing(S); if (n) { const it = n.it; prompt(ctx, it.x - cx, GY - (it.k === 'tree' || it.k === 'amber' ? 72 : it.k === 'crit' ? 34 : 40), G, n.label, t); }
    // top bar and bottom strip
    const h = H(); h.panel(ctx, 6, 5, 200, 14); h.text(ctx, PAL[S.bi].name, 14, 12.4, 5.6, '#fff4cf', 'left');
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(110, 9, 90, 6); ctx.fillStyle = G.belly < 0.2 ? '#ff8a6a' : '#7fe0a0'; ctx.fillRect(110, 9, 90 * clamp(G.belly, 0, 1), 6); h.text(ctx, 'Belly', 105, 12.4, 4.4, '#bfe8ff', 'right');
    h.text(ctx, 'Shells ' + G.shells, VW - 10, 12.4, 5.2, '#fff', 'right'); OG.lodge.hud(ctx, G, t);
    h.panel(ctx, 6, 163, VW - 12, 14);
    const w1 = OG.glyphW(G.device, 'action', 0.9); OG.drawGlyph(ctx, 14 + w1 / 2, 170, G.device, 'action', 0.9); h.text(ctx, G.actLabel || '', 16 + w1, 170.4, 4.8, '#fff', 'left');
    const w2 = OG.glyphW(G.device, 'throw', 0.9); OG.drawGlyph(ctx, 120 + w2 / 2, 170, G.device, 'throw', 0.9); h.text(ctx, 'Back to the beach', 122 + w2, 170.4, 4.8, '#fff', 'left');
  };
  // materials: the row the player is likely to need
  A.need = () => ['timber', 'amber', 'moss'];
})();
