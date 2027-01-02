// Enterable interiors (v0.12): the Otter Lodge and the Aquarium. Like an old top-down Zelda house, but you swim around inside.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const { VW, VH, W } = OG.C;
  const R = (OG.rooms = {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const E = (ctx, x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); };
  const FLOOR = 158;
  R.pos = { x: 30, y: 140, vx: 0, vy: 0, face: 1, anim: 0, tilt: 0, moving: false };
  R.trans = null; R.nap = null; R.mapOpen = false; R.relT = 0; R.relC = null;
  const L = () => OG.lodge, Eg = () => OG.eggs;
  const lodgeW = () => [290, 370, 450, 530][L().lv.den - 1];
  // the aquarium grows with its level: a lobby with the nests on the left, then the tank
  const aquaGeom = () => { const lv = L().lv.aqua, n = Eg().slotCount(), tx = Math.max(206, 66 + n * 34 + 22), tw = 300 + 100 * Math.max(0, lv - 2); return { tx, tw, w: tx + tw + 14 }; };
  R.width = (id) => (id.indexOf('z:') === 0 || id.indexOf('l:') === 0 ? VW : id === 'aqua' ? aquaGeom().w : lodgeW());

  R.enter = function (id, G, api) { if (R.trans) return; R.trans = { t: 0, id, dir: 'in' }; api.sfx('whoosh'); };
  R.leave = function () { if (!R.trans) R.trans = { t: 0, id: null, dir: 'out' }; };

  // ---------- stations ----------
  function stations(G) {
    const id = G.room, w = R.width(id), st = [];
    if (id === 'lodge') {
      const lv = L().lv;
      st.push({ k: 'door', x: 24, label: 'Go out' }, { k: 'bench', x: 64, label: 'Build' }, { k: 'pantry', x: 104, label: 'Pantry' }, { k: 'hearth', x: 140 + (w - 290) * 0.3, label: 'Rest' });
      if (lv.table >= 2) st.push({ k: 'table', x: w - 120, label: 'Map' });
      if (OG.family.married()) { const F = OG.family; st.push({ k: 'wife', x: 188 + (w - 370) * 0.22, label: 'Talk' }, { k: 'garden', x: w - 158, label: F.gardenStock() ? 'Harvest' : 'Garden' }, { k: 'vanity', x: w - 80, label: 'Mirror' }, { k: 'nook', x: w - 40, label: F.nookStock() ? 'Collect' : 'Nook' }); }
    } else {
      st.push({ k: 'door', x: 24, label: 'Go out' });
      for (let i = 0; i < Eg().slotCount(); i++) st.push({ k: 'slot', i, x: 66 + i * 34, label: 'Egg' });
      const gm = aquaGeom(), Eq = Eg(), rd = Eq.readyCount() + Eq.reefStock();
      st.push({ k: 'harvest', x: gm.tx + 34, minY: 112, label: rd ? 'Collect all' : 'Collect' }, { k: 'feedall', x: gm.tx + 78, minY: 112, label: 'Feed all' });
    }
    return st;
  }
  const nearSt = (G) => { let b = null, bd = 17; for (const s of stations(G)) { if (s.minY && R.pos.y < s.minY) continue; const d = Math.abs(s.x - R.pos.x); if (d < bd) { bd = d; b = s; } } return b; };

  // ---------- update ----------
  R.update = function (dt, inp, G, api) {
    const P = R.pos;
    if (R.trans) {
      const tr = R.trans; tr.t += dt;
      if (tr.t >= 0.3 && !tr.sw) {
        tr.sw = true;
        if (tr.dir === 'in') { G.room = tr.id; P.x = 30; P.y = 140; P.vx = P.vy = 0; P.face = 1; R.nap = null; R.mapOpen = false; if (tr.id === 'lodge') L().refill(api); if (tr.id.indexOf('z:') === 0) OG.zones.begin(tr.id.slice(2)); if (tr.id.indexOf('l:') === 0) { const k = tr.id.slice(2); OG.land.begin(isNaN(+k) ? k : +k); } }
        else { const id = G.room; G.room = null; R.nap = null; if (id.indexOf('l:') === 0) api.exitLand(OG.land.exitX(id), OG.land.exitY(id)); else api.exitTo(id.indexOf('z:') === 0 ? OG.zones.exitX(id) : id === 'aqua' ? L().AQX : L().LX); }
      }
      if (tr.t >= 0.6) R.trans = null;
      return;
    }
    if (OG.zones.active(G)) { OG.zones.update(dt, inp, G, api); return; }
    if (OG.land.active(G)) { OG.land.update(dt, inp, G, api); return; }
    const w = R.width(G.room);
    const boost = inp.boost, sp = 62 * (1 + 0.12 * (G.up.speed - 1)) * (boost ? 1.5 : 1) * OG.danger.speedMul() * 0.85;
    let ix = inp.x, iy = inp.y;
    if (R.nap || R.mapOpen) { ix = iy = 0; }
    const mag = Math.hypot(ix, iy), k = 1 - Math.exp(-(mag > 0 ? 6 : 3) * dt);
    P.vx += (ix * sp - P.vx) * k; P.vy += (iy * sp - P.vy) * k;
    P.x = clamp(P.x + P.vx * dt, 12, w - 12); P.y = clamp(P.y + P.vy * dt, 24, 150);
    if (Math.abs(ix) > 0.15) P.face = ix > 0 ? 1 : -1;
    const spd = Math.hypot(P.vx, P.vy); P.moving = spd > 6; P.anim += dt * (P.moving ? 3 + spd * 0.09 : 1.2);
    P.tilt += (clamp(P.vy / 62, -1, 1) * 0.6 - P.tilt) * Math.min(1, dt * 8);
    G.breath = 1; OG.danger.hurt = Math.max(0, OG.danger.hurt - dt / 20);
    if (OG.danger.imm > 0) OG.danger.imm -= dt;
    if (G.room === 'aqua') simTank(dt, w);
    // nap at the hearth
    if (R.nap) {
      const n = R.nap; n.t += dt; n.zz -= dt;
      if (n.zz <= 0) { n.zz = 0.9; api.floater('Z', P.x + P.face * 9, P.y - 13, '#dff3ff', 6.4); api.sfx('zz'); }
      if (mag > 0.6 && n.t > 0.5) R.nap = null;
      else if (n.t >= n.dur) { R.nap = null; api.napDone(); api.floater('Refreshed!', P.x, P.y - 20, '#fff4a8', 7); }
    }
    if (R.mapOpen && (mag > 0.6 || inp.pausePressed)) R.mapOpen = false;
    if (R.relT > 0) R.relT -= dt; else R.relC = null;
    // what can I do here?
    G.rnear = null;
    if (!R.nap && !R.mapOpen) G.rnear = nearThing(G);
    G.actLabel = G.rnear ? G.rnear.label : 'Swim'; G.actDim = !G.rnear; G.throwLabel = G.rnear && G.rnear.xlabel ? G.rnear.xlabel : 'Rest';
    if (inp.actionPressed) {
      if (R.mapOpen) R.mapOpen = false; else if (G.rnear) doAct(G.rnear, G, api);
      inp.actionPressed = false;
    }
    if (inp.throwPressed && !R.nap && !R.mapOpen) {
      if (G.rnear && G.rnear.xact) G.rnear.xact(G, api); else if (G.room === 'lodge') startNap(G, api);
    }
    if (G.throwCD > 0) G.throwCD -= dt;
  };
  function startNap(G, api) { if (Math.abs(R.pos.y - R.pos.y) >= 0) { R.nap = { t: 0, dur: 2.6, zz: 0 }; api.sfx('ui'); } }

  function nearThing(G) {
    const P = R.pos, s = nearSt(G);
    if (G.room === 'lodge') {
      // pups in the nursery
      const hp = G.pups.filter((p) => p.st === 2), info = nurseryInfo(G);
      let bp = null, bd = 15; hp.forEach((p, i) => { const q = info.pos(i), d = Math.hypot(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; bp = p; } });
      if (bp) return { k: 'pup', p: bp, x: info.pos(hp.indexOf(bp)).x, y: info.pos(hp.indexOf(bp)).y, label: G.pouch.length ? 'Feed' : 'Pup', hint: G.pouch.length ? 'Feed' : 'Bring a snack!' };
      if (s) { const o = Object.assign({}, s); o.y = 110; if (s.k === 'pantry') { const L_ = L(); o.label = G.pouch.length && L_.pantry.length < L_.pantryCap() ? 'Stock' : !G.pouch.length && L_.pantry.length ? 'Take' : 'Pantry'; } if (s.k === 'hearth') o.label = 'Rest'; return o; }
      return null;
    }
    // aquarium
    const Eq = Eg();
    let bc = null, bd = 19; for (const c of Eq.tank) { if (c._x === undefined) continue; const d = Math.hypot(c._x - P.x, c._y - P.y); if (d < bd) { bd = d; bc = c; } }
    if (bc) {
      const ad = Eq.isAdult(bc), nm = Eq.SP[bc.sp].name, lab = bc.ready > 0 ? 'Collect ' + nm : G.pouch.length && Date.now() - bc.fedAt > 60000 ? 'Feed ' + nm : ad ? nm : 'Baby ' + nm;
      return { k: 'cre', c: bc, x: bc._x, y: bc._y, label: lab, xlabel: R.relC === bc ? 'Sure?' : 'Release', xact: (G2, api) => { if (R.relC === bc && R.relT > 0) { Eq.release(bc); R.relC = null; api.toast('Released back to the sea'); api.sfx('splash'); api.save(); } else { R.relC = bc; R.relT = 2.4; api.toast('Press again to release it'); } } };
    }
    if (s && (s.k === 'harvest' || s.k === 'feedall')) return Object.assign({}, s, { y: 128 });
    if (s && s.k === 'slot') { const sl = Eq.slots[s.i]; return Object.assign({}, s, { y: 118, label: sl ? 'Look' : Eq.bag.length ? 'Place egg' : 'Empty nest' }); }
    if (s) return Object.assign({}, s, { y: 110 });
    return null;
  }
  function doAct(n, G, api) {
    const Eq = Eg();
    if (n.k === 'door') return R.leave();
    if (n.k === 'bench') return api.openBuild();
    if (n.k === 'pantry') return L().act({ what: L().pantry.length && !G.pouch.length ? 'take' : 'stock' }, api, G);
    if (n.k === 'hearth') return startNap(G, api);
    if (n.k === 'harvest') return Eq.collectAll(api);
    if (n.k === 'feedall') return Eq.feedAll(api, G);
    if (n.k === 'table') { R.mapOpen = true; api.sfx('ui'); return; }
    if (n.k === 'wife') return OG.family.talk(api, G);
    if (n.k === 'garden') return OG.family.harvest(api, G);
    if (n.k === 'nook') return OG.family.collectNook(api, G);
    if (n.k === 'vanity') { api.toast(L().lv.vanity < 2 ? 'Build the Pearl Vanity for ' + OG.family.NAME : OG.family.NAME + ' is ' + OG.family.mood().toLowerCase() + ' (' + Math.round(OG.family.st.happy * 100) + '%)'); return; }
    if (n.k === 'pup') { if (api.feedPup(n.p)) api.save(); return; }
    if (n.k === 'slot') {
      const sl = Eq.slots[n.i];
      if (sl) { const m = Math.max(0, Math.ceil((sl.at - Date.now()) / 60000)); api.toast(Eq.SP[sl.sp].name + ' egg: hatches in about ' + m + ' min'); return; }
      if (!Eq.bag.length) { api.toast('Find an egg in a nest first!'); return; }
      const sp = Eq.bag.shift(); Eq.place(n.i, sp); api.toast('Warm and cosy! ' + Eq.SP[sp].name + ' egg in the nest'); api.sfx('sparkle'); api.save(); return;
    }
    if (n.k === 'cre') {
      const c = n.c, s = Eq.SP[c.sp];
      if (c.ready > 0) { if (Eq.collect(c, api)) { api.sfx('perfect'); api.spark(c._x, c._y, 16, '#fff6b0', 34); api.save(); } return; }
      if (G.pouch.length && Date.now() - c.fedAt > 60000) { const rank = api.takeSnack(); if (rank >= 0 && Eq.feed(c, rank)) { api.sfx('eat'); api.floater('\u2665', c._x, c._y - 12, '#ff8fb0', 7); api.save(); } return; }
      const ad = Eq.isAdult(c), m = Math.max(1, Math.ceil(((ad ? c.next : c.adultAt) - Date.now()) / 60000));
      api.toast(ad ? s.name + ': a gift in about ' + m + ' min' : 'Baby ' + s.name + ': grown up in about ' + m + ' min'); return;
    }
  }

  // ---------- aquarium creatures ----------
  function simTank(dt, w) {
    const Eq = Eg(), t = performance.now() / 1000, gm = aquaGeom();
    Eq.tank.forEach((c, i) => {
      if (c._x === undefined) { c._x = gm.tx + 30 + Math.random() * (gm.tw - 60); c._y = 40 + Math.random() * 76; c._tx = c._x; c._ty = c._y; c._d = 1; c._ph = Math.random() * TAU; c._w = 0; }
      c._w -= dt;
      if (c._w <= 0 || Math.hypot(c._tx - c._x, c._ty - c._y) < 4) { c._tx = gm.tx + 24 + Math.random() * (gm.tw - 48); c._ty = 36 + Math.random() * 80; c._w = 3 + Math.random() * 4; }
      const dx = c._tx - c._x, dy = c._ty - c._y, d = Math.hypot(dx, dy) || 1, near = Math.hypot(c._x - R.pos.x, c._y - R.pos.y) < 30, sp = (Eq.SP[c.sp].bi > 5 ? 15 : 12) * (near ? 0.3 : 1);
      c._x += (dx / d) * sp * dt; c._y += (dy / d) * sp * dt; if (Math.abs(dx) > 2) c._d = dx > 0 ? 1 : -1;
    });
  }

  // ---------- nursery layout ----------
  function nurseryInfo(G) {
    const w = R.width('lodge'), nb = L().bedCount(), x0 = w - 104;
    return { nb, x0, pos: (i) => { if (i < nb) { const col = i % 3, row = Math.floor(i / 3); return { x: x0 + 8 + col * 30, y: row ? 104 : 144 }; } const j = i - nb; return { x: x0 + 8 + (j % 4) * 22, y: 150 }; } };
  }

  // ---------- drawing ----------
  const WALL = [['#1f5a44', '#12392f'], ['#a8794a', '#6e4a2a'], ['#b98a56', '#7a532d'], ['#b9b4a0', '#7c7a6a']];
  // driftwood planks, rope lashings, hanging seaweed and shells: the den walls (v0.16)
  function woodWalls(ctx, ox, w, den, t) {
    const pale = den === 4, RH = 17, rows = Math.ceil(FLOOR / RH);
    for (let r = 0; r < rows; r++) {
      const y = r * RH; let x = -((r * 67) % 141);
      while (x < w) {
        const len = 120 + ((r * 41 + x * 3) % 110), k = Math.sin((r + 3) * 12.9898 + x * 0.7) * 43758.5, u = k - Math.floor(k);
        const a = pale ? 206 + u * 26 : 120 + u * 44, g = pale ? 182 + u * 24 : 84 + u * 30, b = pale ? 140 + u * 20 : 50 + u * 20;
        ctx.fillStyle = 'rgb(' + (a | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; const x0 = Math.max(0, x), x1 = Math.min(w, x + len - 0.8);
        if (x1 > x0) { ctx.fillRect(ox + x0, y, x1 - x0, RH - 1); ctx.strokeStyle = 'rgba(60,36,14,0.22)'; ctx.lineWidth = 0.5; for (let gy = 3; gy < RH - 2; gy += 4) { ctx.beginPath(); ctx.moveTo(ox + x0, y + gy + u * 1.5); ctx.bezierCurveTo(ox + x0 + (x1 - x0) * 0.3, y + gy - 1.5, ox + x0 + (x1 - x0) * 0.7, y + gy + 1.5, ox + x1, y + gy); ctx.stroke(); } }
        if (u > 0.78 && x > 0 && x + len < w) { ctx.strokeStyle = 'rgba(40,24,10,0.45)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(ox + x + len * 0.5, y + 8, 2.6, 1.8, 0, 0, TAU); ctx.stroke(); }
        x += len;
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; for (let r = 0; r < rows; r++) ctx.fillRect(ox, r * RH + RH - 1, w, 1);
    // rope bands with knots
    for (let x = 46; x < w; x += 92) { ctx.fillStyle = '#c9b27a'; ctx.fillRect(ox + x, 0, 2.6, FLOOR); ctx.fillStyle = '#a8905a'; for (let y = 4; y < FLOOR; y += 9) ctx.fillRect(ox + x - 0.4, y, 3.4, 1.4); }
    // seaweed garlands and shells
    for (let x = 20; x < w; x += 58) {
      ctx.strokeStyle = '#3f8f52'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(ox + x, 8); ctx.quadraticCurveTo(ox + x + 20, 26 + Math.sin(t * 1.3 + x) * 2, ox + x + 40, 8); ctx.stroke();
      ctx.fillStyle = '#5fbf78'; for (let k = 1; k < 5; k++) { const px = ox + x + k * 8, py = 8 + Math.sin(k * 0.78) * 16; ctx.beginPath(); ctx.ellipse(px, py + 3, 1.6, 4.5, Math.sin(t * 1.6 + k) * 0.25, 0, TAU); ctx.fill(); }
    }
    for (let x = 70; x < w - 20; x += 126) {
      const sy = 96 + ((x * 7) % 3) * 6; ctx.fillStyle = '#ff8a6a'; ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - 1.57; ctx.lineTo(ox + x + Math.cos(a) * 5, sy + Math.sin(a) * 5); ctx.lineTo(ox + x + Math.cos(a + 0.63) * 2, sy + Math.sin(a + 0.63) * 2); } ctx.fill();
      ctx.fillStyle = '#fff1d2'; ctx.beginPath(); ctx.arc(ox + x + 22, sy + 8, 3.4, Math.PI, 0); ctx.fill(); ctx.fillRect(ox + x + 18.6, sy + 8, 6.8, 1);
    }
    if (pale) {   // bleached whale-rib arches with coral inlay and glowing pearls
      ctx.strokeStyle = 'rgba(250,240,214,0.85)'; ctx.lineWidth = 3;
      for (let x = 0; x < w; x += 92) { ctx.beginPath(); ctx.moveTo(ox + x, FLOOR); ctx.quadraticCurveTo(ox + x + 46, -30, ox + x + 92, FLOOR); ctx.stroke(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let x = 46; x < w; x += 92) { const a = 0.5 + 0.2 * Math.sin(t * 2 + x); const gg = ctx.createRadialGradient(ox + x, 24, 0, ox + x, 24, 26); gg.addColorStop(0, 'rgba(190,240,255,' + a + ')'); gg.addColorStop(1, 'rgba(190,240,255,0)'); ctx.fillStyle = gg; ctx.fillRect(ox + x - 26, 0, 52, 52); } ctx.restore();
    }
  }
  function postWood(ctx, x, den, t) {
    ctx.fillStyle = den === 4 ? '#c8b48a' : '#6e4a26'; ctx.fillRect(x, 0, 8, FLOOR);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x + 5.5, 0, 2.5, FLOOR);
    ctx.fillStyle = '#c9b27a'; for (let y = 16; y < FLOOR; y += 34) ctx.fillRect(x - 0.5, y, 9, 3);
    ctx.strokeStyle = '#3f8f52'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + 4, 8); ctx.bezierCurveTo(x - 3, 40, x + 10, 70, x + 2 + Math.sin(t) * 2, 104); ctx.stroke();
  }
  function lodgeBack(ctx, cam, t, G) {
    const lv = L().lv, den = lv.den, w = R.width('lodge'), ox = -cam.x;
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, WALL[den - 1][0]); g.addColorStop(1, WALL[den - 1][1]);
    ctx.fillStyle = g; ctx.fillRect(ox, 0, w, FLOOR);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 0.5;
    if (den >= 2) woodWalls(ctx, ox, w, den, t);
    else { ctx.strokeStyle = '#3c9a60'; ctx.lineWidth = 3.2; for (let x = 6; x < w; x += 22) { ctx.beginPath(); ctx.moveTo(ox + x, FLOOR); ctx.quadraticCurveTo(ox + x + Math.sin(t + x) * 4, 80, ox + x + 4 + Math.sin(t * 0.8 + x) * 5, 6); ctx.stroke(); } }
    if (OG.moves) OG.moves.drawRoom(ctx, cam, t, G, w);
    // round windows onto the sea
    for (let x = 90; x < w - 40; x += 110) { const wy = 48; ctx.fillStyle = 'rgba(120,205,240,0.6)'; ctx.strokeStyle = '#4e321a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(ox + x, wy, 12, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(ox + x - 12, wy); ctx.lineTo(ox + x + 12, wy); ctx.moveTo(ox + x, wy - 12); ctx.lineTo(ox + x, wy + 12); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(ox + x - 4, wy - 4, 4, 0, TAU); ctx.fill(); }
    if (den >= 3) { ctx.fillStyle = den === 4 ? '#8a6a44' : '#6e4a26'; ctx.fillRect(ox, 0, w, 8); for (let x = 20; x < w; x += 70) ctx.fillRect(ox + x, 0, 5, 20); }
    if (den === 4) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.25 + 0.08 * Math.sin(t * 2); for (const x of [w * 0.3, w * 0.7]) { const gg = ctx.createRadialGradient(ox + x, 14, 0, ox + x, 14, 40); gg.addColorStop(0, 'rgba(190,240,255,' + a + ')'); gg.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = gg; ctx.fillRect(ox + x - 40, 0, 80, 60); } ctx.restore(); }
    // floor
    const fg = ctx.createLinearGradient(0, FLOOR, 0, VH); fg.addColorStop(0, den === 4 ? '#e2d2a0' : '#d9c48f'); fg.addColorStop(1, den === 4 ? '#b09a62' : '#a8905a');
    ctx.fillStyle = fg; ctx.fillRect(ox, FLOOR, w, VH - FLOOR); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(ox, FLOOR, w, 1.2);
    // pillars at the edges
    postWood(ctx, ox - 2, den, t); postWood(ctx, ox + w - 6, den, t);
  }
  function station(ctx, s, cam, t, G) {
    const x = s.x - cam.x, lv = L().lv, den = lv.den;
    if (s.k === 'door') {
      ctx.fillStyle = '#2b1d10'; ctx.beginPath(); ctx.roundRect(x - 13, 106, 26, 52, [13, 13, 0, 0]); ctx.fill();
      const g = ctx.createLinearGradient(0, 106, 0, 158); g.addColorStop(0, 'rgba(150,225,255,0.9)'); g.addColorStop(1, 'rgba(60,150,210,0.7)'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x - 10, 110, 20, 48, [10, 10, 0, 0]); ctx.fill();
      ctx.strokeStyle = '#a87d4a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.roundRect(x - 13, 106, 26, 52, [13, 13, 0, 0]); ctx.stroke();
    } else if (s.k === 'bench') {
      ctx.fillStyle = '#8a5f32'; ctx.strokeStyle = '#3e2a16'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(x - 17, 130, 34, 5, 1.2); ctx.fill(); ctx.stroke(); ctx.fillRect(x - 15, 135, 3, 23); ctx.fillRect(x + 12, 135, 3, 23);
      ctx.strokeStyle = '#d9b784'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 6, 129); ctx.lineTo(x + 2, 121); ctx.stroke(); ctx.fillStyle = '#b9c4cf'; ctx.fillRect(x - 0.5, 117, 7, 4);
            const sv = L().salves; for (let k = 0; k < L().salveMax(); k++) { ctx.fillStyle = k < sv ? '#7fe08f' : 'rgba(255,255,255,0.18)'; ctx.strokeStyle = '#2d6a3a'; ctx.beginPath(); ctx.roundRect(x + 6 + k * 5, 123, 4, 7, 1.2); ctx.fill(); ctx.stroke(); }
    } else if (s.k === 'pantry') {
      const cap = L().pantryCap(), has = lv.pantry >= 2;
      ctx.fillStyle = '#8a5f32'; ctx.strokeStyle = '#3e2a16'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(x - 16, 84, 32, 74, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3e2a16'; for (let r = 0; r < 3; r++) ctx.fillRect(x - 14, 88 + r * 23, 28, 19);
      ctx.fillStyle = '#a57a48'; for (let r = 1; r <= 3; r++) ctx.fillRect(x - 15, 88 + r * 23 - 3, 30, 2);
      for (let k = 0; k < (has ? cap : 0); k++) { const it = L().pantry[k], px = x - 9 + (k % 3) * 9, py = 104 + Math.floor(k / 3) * 23; if (it) OG.drawItem(ctx, it, px, py, 0.62, t); else { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(px, py - 2, 2.4, 0, TAU); ctx.fill(); } }
      if (!has) { OG.hud._h.text(ctx, 'empty', x, 118, 4.6, 'rgba(255,255,255,0.5)', 'center'); }
    } else if (s.k === 'hearth') {
      ctx.fillStyle = '#8b8577'; ctx.strokeStyle = '#4a463c'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.roundRect(x - 20, 138, 40, 20, [10, 10, 1, 1]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a1410'; ctx.beginPath(); ctx.roundRect(x - 13, 144, 26, 14, [7, 7, 0, 0]); ctx.fill();
      const fl = L().lv.lamp >= 2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rad = 34 + 14 * L().lv.lamp, a = 0.4 + 0.1 * Math.sin(t * 6); const gg = ctx.createRadialGradient(x, 150, 0, x, 150, rad); gg.addColorStop(0, 'rgba(255,190,90,' + a + ')'); gg.addColorStop(1, 'rgba(255,140,50,0)'); ctx.fillStyle = gg; ctx.fillRect(x - rad, 150 - rad, rad * 2, rad * 2); ctx.restore();
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(x - 7, 158); ctx.quadraticCurveTo(x - 3, 146 - Math.sin(t * 9) * 2, x, 141); ctx.quadraticCurveTo(x + 4, 147, x + 7, 158); ctx.fill();
      ctx.fillStyle = '#fff2a0'; ctx.beginPath(); ctx.moveTo(x - 3, 158); ctx.quadraticCurveTo(x, 148, x + 3, 158); ctx.fill();
      ctx.fillStyle = '#e8d2a0'; E(ctx, x + 30, 157, 12, 2.6); ctx.fill(); ctx.strokeStyle = 'rgba(90,60,20,0.5)'; ctx.lineWidth = 0.4; ctx.stroke();
      if (fl) { const ly = 30; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, ly); ctx.stroke(); const pg = ctx.createRadialGradient(x, ly + 2, 0.3, x, ly + 2, 5); pg.addColorStop(0, '#fff'); pg.addColorStop(1, '#ffd98a'); ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(x, ly + 3, 4.4, 0, TAU); ctx.fill(); }
    } else if (s.k === 'table') {
      ctx.fillStyle = '#9a6a3a'; ctx.strokeStyle = '#3e2a16'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(x - 20, 128, 40, 4, 1); ctx.fill(); ctx.stroke(); ctx.fillRect(x - 17, 132, 3, 26); ctx.fillRect(x + 14, 132, 3, 26);
      ctx.fillStyle = '#efe0b0'; ctx.strokeStyle = '#a88a4a'; ctx.beginPath(); ctx.roundRect(x - 15, 121, 30, 8, 1); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c0452e'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x + 3, 123); ctx.lineTo(x + 8, 127); ctx.moveTo(x + 8, 123); ctx.lineTo(x + 3, 127); ctx.stroke();
      ctx.fillStyle = '#6fb0d8'; ctx.fillRect(x - 13, 123, 8, 4); ctx.fillStyle = '#7fae6a'; ctx.fillRect(x - 5, 123, 5, 4);
    } else if (s.k === 'wife') {
      const F = OG.family; F.drawOtter(ctx, x, 140 + Math.sin(t * 1.4) * 1.5, -1, t, 1.15, true);
      const hp = F.st.happy; for (let k = 0; k < 3; k++) { const u = (t * 0.35 + k / 3) % 1; if (hp > 0.4 - k * 0.1) F.heart(ctx, x + Math.sin(u * 6 + k) * 6, 122 - u * 20, 2 * (1 - u * 0.4), 'rgba(255,120,170,' + (1 - u) + ')'); }
    } else if (s.k === 'garden') {
      const lvg = lv.garden, F = OG.family, n = F.gardenStock();
      ctx.fillStyle = '#8a5f32'; ctx.strokeStyle = '#3e2a16'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(x - 20, 144, 40, 14, 1.5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a3420'; ctx.fillRect(x - 18, 145, 36, 4);
      for (let k = 0; k < (lvg >= 2 ? 3 + lvg : 0); k++) { const px = x - 15 + k * (30 / (2 + lvg)), hh = 8 + ((k * 7) % 9) + lvg * 2; ctx.strokeStyle = k % 2 ? '#3f9f5a' : '#5fbf78'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, 146); ctx.quadraticCurveTo(px + Math.sin(t * 1.5 + k) * 3, 146 - hh * 0.6, px + Math.sin(t * 1.5 + k + 1) * 3.4, 146 - hh); ctx.stroke(); if (lvg >= 3 && k % 2) { ctx.fillStyle = '#ff8fae'; ctx.beginPath(); ctx.arc(px + Math.sin(t * 1.5 + k + 1) * 3.4, 146 - hh, 2, 0, TAU); ctx.fill(); } }
      if (lvg < 2) OG.hud._h.text(ctx, 'empty', x, 152, 4.2, 'rgba(255,255,255,0.55)', 'center');
      if (n) { ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.arc(x, 118 + Math.sin(t * 4) * 1.2, 5.4, 0, TAU); ctx.fill(); OG.hud._h.text(ctx, 'x' + n, x, 118.5 + Math.sin(t * 4) * 1.2, 4.6, '#2d6a3a', 'center'); }
    } else if (s.k === 'vanity') {
      const lvv = lv.vanity; ctx.fillStyle = '#9a6a3a'; ctx.strokeStyle = '#3e2a16'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(x - 13, 140, 26, 18, 1.5); ctx.fill(); ctx.stroke();
      if (lvv >= 2) { ctx.fillStyle = 'rgba(190,235,255,0.85)'; ctx.strokeStyle = '#d9b784'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, 116, 10, 14, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(x - 3.4, 111, 1.6, 5, 0.4, 0, TAU); ctx.fill(); for (let k = 0; k < lvv; k++) { ctx.fillStyle = '#fff6ff'; ctx.beginPath(); ctx.arc(x - 8 + k * 5.4, 139, 1.8, 0, TAU); ctx.fill(); } } else OG.hud._h.text(ctx, 'empty', x, 150, 4.2, 'rgba(255,255,255,0.55)', 'center');
    } else if (s.k === 'nook') {
      const kids = OG.family.kids(), n = OG.family.nookStock(); ctx.fillStyle = '#c59a62'; ctx.strokeStyle = '#3e2a16'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(x - 17, 144, 34, 14, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffb0cc'; ctx.fillRect(x - 15, 146, 30, 4);
      for (let k = 0; k < kids; k++) OG.family.drawOtter(ctx, x - 9 + k * 9, 141 + Math.sin(t * 2 + k * 1.7) * 2, 1, t + k, 0.5, false);
      if (!kids) OG.hud._h.text(ctx, 'empty', x, 152, 4.2, 'rgba(255,255,255,0.6)', 'center');
      if (n) { ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.arc(x, 124 + Math.sin(t * 4) * 1.2, 5.4, 0, TAU); ctx.fill(); OG.hud._h.text(ctx, '' + n, x, 124.5 + Math.sin(t * 4) * 1.2, 4.6, '#a06a10', 'center'); }
    } else if (s.k === 'harvest' || s.k === 'feedall') {
      const hv = s.k === 'harvest', Eq = Eg(), n = hv ? Eq.readyCount() + Eq.reefStock() : G.pouch.length;
      ctx.fillStyle = '#6a4a28'; ctx.strokeStyle = '#3a2610'; ctx.lineWidth = 0.6; ctx.fillRect(x - 1, 128, 2, 24); ctx.beginPath(); ctx.roundRect(x - 17, 118, 34, 12, 2); ctx.fill(); ctx.stroke();
      OG.hud._h.text(ctx, hv ? 'COLLECT ALL' : 'FEED ALL', x, 124.4, 4.2, '#fff4cf', 'center');
      ctx.fillStyle = hv ? '#c9a45a' : '#d0706a'; ctx.strokeStyle = '#3a2610'; ctx.beginPath(); ctx.ellipse(x, 152, 11, 5, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * 4, 149); ctx.lineTo(x + k * 4.4, 156); ctx.stroke(); }
      if (n) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x + 15, 112 + Math.sin(t * 4) * 1.2, 5, 0, TAU); ctx.fill(); OG.hud._h.text(ctx, '' + n, x + 15, 112.4 + Math.sin(t * 4) * 1.2, 4.6, hv ? '#a06a10' : '#a03a3a', 'center'); }
    } else if (s.k === 'slot') {
      const sl = Eg().slots[s.i];
      ctx.fillStyle = '#6a4a28'; ctx.strokeStyle = '#3a2610'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(x - 13, 124, 26, 6, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a6a3c'; E(ctx, x, 122, 11, 4); ctx.fill(); ctx.stroke();
      if (sl) { Eg().drawEgg(ctx, x, 116, sl.sp, 1.1, true, t); const left = Math.max(0, sl.at - Date.now()), tot = Eg().SP[sl.sp].hatch, pr = 1 - left / tot; ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x - 10, 133, 20, 2.4); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 10, 133, 20 * clamp(pr, 0, 1), 2.4); if (left <= 0) OG.hud._h.text(ctx, 'waiting for room', x, 141, 4, '#ffb7a3', 'center'); }
    }
  }
  function nursery(ctx, cam, t, G) {
    const info = nurseryInfo(G), hp = G.pups.filter((p) => p.st === 2), nb = info.nb;
    // big nursery nook
    ctx.fillStyle = 'rgba(255,235,200,0.08)'; ctx.fillRect(info.x0 - 10 - cam.x, 92, 110, 66);
    OG.hud._h.text(ctx, 'Nursery', info.x0 + 45 - cam.x, 88, 5, 'rgba(255,250,220,0.8)', 'center');
    if (nb > 3) { ctx.fillStyle = '#9a7040'; ctx.fillRect(info.x0 - 8 - cam.x, 115, 92, 2.6); }
    for (let k = 0; k < nb; k++) { const q = info.pos(k), sx = q.x - cam.x, by = q.y; ctx.fillStyle = ['#8fb8ff', '#ffb0c8', '#b8e6a0'][k % 3]; ctx.strokeStyle = 'rgba(40,30,60,0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.roundRect(sx - 12, by + 2, 24, 7, 2.4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(sx - 11.5, by - 2, 9, 5, 2); ctx.fill(); }
    hp.forEach((p, i) => {
      const q = info.pos(i), sx = q.x - cam.x, sy = q.y - 4 + (p.joy > 0.5 ? Math.sin(t * 3 + p.ph) * 0.8 : 0);
      OG.drawPup(ctx, sx, sy, i % 2 ? 1 : -1, t, p.ph, false, 1.1);
      if (i < nb) { const z = (t * 0.6 + i * 0.37) % 1; ctx.fillStyle = 'rgba(255,255,255,' + (0.9 - z * 0.9) + ')'; ctx.font = 'bold 4.4px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('z', sx + 7 + z * 3, sy - 8 - z * 5); }
      if (p.joy < 0.3) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(sx, sy - 16, 3.6, 0, TAU); ctx.fill(); OG.drawClam(ctx, sx, sy - 15.4, 0.38, undefined, true); }
      else { const jw = 12; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(sx - jw / 2, sy + 8, jw, 1.6); ctx.fillStyle = p.joy > 0.6 ? '#ff8fb0' : '#ffc05a'; ctx.fillRect(sx - jw / 2, sy + 8, jw * p.joy, 1.6); }
    });
    if (!hp.length) OG.hud._h.text(ctx, 'Bring baby otters home!', info.x0 + 45 - cam.x, 130, 4.6, 'rgba(255,255,255,0.6)', 'center');
  }
  function aquaBack(ctx, cam, t, G) {
    const gm = aquaGeom(), w = gm.w, ox = -cam.x, Eq = Eg();
    let g = ctx.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, '#1d4a68'); g.addColorStop(1, '#0c2a44'); ctx.fillStyle = g; ctx.fillRect(ox, 0, w, FLOOR);
    // the big tank
    const tx = ox + gm.tx, tw = gm.tw;
    g = ctx.createLinearGradient(0, 14, 0, FLOOR); g.addColorStop(0, '#5fd0ee'); g.addColorStop(0.5, '#2a9fd0'); g.addColorStop(1, '#125a90'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(tx, 14, tw, FLOOR - 14, 12); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.roundRect(tx, 14, tw, FLOOR - 14, 12); ctx.clip();
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#fff'; for (let k = 0; k < Math.floor(tw / 62); k++) { const rx = tx + 30 + k * 62 + Math.sin(t * 0.4 + k) * 8; ctx.beginPath(); ctx.moveTo(rx, 14); ctx.lineTo(rx + 22, 14); ctx.lineTo(rx + 52, FLOOR); ctx.lineTo(rx + 6, FLOOR); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1;
    ctx.fillStyle = '#d9c48f'; ctx.fillRect(tx, FLOOR - 12, tw, 14);
    const cols = ['#ff7fa6', '#ffb14a', '#5fe0c0', '#c48aff']; for (let k = 0; k < Math.floor(tw / 31); k++) { const cx = tx + 16 + k * 31; ctx.strokeStyle = cols[k % 4]; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, FLOOR - 10); ctx.quadraticCurveTo(cx + Math.sin(t + k) * 3, FLOOR - 24, cx + (k % 2 ? 6 : -6), FLOOR - 32 - (k % 3) * 6); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#c9d8e2'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.roundRect(tx, 14, tw, FLOOR - 14, 12); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(tx + 14, 24); ctx.lineTo(tx + 14, 70); ctx.stroke();
    // floor + left wall
    ctx.fillStyle = '#c9b383'; ctx.fillRect(ox, FLOOR, w, VH - FLOOR); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(ox, FLOOR, w, 1.2);
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(ox + 44, 126, Math.max(1, Eq.slotCount()) * 34 + 6, 4);
    // creature log board
    const bx = ox + 48, by = 22, cols2 = 6; OG.hud._h.panel(ctx, bx, by, 148, 72);
    OG.hud._h.text(ctx, 'Creature log', bx + 74, by + 9, 5.2, '#fff4cf', 'center');
    Eq.SP.forEach((s, i) => {
      const cx = bx + 14 + (i % cols2) * 24, cy = by + 24 + Math.floor(i / cols2) * 24, k = Eq.known[s.id];
      ctx.fillStyle = k ? 'hsl(' + s.hue + ',60%,72%)' : 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, 8.6, 0, TAU); ctx.fill();
      if (k) { const n = Eq.tank.filter((c) => c.sp === s.id).length; Eq.drawEgg(ctx, cx, cy - 0.5, s.id, 0.95, false, t); if (n) OG.hud._h.text(ctx, 'x' + n, cx + 7, cy + 9, 4, '#fff', 'center'); } else OG.hud._h.text(ctx, '?', cx, cy + 0.6, 6, 'rgba(255,255,255,0.5)', 'center');
    });
  }
  function drawCre(ctx, cam, t, G) {
    const Eq = Eg(), now = Date.now();
    for (const c of Eq.tank) {
      if (c._x === undefined) continue; const s = Eq.SP[c.sp], ad = Eq.isAdult(c), sx = c._x - cam.x, sy = c._y + Math.sin(t * 1.3 + c._ph) * 1.5;
      if (G.rnear && G.rnear.c === c) {
        ctx.strokeStyle = 'rgba(255,244,160,0.85)'; ctx.lineWidth = 0.8; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.ellipse(sx, sy + 1, 14, 10, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        const mins = Math.max(1, Math.ceil(((ad ? c.next : c.adultAt) - now) / 60000)), tx2 = s.name + (c.ready > 0 ? ': gift ready!' : ad ? ': next gift in ' + mins + ' min' : ' (baby): grown up in ' + mins + ' min');
        OG.hud._h.panel(ctx, sx - 2 - tx2.length * 1.55, sy + 13, tx2.length * 3.1 + 4, 9); OG.hud._h.text(ctx, tx2, sx, sy + 18, 4, '#fff', 'center');
      }
      ctx.save(); ctx.translate(sx, sy); const sc = s.sc * (ad ? 1 : 0.62); ctx.scale(sc, sc);
      s.draw(ctx, 0, 0, c._d, t, c._ph, 1); ctx.restore();
      if (c.ready > 0) { const b = Math.sin(t * 4 + c._ph) * 1.2; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(sx, sy - 15 + b, 4.4, 0, TAU); ctx.fill(); OG.lodge.icon(ctx, OG.lodge.MATS[s.prod].id, sx, sy - 15 + b, 0.75); OG.hud._h.text(ctx, 'x' + c.ready * s.n, sx + 7, sy - 10 + b, 4, '#fff4c0', 'left'); }
      else if (!ad) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx - 7, sy + 11, 14, 1.8); ctx.fillStyle = '#7fe08f'; ctx.fillRect(sx - 7, sy + 11, 14 * clamp(1 - (c.adultAt - now) / s.grow, 0, 1), 1.8); }
    }
  }
  function prompt(ctx, sx, sy, G, label, t) {
    const h = OG.hud._h, w = 16 + label.length * 3.2;
    sy += Math.sin(t * 3); h.rr(ctx, sx - w / 2, sy - 6.5, w, 13, 4); ctx.fillStyle = 'rgba(6,28,56,0.7)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5; ctx.stroke();
    OG.drawGlyph(ctx, sx - w / 2 + 7, sy, G.device, 'action', 0.9); h.text(ctx, label, sx - w / 2 + 14, sy + 0.4, 5, '#fff', 'left');
  }
  function mapPanel(ctx, G, t) {
    const h = OG.hud._h, x = 18, y = 42, w = 284, ph = 96;
    h.panel(ctx, x - 6, y - 16, w + 12, ph + 26); h.text(ctx, 'Map table', VW / 2, y - 6, 6.4, '#fff4cf', 'center');
    const X = (wx) => x + (wx / W) * w, lv = L().lv.table;
    const cols = ['#8fdcf0', '#2f9a62', '#e0708f', '#8a7a4a', '#2a3a8a', '#c9a64a', '#cfe8f6'];
    OG.BIOMES.forEach((bm, i) => { ctx.fillStyle = cols[i]; ctx.fillRect(X(i ? bm.x0 : 0), y + 18, X(bm.x1) - X(i ? bm.x0 : 0) + 0.3, 12); h.text(ctx, bm.name.split(' ')[0], (X(i ? bm.x0 : 0) + X(bm.x1)) / 2, y + 12, 3.6, 'rgba(255,255,255,0.8)', 'center'); });
    ctx.fillStyle = 'rgba(10,12,30,0.85)'; OG.caves.forEach((c) => ctx.fillRect(X(c.x0), y + 21, Math.max(1.5, X(c.x1) - X(c.x0)), 6));
    const dot = (wx, row, col, r) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(wx), y + 38 + row * 7, r || 1.6, 0, TAU); ctx.fill(); };
    const key = (row, col, txt) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 4, y + 38 + row * 7, 1.6, 0, TAU); ctx.fill(); h.text(ctx, txt, x + 9, y + 38.4 + row * 7, 3.8, 'rgba(255,255,255,0.75)', 'left'); };
    key(0, '#fff', 'rafts'); key(1, '#ffd24a', 'treasure'); key(2, '#ff9a4a', 'lost pups'); key(3, '#ff6a3a', 'volcanoes');
    OG.RAFTS.forEach((rx) => dot(rx, 0, '#fff', 1.8)); OG.chests.forEach((c) => { if (!c.open) dot(c.x, 1, '#ffd24a'); });
    G.pups.forEach((p) => { if (p.st === 0) dot(p.hx, 2, '#ff9a4a'); }); OG.danger.volcanoes.forEach((v) => dot(v.x, 3, '#ff6a3a', 2));
    if (lv >= 3) { key(4, '#ff7fa4', 'new pals'); key(5, '#8dff8a', 'ring rallies'); key(6, '#fff', 'egg nests'); OG.extras.pals.forEach((p) => { if (!p.friend) dot(p.x, 4, '#ff7fa4'); }); OG.extras.rallies.forEach((q) => { if (!q.done) dot(q.rings[0].x, 5, '#8dff8a'); }); Eg().nests.forEach((n) => { if (Eg().known[n.sp] && Eg().present(n)) dot(n.x, 6, 'hsl(' + Eg().SP[n.sp].hue + ',90%,70%)'); }); }
    h.text(ctx, 'Press A to close', VW / 2, y + ph + 4, 4.6, '#bfe8ff', 'center');
    dot(G.ox || 0, 7, '#ffb347', 2.4); h.text(ctx, 'you', X(G.ox || 0) + 5, y + 38 + 49.4, 3.8, '#ffb347', 'left');
  }
  R.draw = function (ctx, cam, t, G) {
    ctx.fillStyle = '#0a2a3e'; ctx.fillRect(0, 0, VW, VH);
    if (!G.room) return;
    if (OG.zones.active(G)) { OG.zones.room(ctx, t, G); return; }
    if (OG.land.active(G)) { OG.land.room(ctx, t, G); return; }
    const w = R.width(G.room); cam.y = 0; cam.x = w > VW ? clamp(R.pos.x - VW / 2 + R.pos.face * 20, 0, w - VW) : -(VW - w) / 2;
    if (G.room === 'lodge') { lodgeBack(ctx, cam, t, G); for (const s of stations(G)) station(ctx, s, cam, t, G); nursery(ctx, cam, t, G); }
    else { aquaBack(ctx, cam, t, G); for (const s of stations(G)) station(ctx, s, cam, t, G); drawCre(ctx, cam, t, G); }
    const P = R.pos, sx = P.x - cam.x, sy = P.y + (R.nap ? Math.sin(t * 1.5) * 0.6 : 0);
    OG.drawOtter(ctx, { x: sx, y: sy, face: P.face, tilt: R.nap ? 0.2 : P.tilt, phase: P.anim, flip: R.nap ? 1 : 0, moving: P.moving, shiver: G.belly < 0.2, t });
    const n = G.rnear; if (n && !R.nap && !R.mapOpen) prompt(ctx, n.x - cam.x, Math.min(n.y, P.y) - 22, G, n.label, t);
    if (G.room === 'aqua') {
      const Eq = Eg(), h = OG.hud._h, ln = 'Tank ' + Eq.tank.length + '/' + Eq.tankCap() + '   Nests ' + Eq.slots.filter(Boolean).length + '/' + Eq.slotCount() + '   Eggs carried ' + Eq.bag.length + '   Ready ' + Eq.readyCount() + (Eq.reefStock() ? '   Reef bed ' + Eq.reefStock() : '');
      h.panel(ctx, VW / 2 - 104, 160, 208, 13); h.text(ctx, ln, VW / 2, 166.6, 4.6, '#fff4cf', 'center');
    }
    if (R.mapOpen) mapPanel(ctx, G, t);
  };
  R.overlay = function (ctx) { if (!R.trans) return; const a = Math.sin(Math.PI * clamp(R.trans.t / 0.6, 0, 1)); ctx.fillStyle = 'rgba(6,24,40,' + clamp(a * 1.3, 0, 1) + ')'; ctx.fillRect(0, 0, VW, VH); };
})();
