// Deep Forest (v0.26): a top-down, Zelda-ish forest on top of the Hidden Cave. Find the sword in the old stump, roll and slash
// your way past foxes, boars and wolves, clear camps for chests and face the Alpha Wolf. Rewards are existing materials and shells.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const { VW, VH } = OG.C;
  const Wd = OG.wilds;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rngS = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const H = () => OG.hud._h;
  const FW = 640, FH = 420, PR = 4.6, TR = 6;
  const CAMPS = [
    { x: 230, y: 275, r: 34, name: 'Fox Hollow', foes: ['fox', 'fox'], loot: { sh: 16, m: ['timber', 'moss', 'amber'] } },
    { x: 400, y: 150, r: 38, name: 'Boar Bend', foes: ['boar', 'fox', 'fox'], loot: { sh: 26, m: ['amber', 'stone', 'moss'] } },
    { x: 545, y: 320, r: 36, name: 'Wolf Rock', foes: ['wolf', 'wolf', 'fox'], loot: { sh: 36, m: ['stone', 'pearl', 'plank'] } },
    { x: 555, y: 72, r: 48, name: 'Alpha Den', foes: ['alpha'], loot: { sh: 70, m: ['pearl', 'pearl', 'ice', 'ice', 'stone'] }, alpha: true },
  ];
  const START = { x: 46, y: 372 }, STUMP = { x: 100, y: 348 };
  const DEF = {
    fox: { hp: 2, sp: 38, r: 5, col: '#e2802e', aggro: 120, drop: [2, 4] },
    boar: { hp: 3, sp: 24, r: 7, col: '#7a5540', aggro: 125, drop: [4, 7] },
    wolf: { hp: 4, sp: 42, r: 6, col: '#8a93a2', aggro: 130, drop: [5, 8] },
    alpha: { hp: 12, sp: 40, r: 11, col: '#444c5c', aggro: 170, drop: [20, 30] },
  };
  const CDMIN = [12, 12, 14, 20];
  const layout = () => {
    const r = rngS(777), trees = [], bushes = [], rocks = [];
    const path = [[START.x, START.y], [150, 330], [230, 275], [300, 200], [400, 150], [480, 110], [555, 72]], path2 = [[230, 275], [380, 300], [545, 320]];
    const dSeg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - (a[0] + dx * u), py - (a[1] + dy * u)); };
    const free = (x, y, pad) => {
      if (Math.hypot(x - START.x, y - START.y) < 44 + pad || Math.hypot(x - STUMP.x, y - STUMP.y) < 22 + pad) return false;
      for (const c of CAMPS) if (Math.hypot(x - c.x, y - c.y) < c.r + pad) return false;
      for (const P of [path, path2]) for (let i = 0; i < P.length - 1; i++) if (dSeg(x, y, P[i], P[i + 1]) < 15 + pad) return false;
      return true;
    };
    for (let x = 6; x < FW; x += 15) { trees.push({ x: x + r() * 5, y: 6 + r() * 6, s: 1 + r() * 0.3 }, { x: x + r() * 5, y: FH - 6 - r() * 6, s: 1 + r() * 0.3 }); }
    for (let y = 22; y < FH - 10; y += 15) { trees.push({ x: 6 + r() * 6, y: y + r() * 5, s: 1 + r() * 0.3 }, { x: FW - 6 - r() * 6, y: y + r() * 5, s: 1 + r() * 0.3 }); }
    for (let i = 0; i < 520 && trees.length < 230; i++) { const x = 20 + r() * (FW - 40), y = 20 + r() * (FH - 40); if (free(x, y, 6) && !trees.some((t) => Math.hypot(t.x - x, t.y - y) < 17)) trees.push({ x, y, s: 0.85 + r() * 0.5 }); }
    for (let i = 0; i < 400 && bushes.length < 18; i++) { const x = 24 + r() * (FW - 48), y = 24 + r() * (FH - 48); if (free(x, y, 3) && !trees.some((t) => Math.hypot(t.x - x, t.y - y) < 12) && !bushes.some((b) => Math.hypot(b.x - x, b.y - y) < 22)) bushes.push({ x, y, hp: 1, alive: true }); }
    for (let i = 0; i < 300 && rocks.length < 9; i++) { const x = 24 + r() * (FW - 48), y = 24 + r() * (FH - 48); if (free(x, y, 6) && !trees.some((t) => Math.hypot(t.x - x, t.y - y) < 14)) rocks.push({ x, y, s: 0.8 + r() * 0.5 }); }
    return { trees, bushes, rocks };
  };
  let LAY = null;
  const F = (Wd.games.forest = {});
  const foe = (k, x, y) => { const d = DEF[k]; return { k, x, y, hp: d.hp, mhp: d.hp, vx: 0, vy: 0, kx: 0, ky: 0, st: 'idle', stT: 0, stun: 0, hit: 0, face: 0, ph: Math.random() * TAU, cool: 0, wx: x, wy: y, wt: 0, sum: false }; };
  const spawnCamp = (S, i) => { const c = CAMPS[i], n = c.foes.length; c.foes.forEach((k, j) => { const a = (j / n) * TAU + i, rr = c.alpha ? 0 : 14 + j * 4; S.foes.push(Object.assign(foe(k, c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr), { camp: i })); }); };
  const quiet = (i) => { const v = Wd.st.forest['c' + i]; return v !== undefined && OG.playMs - v < CDMIN[i] * 60000; };
  F.make = () => {
    if (!LAY) LAY = layout();
    const S = { lay: { trees: LAY.trees, rocks: LAY.rocks, bushes: LAY.bushes.map((b) => Object.assign({}, b, { alive: true })) }, P: { x: START.x, y: START.y, vx: 0, vy: 0, ang: -0.6, hp: 5, inv: 0, roll: 0, rcd: 0, swing: 0, sc: 0, mv: false, ph: 0, kx: 0, ky: 0 }, foes: [], drops: [], chests: [], pt: [], fl: [], t: 0, leaving: false, cam: { x: 0, y: 0 }, msg: '', msgT: 0, camps: [] };
    CAMPS.forEach((c, i) => { S.camps.push({ done: quiet(i), chest: false, rt: 0, missing: [] }); if (!quiet(i)) spawnCamp(S, i); });
    S.bushes = S.lay.bushes;
    return S;
  };
  const say = (S, m) => { S.msg = m; S.msgT = 2.6; };
  const fl = (S, x, y, s, c) => S.fl.push({ x, y, s, c, t: 1 });
  const burst = (S, x, y, col, n, sp) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (sp || 40) * (0.4 + Math.random()); S.pt.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.4 + Math.random() * 0.3, c: col }); } };
  const dropAt = (S, x, y, k, v) => S.drops.push({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, k, v, t: 0, vy: -30 });
  const blocked = (S, x, y, r) => {
    if (x < r + 4 || y < r + 4 || x > FW - r - 4 || y > FH - r - 4) return true;
    for (const t of S.lay.trees) if (Math.abs(t.x - x) < TR + r && Math.abs(t.y - y) < TR + r && Math.hypot(t.x - x, t.y - y) < TR * t.s * 0.8 + r) return true;
    for (const t of S.lay.rocks) if (Math.hypot(t.x - x, t.y - y) < 6 * t.s + r) return true;
    return false;
  };
  const move = (S, o, dx, dy, r) => { let hit = false; if (!blocked(S, o.x + dx, o.y, r)) o.x += dx; else hit = true; if (!blocked(S, o.x, o.y + dy, r)) o.y += dy; else hit = true; return hit; };
  const killFoe = (S, e, G, api) => {
    const d = DEF[e.k]; burst(S, e.x, e.y, d.col, 12, 60); api.sfx('pup');
    const n = d.drop[0] + Math.floor(Math.random() * (d.drop[1] - d.drop[0] + 1)); dropAt(S, e.x, e.y, 'shell', n);
    if (Math.random() < 0.4) dropAt(S, e.x, e.y, 'berry', 1);
    if (e.k === 'alpha') { const st = Wd.st.forest; if (!st.fang) { st.fang = 1; say(S, 'You earned the Wolf Fang! Your sword hits harder'); api.sfx('perfect'); OG.input.rumble(0.4, 0.7, 260); } }
    S.foes.splice(S.foes.indexOf(e), 1);
    if (e.camp !== undefined && !e.add) S.camps[e.camp].missing.push(e.k);
    if (e.camp !== undefined && !S.foes.some((f) => f.camp === e.camp)) { const c = CAMPS[e.camp]; S.camps[e.camp].done = true; if (!quiet(e.camp) && !S.chests.some((q) => q.i === e.camp && !q.open)) { S.chests = S.chests.filter((q) => q.i !== e.camp); S.camps[e.camp].chest = true; S.chests.push({ i: e.camp, x: c.x, y: c.y, open: false }); say(S, c.name + ' cleared! A chest appeared'); api.sfx('chime'); } else say(S, c.name + ' cleared!'); }
  };
  const hurtP = (S, G, api, fx, fy, dmg) => {
    const P = S.P; if (P.inv > 0 || P.roll > 0) return; P.hp -= dmg; P.inv = 1.1; const a = Math.atan2(P.y - fy, P.x - fx); P.kx = Math.cos(a) * 110; P.ky = Math.sin(a) * 110;
    api.sfx('hurt'); OG.input.rumble(0.35, 0.5, 140); burst(S, P.x, P.y, '#ff6a6a', 7, 40);
    if (P.hp <= 0) { say(S, 'Tuckered out! Back to the forest edge'); P.hp = 5; P.x = START.x; P.y = START.y; P.inv = 2; G.belly = Math.max(0.05, G.belly - 0.05); }
  };
  F.update = (S, dt, inp, G, api) => {
    S.t += dt; G.rnear = null; G.actDim = false; G.throwLabel = 'Beach';
    const P = S.P, st = Wd.st.forest;
    if (inp.throwPressed) { inp.throwPressed = false; if (!S.leaving) { S.leaving = true; OG.rooms.leave(); } return; }
    if (S.msgT > 0) S.msgT -= dt;
    P.inv = Math.max(0, P.inv - dt); P.rcd = Math.max(0, P.rcd - dt); if (P.roll > 0) P.roll -= dt; if (P.swing > 0) P.swing -= dt; P.sc = Math.max(0, P.sc - dt);
    // movement
    const mx = inp.x, my = inp.y, mag = Math.min(1, Math.hypot(mx, my)), sp = 52 * (1 + 0.08 * (G.up.speed - 1));
    if (P.roll > 0) { move(S, P, Math.cos(P.ang) * 125 * dt, Math.sin(P.ang) * 125 * dt, PR); }
    else {
      const tx = mag > 0.15 ? (mx / mag) * mag * sp : 0, ty = mag > 0.15 ? (my / mag) * mag * sp : 0;
      P.vx += (tx - P.vx) * Math.min(1, dt * 12); P.vy += (ty - P.vy) * Math.min(1, dt * 12);
      if (P.swing <= 0 && mag > 0.25) P.ang = Math.atan2(my, mx);
      move(S, P, (P.vx + P.kx) * dt, (P.vy + P.ky) * dt, PR);
    }
    P.kx *= Math.pow(0.02, dt); P.ky *= Math.pow(0.02, dt); P.mv = Math.hypot(P.vx, P.vy) > 8; P.ph += dt * (P.mv ? 9 : 2);
    if (inp.boostPressed && P.rcd <= 0 && P.roll <= 0) { inp.boostPressed = false; P.roll = 0.28; P.rcd = 0.7; api.sfx('dash'); if (mag > 0.25) P.ang = Math.atan2(my, mx); }
    // interactions (stump, chests) come before slashing
    let near = null, nd = 17;
    if (!st.sword) { const d = Math.hypot(STUMP.x - P.x, STUMP.y - P.y); if (d < nd) { near = { k: 'stump', label: 'Pull the sword' }; nd = d; } }
    for (const c of S.chests) if (!c.open) { const d = Math.hypot(c.x - P.x, c.y - P.y); if (d < nd) { near = { k: 'chest', c, label: 'Open chest' }; nd = d; } }
    S.near = near; G.actLabel = near ? near.label : st.sword ? 'Slash' : 'Nothing to swing'; G.actDim = !near && !st.sword;
    if (inp.actionPressed) {
      inp.actionPressed = false;
      if (near && near.k === 'stump') { st.sword = 1; say(S, 'You pulled out the Forest Sword!'); api.sfx('perfect'); burst(S, STUMP.x, STUMP.y, '#fff4a0', 16, 70); OG.input.rumble(0.3, 0.6, 200); api.save(); }
      else if (near && near.k === 'chest') {
        const c = near.c, def = CAMPS[c.i], got = []; c.open = true; api.sfx('chest'); burst(S, c.x, c.y, '#ffd24a', 16, 70);
        G.shells += def.loot.sh; got.push('+' + def.loot.sh + ' shells'); const cnt = {};
        def.loot.m.forEach((m) => { if (Wd.add(m, 1)) cnt[m] = (cnt[m] || 0) + 1; }); for (const m in cnt) got.push('+' + cnt[m] + ' ' + Wd.matName(m));
        st['c' + c.i] = OG.playMs; S.camps[c.i].chest = false; api.toast(def.name + ' chest! ' + got.join(', ')); api.save();
      } else if (st.sword && P.swing <= 0 && P.roll <= 0) { P.swing = 0.3; api.sfx('whoosh'); P.sc = 0; }
    }
    // the slash
    if (P.swing > 0 && P.sc === 0 && P.swing < 0.24) {
      P.sc = 0.3; const dmg = 1 + (st.fang ? 1 : 0);   // one hit check per swing
      for (const e of S.foes.slice()) {
        const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy), ad = Math.abs(((Math.atan2(dy, dx) - P.ang + Math.PI * 3) % TAU) - Math.PI);
        if (d < 20 + DEF[e.k].r && ad < 1.3) { e.hp -= dmg; e.hit = 0.18; e.kx = (dx / d) * (e.k === 'alpha' ? 60 : 130); e.ky = (dy / d) * (e.k === 'alpha' ? 60 : 130); if (e.st === 'charge' || e.st === 'lunge') e.st = 'idle'; e.stun = Math.max(e.stun, 0.25); api.sfx('thunk'); burst(S, e.x, e.y, '#fff', 5, 50); fl(S, e.x, e.y - 8, '-' + dmg, '#fff'); OG.input.rumble(0.15, 0.3, 70); if (e.hp <= 0) killFoe(S, e, G, api); }
      }
      for (const b of S.bushes) if (b.alive && Math.hypot(b.x - P.x - Math.cos(P.ang) * 10, b.y - P.y - Math.sin(P.ang) * 10) < 14) { b.alive = false; burst(S, b.x, b.y, '#4fae52', 8, 40); api.sfx('eat'); if (Math.random() < 0.55) dropAt(S, b.x, b.y, 'shell', 1 + Math.floor(Math.random() * 2)); if (Math.random() < 0.3) dropAt(S, b.x, b.y, 'berry', 1); }
    }
    // foes
    for (const e of S.foes) {
      const d = DEF[e.k], dx = P.x - e.x, dy = P.y - e.y, dist = Math.hypot(dx, dy) || 1, ux = dx / dist, uy = dy / dist;
      e.ph += dt * 6; if (e.hit > 0) e.hit -= dt; e.cool -= dt;
      e.kx *= Math.pow(0.003, dt); e.ky *= Math.pow(0.003, dt); move(S, e, e.kx * dt, e.ky * dt, d.r);
      if (e.stun > 0) { e.stun -= dt; continue; }
      const aggro = dist < d.aggro;
      let vx = 0, vy = 0, dmgOn = false;
      if (e.k === 'fox') { if (aggro) { vx = ux * d.sp; vy = uy * d.sp; dmgOn = true; e.face = Math.atan2(uy, ux); } else idleWander(S, e, dt, d); }
      else if (e.k === 'boar') {
        e.stT -= dt;
        if (e.st === 'idle') { if (aggro && e.cool <= 0 && dist < 120) { e.st = 'tele'; e.stT = 0.7; e.face = Math.atan2(uy, ux); } else idleWander(S, e, dt, d); }
        else if (e.st === 'tele') { e.face = Math.atan2(uy, ux); e.cx = Math.cos(e.face); e.cy = Math.sin(e.face); if (e.stT <= 0) { e.st = 'charge'; e.stT = 0.95; api.sfx('whoosh'); } }
        else if (e.st === 'charge') { dmgOn = true; const h = move(S, e, e.cx * 135 * dt, e.cy * 135 * dt, d.r); if (h) { e.st = 'idle'; e.stun = 1.4; e.cool = 1.5; api.sfx('thunk'); burst(S, e.x + e.cx * 8, e.y + e.cy * 8, '#8a6a40', 8, 50); fl(S, e.x, e.y - 12, 'Dizzy!', '#ffe070'); } else if (e.stT <= 0) { e.st = 'idle'; e.cool = 1.2; } }
      } else {   // wolf and alpha: stalk, crouch, lunge
        const big = e.k === 'alpha';
        e.stT -= dt;
        if (big && !e.sum && e.hp <= e.mhp / 2) { e.sum = true; for (let i = 0; i < 2; i++) S.foes.push(Object.assign(foe('fox', e.x + (i ? 16 : -16), e.y + 10), { camp: e.camp, add: true })); say(S, 'The Alpha howls! Foxes rush in'); api.sfx('thunder'); }
        if (e.st === 'idle') { if (aggro) { e.face = Math.atan2(uy, ux); if (dist > 62) { vx = ux * d.sp; vy = uy * d.sp; } else { const sd = Math.sin(e.ph * 0.2) > 0 ? 1 : -1; vx = -uy * sd * d.sp * 0.6; vy = ux * sd * d.sp * 0.6; } if (dist < (big ? 88 : 72) && e.cool <= 0) { e.st = 'wind'; e.stT = big ? 0.55 : 0.5; } } else idleWander(S, e, dt, d); }
        else if (e.st === 'wind') { e.face = Math.atan2(uy, ux); e.cx = ux; e.cy = uy; if (e.stT <= 0) { e.st = 'lunge'; e.stT = big ? 0.42 : 0.34; api.sfx('whoosh'); } }
        else if (e.st === 'lunge') { dmgOn = true; const h = move(S, e, e.cx * (big ? 170 : 150) * dt, e.cy * (big ? 170 : 150) * dt, d.r); if (h || e.stT <= 0) { e.st = 'idle'; e.cool = big ? 1.4 : 1.7; e.stun = big ? 0.5 : 0.7; } }
      }
      if (vx || vy) move(S, e, vx * dt, vy * dt, d.r);
      // foes do not stack
      for (const o of S.foes) if (o !== e) { const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy); if (od > 0 && od < d.r + DEF[o.k].r) { e.x += (ox / od) * 20 * dt; e.y += (oy / od) * 20 * dt; } }
      if ((dmgOn || e.k !== 'boar') && dist < d.r + PR + 1 && e.stun <= 0 && e.cool <= 0.2 || (dmgOn && dist < d.r + PR + 2)) { if (P.inv <= 0 && P.roll <= 0) hurtP(S, G, api, e.x, e.y, 1); if (e.k === 'fox') e.cool = 0.9; }
    }
    // predators come back: a missing camp member returns every so often while you are away from the camp
    CAMPS.forEach((c, i) => {
      const cs = S.camps[i]; if (!cs.missing.length) return;
      if (Math.hypot(P.x - c.x, P.y - c.y) < 150) { cs.rt = Math.min(cs.rt, 20); return; }
      cs.rt += dt;
      if (cs.rt >= (c.alpha ? 240 : 70)) { cs.rt = 0; const k = cs.missing.shift(); const a = Math.random() * TAU; S.foes.push(Object.assign(foe(k, c.x + Math.cos(a) * 12, c.y + Math.sin(a) * 12), { camp: i })); cs.done = false; }
    });
    for (const b of S.bushes) if (!b.alive) { b.rg = (b.rg || 0) + dt; if (b.rg > 150 && Math.hypot(b.x - P.x, b.y - P.y) > 40) { b.alive = true; b.rg = 0; } }
    // drops
    for (const o of S.drops.slice()) {
      o.t += dt; if (o.vy < 0) { o.y += o.vy * dt; o.vy += 100 * dt; }
      const d = Math.hypot(P.x - o.x, P.y - o.y); if (o.t > 0.25 && d < 22) { o.x += (P.x - o.x) * Math.min(1, dt * 9); o.y += (P.y - o.y) * Math.min(1, dt * 9); }
      if (o.t > 0.25 && d < 7) {
        S.drops.splice(S.drops.indexOf(o), 1);
        if (o.k === 'shell') { G.shells += o.v; fl(S, P.x, P.y - 10, '+' + o.v, '#ffe28a'); api.sfx('clink'); }
        else if (o.k === 'berry') { G.belly = Math.min(1, G.belly + 0.12); if (P.hp < 5 && Math.random() < 0.5) P.hp++; fl(S, P.x, P.y - 10, 'Yum!', '#ffb0c0'); api.sfx('eat'); }
      }
    }
    S.fl.forEach((f) => { f.t -= dt; f.y -= 12 * dt; }); S.fl = S.fl.filter((f) => f.t > 0);
    S.pt.forEach((p) => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; }); S.pt = S.pt.filter((p) => p.t > 0);
    S.cam.x += (clamp(P.x - VW / 2, 0, FW - VW) - S.cam.x) * Math.min(1, dt * 6); S.cam.y += (clamp(P.y - VH / 2 + 6, 0, FH - VH) - S.cam.y) * Math.min(1, dt * 6);
  };
  function idleWander(S, e, dt, d) {
    e.wt -= dt; if (e.wt <= 0) { e.wt = 1 + Math.random() * 2; const a = Math.random() * TAU; e.wdx = Math.cos(a); e.wdy = Math.sin(a); if (Math.random() < 0.4) { e.wdx = e.wdy = 0; } if (Math.hypot(e.x - e.wx, e.y - e.wy) > 40) { const b = Math.atan2(e.wy - e.y, e.wx - e.x); e.wdx = Math.cos(b); e.wdy = Math.sin(b); } }
    if (e.wdx || e.wdy) { move(S, e, e.wdx * d.sp * 0.35 * dt, e.wdy * d.sp * 0.35 * dt, d.r); e.face = Math.atan2(e.wdy, e.wdx); }
  }
  // ---------- drawing ----------
  const tree = (ctx, t, x, y, time) => {
    const sw = Math.sin(time * 1.3 + t.x) * 0.6, s = t.s;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 6, 8 * s, 3.2 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a3420'; ctx.fillRect(x - 1.6, y - 2, 3.2, 8);
    for (let k = 0; k < 3; k++) { const w = (10 - k * 2.4) * s, yy = y - 1 - k * 7 * s; ctx.fillStyle = k % 2 ? '#1f6a3e' : '#17552f'; ctx.beginPath(); ctx.moveTo(x - w + sw * k, yy); ctx.lineTo(x + sw * (k + 1), yy - 11 * s); ctx.lineTo(x + w + sw * k, yy); ctx.closePath(); ctx.fill(); }
  };
  const otterTop = (ctx, x, y, ang, ph, mv, flash) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = flash ? '#fff' : '#5a3c22'; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-11, Math.sin(ph) * 2, -14, Math.sin(ph) * 3); ctx.lineTo(-12, 1.6 + Math.sin(ph) * 3); ctx.quadraticCurveTo(-8, 3, -5, 2); ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#7a5232'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 4.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#86593a'; ctx.beginPath(); ctx.arc(6, 0, 3.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a3c22'; ctx.beginPath(); ctx.arc(5, -3.2, 1.3, 0, TAU); ctx.arc(5, 3.2, 1.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.arc(7.6, -1.5, 0.7, 0, TAU); ctx.arc(7.6, 1.5, 0.7, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(9.4, 0, 0.9, 0, TAU); ctx.fill();
    const leg = mv ? Math.sin(ph) * 2 : 0; ctx.fillStyle = '#5a3c22'; ctx.fillRect(2 + leg, -5.6, 2.6, 1.6); ctx.fillRect(2 - leg, 4, 2.6, 1.6); ctx.fillRect(-4 - leg, -5.6, 2.6, 1.6); ctx.fillRect(-4 + leg, 4, 2.6, 1.6);
    ctx.restore();
  };
  const foeDraw = (ctx, e, x, y, t) => {
    const d = DEF[e.k], r = d.r, f = e.hit > 0 ? '#fff' : null, sh = e.st === 'tele' || e.st === 'wind' ? Math.sin(t * 60) * 1.2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.7, r * 1.1, r * 0.5, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(x + sh, y); ctx.rotate(e.face || 0);
    ctx.fillStyle = f || d.col;
    if (e.k === 'fox') { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * 2.2, Math.sin(e.ph) * 3, -r * 2.4, Math.sin(e.ph) * 4); ctx.lineTo(-r * 1.8, 2); ctx.closePath(); ctx.fill(); ctx.fillStyle = f || '#fff0d8'; ctx.beginPath(); ctx.arc(-r * 2.3, Math.sin(e.ph) * 4, 1.6, 0, TAU); ctx.fill(); }
    else if (e.k === 'boar') { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r, 0, 0, TAU); ctx.fill(); ctx.fillStyle = f || '#ffffff'; ctx.fillRect(r * 1.0, -r * 0.6, 3.5, 1.3); ctx.fillRect(r * 1.0, r * 0.3, 3.5, 1.3); }
    else { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.35, r * 0.85, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * 1.9, 3, -r * 2.2, Math.sin(e.ph) * 3); ctx.lineTo(-r * 1.5, 1.5); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = f || d.col; ctx.beginPath(); ctx.arc(r * 1.15, 0, r * 0.62, 0, TAU); ctx.fill();
    ctx.fillStyle = e.k === 'alpha' ? '#ff4040' : '#fff'; ctx.beginPath(); ctx.arc(r * 1.35, -r * 0.24, Math.max(0.8, r * 0.13), 0, TAU); ctx.arc(r * 1.35, r * 0.24, Math.max(0.8, r * 0.13), 0, TAU); ctx.fill();
    ctx.restore();
    if (e.st === 'tele' || e.st === 'wind') { ctx.fillStyle = '#ff5a4a'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('!', x, y - r - 7); }
    if (e.stun > 0.3 && e.k === 'boar') { ctx.fillStyle = '#ffe070'; for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.fillRect(x + Math.cos(a) * 8, y - r - 5 + Math.sin(a) * 2, 1.6, 1.6); } }
    if (e.hp < e.mhp) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x - 8, y - r - 5, 16, 2.4); ctx.fillStyle = '#ff6a6a'; ctx.fillRect(x - 8, y - r - 5, 16 * Math.max(0, e.hp / e.mhp), 2.4); }
  };
  const heart = (ctx, x, y, full) => { ctx.fillStyle = full ? '#ff5a72' : 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(x, y + 3.4); ctx.bezierCurveTo(x - 6.4, y - 1.6, x - 3.2, y - 5.2, x, y - 1.8); ctx.bezierCurveTo(x + 3.2, y - 5.2, x + 6.4, y - 1.6, x, y + 3.4); ctx.fill(); };
  F.room = (S, ctx, t, G) => {
    const h = H(), P = S.P, cx = Math.round(S.cam.x), cy = Math.round(S.cam.y), st = Wd.st.forest;
    ctx.fillStyle = '#2f6a3a'; ctx.fillRect(0, 0, VW, VH);
    // grass texture and dirt paths
    ctx.fillStyle = 'rgba(20,70,30,0.35)'; for (let i = 0; i < 90; i++) { const x = ((i * 79) % FW) - cx, y = ((i * 131) % FH) - cy; if (x > -20 && x < VW + 20 && y > -20 && y < VH + 20) { ctx.beginPath(); ctx.ellipse(x, y, 14 + (i % 5) * 3, 6, 0, 0, TAU); ctx.fill(); } }
    ctx.strokeStyle = '#8a7044'; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = 0.85;
    for (const pth of [[[START.x, START.y], [150, 330], [230, 275], [300, 200], [400, 150], [480, 110], [555, 72]], [[230, 275], [380, 300], [545, 320]]]) { ctx.beginPath(); pth.forEach((p, i) => (i ? ctx.lineTo(p[0] - cx, p[1] - cy) : ctx.moveTo(p[0] - cx, p[1] - cy))); ctx.stroke(); } ctx.globalAlpha = 1;
    CAMPS.forEach((c, i) => { ctx.fillStyle = 'rgba(138,112,68,0.85)'; ctx.beginPath(); ctx.arc(c.x - cx, c.y - cy, c.r, 0, TAU); ctx.fill(); if (!S.camps[i].chest) { ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(c.x - cx, c.y - cy + (c.alpha ? 30 : 0), 4, 0, TAU); ctx.fill(); ctx.fillStyle = S.camps[i].done ? '#777' : '#ff9a3a'; if (!S.camps[i].done) { ctx.beginPath(); ctx.arc(c.x - cx, c.y - cy + (c.alpha ? 30 : 0) - 2 - Math.sin(t * 9) * 1.2, 2.2, 0, TAU); ctx.fill(); } } });
    ctx.fillStyle = 'rgba(138,112,68,0.85)'; ctx.beginPath(); ctx.arc(START.x - cx, START.y - cy, 42, 0, TAU); ctx.fill();
    // stump with the sword
    { const x = STUMP.x - cx, y = STUMP.y - cy; ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(x, y + 2, 9, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#a0784a'; ctx.beginPath(); ctx.ellipse(x, y - 1, 9, 6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x, y - 1, 5, 3.2, 0, 0, TAU); ctx.stroke();
      if (!st.sword) { const b = Math.sin(t * 3) * 1.5; ctx.fillStyle = '#d8e4f0'; ctx.fillRect(x - 1, y - 20 + b, 2, 16); ctx.fillStyle = '#ffd24a'; ctx.fillRect(x - 4, y - 5 + b, 8, 2); ctx.fillStyle = '#8a4a2a'; ctx.fillRect(x - 1, y - 3 + b, 2, 5); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - 12, 0, x, y - 12, 16); g.addColorStop(0, 'rgba(255,250,170,' + (0.45 + 0.2 * Math.sin(t * 4)) + ')'); g.addColorStop(1, 'rgba(255,250,170,0)'); ctx.fillStyle = g; ctx.fillRect(x - 18, y - 30, 36, 36); ctx.restore(); } }
    for (const r of S.lay.rocks) { const x = r.x - cx, y = r.y - cy; if (x < -20 || x > VW + 20 || y < -20 || y > VH + 20) continue; ctx.fillStyle = '#7a8088'; ctx.beginPath(); ctx.ellipse(x, y, 7 * r.s, 5.4 * r.s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#a0a8b0'; ctx.beginPath(); ctx.ellipse(x - 1.6, y - 1.6, 4 * r.s, 2.8 * r.s, 0, 0, TAU); ctx.fill(); }
    for (const b of S.bushes) { if (!b.alive) continue; const x = b.x - cx, y = b.y - cy; if (x < -20 || x > VW + 20 || y < -20 || y > VH + 20) continue; ctx.fillStyle = '#3f9a4a'; ctx.beginPath(); ctx.arc(x - 3, y, 5, 0, TAU); ctx.arc(x + 3, y + 1, 5, 0, TAU); ctx.arc(x, y - 3, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff6a7a'; ctx.fillRect(x - 3, y - 1, 1.6, 1.6); ctx.fillRect(x + 2, y, 1.6, 1.6); }
    for (const c of S.chests) { const x = c.x - cx, y = c.y - cy; ctx.fillStyle = c.open ? '#7a5a2a' : '#c9862a'; ctx.strokeStyle = '#4a2a0a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.roundRect(x - 7, y - 5, 14, 10, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = c.open ? '#3a2a10' : '#ffd24a'; ctx.fillRect(x - 1.4, y - 1, 2.8, 3); if (!c.open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, 16); g.addColorStop(0, 'rgba(255,230,120,0.5)'); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - 18, y - 18, 36, 36); ctx.restore(); } }
    for (const o of S.drops) { const x = o.x - cx, y = o.y - cy + Math.sin(t * 5 + o.x) * 0.8; if (o.k === 'shell') OG.drawClam(ctx, x, y, 0.5, undefined, true); else { ctx.fillStyle = '#ff6a7a'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#4fae52'; ctx.fillRect(x - 0.6, y - 4, 1.2, 2); } }
    // everything with height is drawn in y order
    const list = [];
    for (const tr of S.lay.trees) { const x = tr.x - cx, y = tr.y - cy; if (x > -20 && x < VW + 20 && y > -20 && y < VH + 30) list.push([tr.y, () => tree(ctx, tr, x, y, t)]); }
    for (const e of S.foes) list.push([e.y, () => foeDraw(ctx, e, e.x - cx, e.y - cy, t)]);
    list.push([P.y, () => {
      const x = P.x - cx, y = P.y - cy; ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 7, 3, 0, 0, TAU); ctx.fill();
      const blink = P.inv > 0 && Math.floor(t * 16) % 2 === 0;
      if (!blink) otterTop(ctx, x, y, P.roll > 0 ? P.ang + t * 25 : P.ang, P.ph, P.mv, false);
      if (st.sword) {
        const sw = P.swing > 0 ? 1 - P.swing / 0.3 : -1, a = sw >= 0 ? P.ang - 1.2 + sw * 2.4 : P.ang + 0.5;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = '#e8f0f8'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(sw >= 0 ? 20 : 13, 0); ctx.stroke(); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(8, 2); ctx.stroke(); ctx.restore();
        if (sw >= 0) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - sw)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 17, P.ang - 1.2, P.ang - 1.2 + sw * 2.4); ctx.stroke(); ctx.restore(); }
      }
    }]);
    list.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    for (const p of S.pt) { ctx.fillStyle = p.c; ctx.globalAlpha = clamp(p.t * 3, 0, 1); ctx.fillRect(p.x - cx, p.y - cy, 1.8, 1.8); ctx.globalAlpha = 1; }
    // a little dark vignette and fireflies for the deep-forest feel
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, 70, VW / 2, VH / 2, 200); vg.addColorStop(0, 'rgba(0,10,0,0)'); vg.addColorStop(1, 'rgba(0,12,4,0.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(255,250,150,0.85)'; for (let i = 0; i < 12; i++) ctx.fillRect(((i * 67 + Math.sin(t * 0.7 + i) * 14 - cx * 0.6) % (VW + 40) + VW + 40) % (VW + 40) - 20, 20 + (i * 37 + Math.sin(t + i) * 8) % 120, 1.2, 1.2);
    for (const f of S.fl) h.text(ctx, f.s, f.x - cx, f.y - cy, 5.6, f.c, 'center');
    const n = S.near; if (n) { const tx = n.k === 'stump' ? STUMP.x : n.c.x, ty = n.k === 'stump' ? STUMP.y - 26 : n.c.y - 18, w = 16 + n.label.length * 3.2, sy = ty - cy + Math.sin(t * 3); h.rr(ctx, tx - cx - w / 2, sy - 6.5, w, 13, 4); ctx.fillStyle = 'rgba(6,28,56,0.75)'; ctx.fill(); OG.drawGlyph(ctx, tx - cx - w / 2 + 7, sy, G.device, 'action', 0.9); h.text(ctx, n.label, tx - cx - w / 2 + 14, sy + 0.4, 5, '#fff', 'left'); }
    Wd.bar(ctx, G, 'Deep Forest', 'Shells ' + G.shells); OG.lodge.hud(ctx, G, t);
    h.panel(ctx, 6, 22, 70, 13); for (let i = 0; i < 5; i++) heart(ctx, 14 + i * 12, 29, i < P.hp);
    if (st.sword) { ctx.fillStyle = '#e8f0f8'; ctx.fillRect(84, 24, 1.6, 10); ctx.fillStyle = '#ffd24a'; ctx.fillRect(81.5, 31, 6.6, 1.6); if (st.fang) h.text(ctx, 'Fang', 92, 29.4, 4.6, '#ffe070', 'left'); }
    if (S.msgT > 0) { h.panel(ctx, 40, 140, 240, 16); h.text(ctx, S.msg, 160, 148.6, 5.2, '#fff4cf', 'center'); }
    const left = S.foes.length; if (left) h.text(ctx, 'Predators nearby: ' + left, 314, 40, 4.6, '#ffd0c0', 'right');
    Wd.strip(ctx, G, [['action', G.actLabel || '', 14], ['boost', 'Roll', 110], ['throw', 'Back to the beach', 170]]);
  };
})();
