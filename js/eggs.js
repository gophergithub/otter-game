// Creature eggs and the aquarium's living collection (v0.12).
// Rare nests hide in each zone. Bring an egg to the Aquarium, hatch it, feed it, and grown-ups make rare materials.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const { SURF, VW } = OG.C;
  const B = OG.BIOMES;
  const Eg = (OG.eggs = {});
  const MIN = 60000, EPOCH = 40 * MIN, FCAP = 3;
  const hash = (a, b) => { let h = Math.imul(a + 3, 374761393) ^ Math.imul(b + 11, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
  const F = () => OG.fauna;

  // species: zone, chance that a nest holds an egg in any 40 min window, product material index, minutes to hatch / grow / make one product
  const SP = [
    { id: 0, name: 'Seahorse', bi: 0, p: 50, prod: 1, n: 1, hue: 320, hint: 'in the weedy Shallows', sc: 1.0, draw: (c, x, y, d, t, ph, s) => { c.save(); c.scale(d, 1); F().seahorse(c, 0, 0, t, ph, 320); c.restore(); } },
    { id: 1, name: 'Sea Turtle', bi: 1, p: 40, prod: 0, n: 1, hue: 130, hint: 'on a sunny shore', sc: 0.8, draw: (c, x, y, d, t, ph) => F().turtle(c, 0, 0, d, t, ph) },
    { id: 2, name: 'Pufferfish', bi: 2, p: 33, prod: 2, n: 1, hue: 50, hint: 'in a coral cave', sc: 1.0, draw: (c, x, y, d, t, ph) => F().puffer(c, 0, 0, d, t, ph) },
    { id: 3, name: 'Stingray', bi: 2, p: 30, prod: 2, n: 2, hue: 200, hint: 'on the open reef sand', sc: 0.8, draw: (c, x, y, d, t, ph) => F().ray(c, 0, 0, d, t, ph) },
    { id: 4, name: 'Octopus', bi: 3, p: 28, prod: 3, n: 1, hue: 15, hint: 'deep inside a wreck', sc: 0.8, draw: (c, x, y, d, t, ph) => F().octopus(c, 0, 0, 0.9, t, 15, ph) },
    { id: 5, name: 'Manta Ray', bi: 3, p: 24, prod: 3, n: 2, hue: 230, hint: 'near a hot volcano', sc: 0.6, draw: (c, x, y, d, t, ph) => F().manta(c, 0, 0, d, t, ph) },
    { id: 6, name: 'Glow Jelly', bi: 4, p: 20, prod: 4, n: 1, hue: 300, hint: 'in the glowing caves', sc: 1.0, draw: (c, x, y, d, t, ph) => OG.danger.jelly(c, 0, 0, 1.3, t, ph, OG.danger.JCOL[1]) },
    { id: 7, name: 'Dolphin', bi: 5, p: 16, prod: 4, n: 2, hue: 210, hint: 'on a deep-sea island', sc: 0.9, draw: (c, x, y, d, t, ph) => { c.save(); c.scale(d, 1); F().dolphin(c, 0, 0, Math.sin(t * 2 + ph) * 0.25, 0.85); c.restore(); } },
    { id: 8, name: 'Temple Seal', bi: 5, p: 16, prod: 5, n: 1, hue: 40, hint: 'among the ruins', sc: 0.9, draw: (c, x, y, d, t) => { c.save(); c.scale(d, 1); F().seal(c, 0, 0, 0.9, t); c.restore(); } },
    { id: 9, name: 'Penguin', bi: 6, p: 13, prod: 6, n: 1, hue: 200, hint: 'on the frozen shore', sc: 0.9, draw: (c, x, y, d, t, ph) => F().penguin(c, 0, 0, d, t, ph) },
    { id: 10, name: 'Narwhal', bi: 6, p: 10, prod: 6, n: 3, hue: 190, hint: 'in the iciest trench', sc: 0.6, draw: (c, x, y, d, t, ph) => F().narwhal(c, 0, 0, d, t, ph) },
    { id: 11, name: 'Anglerfish', bi: 4, p: 9, prod: 7, n: 1, hue: 280, hint: 'at the bottom of the first abyss', sc: 0.7, draw: (c, x, y, d, t, ph) => angler(c, d, t, ph) },
    { id: 12, name: 'Vampire Squid', bi: 5, p: 7, prod: 7, n: 1, hue: 340, hint: 'in the second abyss', sc: 0.7, draw: (c, x, y, d, t, ph) => vsquid(c, d, t, ph) },
    { id: 13, name: 'Ghost Dragonfish', bi: 6, p: 5, prod: 7, n: 2, hue: 190, hint: 'in the deepest abyss', sc: 0.55, draw: (c, x, y, d, t, ph) => dragon(c, d, t, ph) },
  ];
  function angler(c, d, t, ph) {
    c.save(); c.scale(d, 1); c.lineJoin = 'round';
    c.fillStyle = '#3a2a50'; c.strokeStyle = '#1a1028'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, 0, 11, 8, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-9, -1); c.lineTo(-17, -6 + Math.sin(t * 5 + ph) * 1.5); c.lineTo(-17, 6 - Math.sin(t * 5 + ph) * 1.5); c.lineTo(-9, 2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(4 + i * 1.6, 2); c.lineTo(5 + i * 1.6, 5.4); c.lineTo(6 + i * 1.6, 2); c.fill(); }
    c.fillStyle = '#ffe070'; c.beginPath(); c.arc(5.5, -2.4, 1.8, 0, TAU); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(5.8, -2.4, 0.8, 0, TAU); c.fill();
    c.strokeStyle = '#6a4c8a'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(2, -7.4); c.quadraticCurveTo(8, -16, 14, -9); c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(14, -9, 0, 14, -9, 9); g.addColorStop(0, 'rgba(255,240,150,0.95)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.fillRect(4, -19, 20, 20); c.restore();
    c.restore();
  }
  function vsquid(c, d, t, ph) {
    c.save(); c.scale(d, 1); c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = '#6a1a3a'; c.strokeStyle = '#2a0a18'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, -1, 8, 7, 0, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = '#8a2a52'; c.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 2, 4); c.quadraticCurveTo(i * 3 + Math.sin(t * 3 + i + ph) * 2.5, 10, i * 2.2 + Math.sin(t * 2 + i) * 3, 15); c.stroke(); }
    c.fillStyle = '#7fd0ff'; c.beginPath(); c.arc(-2.6, -2, 1.7, 0, TAU); c.arc(2.6, -2, 1.7, 0, TAU); c.fill();
    c.fillStyle = '#6a1a3a'; c.beginPath(); c.ellipse(-8, -4, 2.2, 3.4, -0.3, 0, TAU); c.ellipse(8, -4, 2.2, 3.4, 0.3, 0, TAU); c.fill();
    c.restore();
  }
  function dragon(c, d, t, ph) {
    c.save(); c.scale(d, 1); c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = '#1d3a52'; c.lineWidth = 4.6; c.beginPath(); for (let i = 0; i <= 10; i++) { const x = 10 - i * 3.2, y = Math.sin(t * 3 + ph + i * 0.7) * 2.6 * (i / 10 + 0.3); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.strokeStyle = '#4f8fb8'; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i <= 10; i++) { const x = 10 - i * 3.2, y = Math.sin(t * 3 + ph + i * 0.7) * 2.6 * (i / 10 + 0.3); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.fillStyle = '#2a4f6e'; c.beginPath(); c.ellipse(11, 0, 4.4, 3.2, 0, 0, TAU); c.fill();
    c.fillStyle = '#dff'; c.beginPath(); c.arc(12.6, -1, 0.9, 0, TAU); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(160,255,240,0.9)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(8 - i * 4.4, 1.8 + Math.sin(t * 3 + ph + i * 0.7) * 1.4, 0.8, 0, TAU); c.fill(); } c.restore();
    c.restore();
  }
  SP.forEach((s, i) => { const j = Math.min(i, 10); s.hatch = (5 + 2 * j) * MIN; s.grow = (8 + 2.5 * j) * MIN; s.every = (9 + 2 * j) * MIN; });
  Eg.SP = SP;

  // ---------- nests ----------
  const nests = [];
  {
    const fy = OG.floorY;
    const flat = (bi, f) => { const bm = B[bi]; for (let d = 0; d < 1400; d += 6) for (const sg of [1, -1]) { const x = bm.x0 + (bm.x1 - bm.x0) * f + sg * d; if (x < bm.x0 + 60 || x > bm.x1 - 60 || OG.nearCave(x) || OG.nearTrench(x, 40) || OG.RAFTS.some((rx) => Math.abs(rx - x) < 60) || Math.abs(fy(x + 8) - fy(x - 8)) > 8) continue; return { x, y: fy(x) - 6 }; } return null; };
    const cave = (bi, k) => { const cs = OG.caves.filter((c) => B.indexOf(OG.biomeAt(c.x0 + 5)) === bi), c = cs[Math.min(k, cs.length - 1)]; if (!c) return flat(bi, 0.5); const x = (c.x0 + c.x1) / 2 + (k ? 70 : -70); return { x, y: fy(x) - 6 }; };
    const trench = (bi) => { const tr = OG.TRENCHES[bi]; const x = tr.c + (tr.ab ? 80 : 16); return { x, y: fy(x) - 6 }; };
    const volc = (bi, sg) => { const v = OG.danger.volcanoes.find((q) => q.bi === bi); if (!v) return flat(bi, 0.6); const x = v.x + sg * 78; return { x, y: fy(x) - 6 }; };
    const isle = (bi) => { const q = OG.shore.islets[bi], x = q.x - 0.18 * q.w; return { x, y: OG.shore.topAt(x) - 4, land: true }; };
    const P = [[flat(0, 0.3), flat(0, 0.78)], [isle(1), isle(0)], [cave(2, 0), trench(2)], [flat(2, 0.42), flat(2, 0.82)], [cave(3, 0), trench(3)],
      [volc(3, -1), flat(3, 0.85)], [cave(4, 0), volc(4, 1)], [isle(4), trench(5)], [isle(5), cave(5, 0)], [isle(6), cave(6, 0)], [trench(6), volc(6, -1)]];
    const shaft = (tier, dx) => { const tr = OG.TRENCHES.find((q) => q.ab && q.ab.tier === tier), x = tr.c + dx; return { x, y: fy(x) - 6 }; };
    P.push([shaft(1, -12), shaft(1, 14)], [shaft(2, 12), shaft(2, -14)], [shaft(3, -12), shaft(3, 14)]);
    P.forEach((ps, sp) => ps.forEach((q, k) => nests.push({ id: nests.length, sp, k, x: q.x, y: q.y, land: !!q.land, got: -1 })));
  }
  Eg.nests = nests;
  const epochNow = () => Math.floor(Date.now() / EPOCH);

  // ---------- state ----------
  Eg.bag = [];           // eggs you are carrying (species ids)
  Eg.known = {};         // species you have discovered
  Eg.first = {};         // species whose first egg was collected
  Eg.slots = [];         // incubators: {sp, at}
  Eg.tank = [];          // creatures living in the aquarium
  Eg.cap = () => 3;
  Eg.slotCount = () => [0, 0, 2, 3, 4, 5, 6][OG.lodge.lv.aqua] || 0;
  Eg.tankCap = () => [0, 0, 4, 7, 10, 14, 18][OG.lodge.lv.aqua] || 0;
  Eg.yieldMul = () => 1 + 0.25 * Math.max(0, OG.lodge.lv.aqua - 2);   // bigger aquariums give more per gift
  Eg.speedMul = () => 1 + 0.08 * Math.max(0, OG.lodge.lv.aqua - 2);
  Eg.readyCap = () => 3 + (OG.lodge.lv.aqua >= 5 ? 1 : 0) + (OG.lodge.lv.aqua >= 6 ? 1 : 0);
  // the reef bed (aquarium level 3+): grows a material of each kind your grown-up creatures make
  const reefInt = () => [0, 0, 0, 22, 15, 11, 8][OG.lodge.lv.aqua] * MIN;
  Eg.reefAt = Date.now();
  Eg.reefStock = () => { const iv = reefInt(); return iv && Eg.tank.length ? Math.min(6, Math.floor((Date.now() - Eg.reefAt) / iv)) : 0; };
  Eg.readyCount = () => Eg.tank.reduce((a, c) => a + (c.ready > 0 ? 1 : 0), 0);
  Eg.collectAll = function (api) {
    const L = OG.lodge, got = {}; let n = 0;
    for (const c of Eg.tank) {
      if (c.ready <= 0) continue; const s = SP[c.sp], id = L.MATS[s.prod].id, want = Math.max(1, Math.round(c.ready * s.n * Eg.yieldMul())), add = Math.min(want, 24 - L.mats[id]);
      if (add <= 0) continue; L.mats[id] += add; c.ready = 0; got[id] = (got[id] || 0) + add; n++;
    }
    const rs = Eg.reefStock();
    if (rs) {
      const pool = [...new Set(Eg.tank.filter((c) => Eg.isAdult(c)).map((c) => SP[c.sp].prod))]; if (!pool.length) pool.push(1);
      for (let k = 0; k < rs; k++) { const m = L.MATS[pool[Math.floor(Math.random() * pool.length)]].id; if (L.mats[m] < 24) { L.mats[m]++; got[m] = (got[m] || 0) + 1; } }
      Eg.reefAt = Date.now();
    }
    const txt = Object.keys(got).map((k) => got[k] + ' ' + L.MATS.find((q) => q.id === k).name).join(', ');
    if (txt) { api.toast('Collected ' + txt); api.sfx('collect'); api.save(); } else api.toast(Eg.tank.length ? 'Nothing ready yet' : 'The tank is empty');
    return !!txt;
  };
  Eg.feedAll = function (api, G) {
    let fed = 0;
    for (const c of Eg.tank) { if (!G.pouch.length) break; if (Date.now() - c.fedAt < 60000) continue; const rank = api.takeSnack(); if (rank >= 0 && Eg.feed(c, rank)) fed++; }
    if (fed) { api.toast('Fed ' + fed + (fed > 1 ? ' creatures' : ' creature') + '. They perk up!'); api.sfx('eat'); api.save(); } else api.toast(G.pouch.length ? 'Everyone has eaten recently' : 'Bring snacks to feed the tank');
    return fed > 0;
  };
  const present = (n) => { if (n.got === epochNow()) return false; if (n.k === 0 && !Eg.first[n.sp]) return true; return hash(n.id, epochNow()) % 100 < SP[n.sp].p; };
  Eg.present = present;

  Eg.dump = () => ({ reefAt: Eg.reefAt, bag: Eg.bag, known: Eg.known, first: Eg.first, nests: nests.filter((n) => n.got >= 0).map((n) => [n.id, n.got]), slots: Eg.slots, tank: Eg.tank.map((c) => ({ sp: c.sp, t0: c.t0, adultAt: c.adultAt, next: c.next, ready: c.ready, fedAt: c.fedAt })) });
  Eg.load = (d) => {
    if (!d) return;
    if (typeof d.reefAt === 'number') Eg.reefAt = d.reefAt;
    if (Array.isArray(d.bag)) Eg.bag = d.bag.filter((x) => SP[x]).slice(0, 6);
    if (d.known) Eg.known = d.known; if (d.first) Eg.first = d.first;
    (d.nests || []).forEach((e) => { const n = nests[e[0]]; if (n) n.got = e[1]; });
    if (Array.isArray(d.slots)) Eg.slots = d.slots.map((s) => (s && SP[s.sp] ? { sp: s.sp, at: s.at } : null));
    if (Array.isArray(d.tank)) Eg.tank = d.tank.filter((c) => c && SP[c.sp]).map((c) => ({ sp: c.sp, t0: c.t0, adultAt: c.adultAt, next: c.next, ready: c.ready || 0, fedAt: c.fedAt || 0 }));
  };

  // ---------- feeding / products / releasing ----------
  Eg.isAdult = (c) => Date.now() >= c.adultAt;
  Eg.feed = function (c, rank) {
    const now = Date.now(); if (now - c.fedAt < 60000) return false;
    c.fedAt = now; const s = SP[c.sp];
    if (!Eg.isAdult(c)) { c.adultAt -= s.grow * (0.14 + 0.05 * rank); c.t0 -= s.grow * (0.14 + 0.05 * rank); }
    else c.next -= s.every * (0.2 + 0.05 * rank);
    return true;
  };
  Eg.collect = function (c, api) {
    if (c.ready <= 0) return false;
    const s = SP[c.sp], n = Math.max(1, Math.round(c.ready * s.n * Eg.yieldMul())); c.ready = 0;
    const L = OG.lodge, id = L.MATS[s.prod].id, add = Math.min(n, 24 - L.mats[id]);
    if (add <= 0) { api.toast('That bag is full!'); c.ready = Math.max(1, Math.ceil(n / s.n / Eg.yieldMul())); return false; }
    L.mats[id] += add; api.toast('+' + add + ' ' + L.MATS[s.prod].name + ' from your ' + s.name);
    return true;
  };
  Eg.release = function (c) { const i = Eg.tank.indexOf(c); if (i >= 0) Eg.tank.splice(i, 1); };
  Eg.place = function (slot, sp) { Eg.slots[slot] = { sp, at: Date.now() + SP[sp].hatch }; };

  Eg.update = function (dt, o, G, api, playing) {
    const now = Date.now();
    if (playing && !G.room) {
      for (const n of nests) {
        const d = Math.hypot(n.x - o.x, n.y - o.y);
        if (d < 70 && !Eg.known[n.sp]) { Eg.known[n.sp] = 1; api.toast('A ' + SP[n.sp].name + ' nest! Eggs show up here now and then'); api.sfx('chime'); api.save(); }
        if (d < 9 && (!n.land || G.onLand) && present(n)) {
          if (Eg.bag.length >= Eg.cap()) { if (G.t - (Eg.fullT || -9) > 3) { Eg.fullT = G.t; api.toast('Your egg basket is full!'); } continue; }
          n.got = epochNow(); Eg.bag.push(n.sp); Eg.first[n.sp] = 1; Eg.known[n.sp] = 1;
          api.sfx('perfect'); api.spark(n.x, n.y - 4, 22, '#ffffff', 42); api.banner(SP[n.sp].name + ' egg!', 'Take it to the Aquarium to hatch it'); api.save();
        }
      }
    }
    // incubators hatch when the timer is up and there is room in the tank
    Eg.slots.forEach((s, i) => {
      if (s && now >= s.at && Eg.tank.length < Eg.tankCap()) {
        const sp = SP[s.sp]; Eg.slots[i] = null;
        Eg.tank.push({ sp: s.sp, t0: now, adultAt: now + sp.grow, next: now + sp.grow + sp.every, ready: 0, fedAt: 0 });
        api.toast('Your ' + sp.name + ' egg hatched!'); api.sfx('chime'); api.save();
      }
    });
    for (const c of Eg.tank) {
      if (now < c.adultAt) continue; const s = SP[c.sp];
      const rc = Eg.readyCap(), ev = s.every / Eg.speedMul();
      while (c.ready < rc && now >= c.next) { c.ready++; c.next += ev; }
      if (c.ready >= rc && now >= c.next) c.next = now + ev;
    }
  };

  // ---------- drawing ----------
  Eg.drawEgg = function (ctx, x, y, sp, s, glow, t) {
    const hue = SP[sp].hue;
    if (glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.35 + 0.15 * Math.sin(t * 3 + sp), g = ctx.createRadialGradient(x, y, 0, x, y, 11 * s); g.addColorStop(0, 'hsla(' + hue + ',90%,75%,' + a + ')'); g.addColorStop(1, 'hsla(' + hue + ',90%,60%,0)'); ctx.fillStyle = g; ctx.fillRect(x - 11 * s, y - 11 * s, 22 * s, 22 * s); ctx.restore(); }
    const g = ctx.createRadialGradient(x - 1.2 * s, y - 2 * s, 0.4, x, y, 5 * s); g.addColorStop(0, 'hsl(' + hue + ',70%,90%)'); g.addColorStop(1, 'hsl(' + hue + ',55%,62%)');
    ctx.fillStyle = g; ctx.strokeStyle = 'hsl(' + hue + ',45%,35%)'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.ellipse(x, y, 3.6 * s, 4.7 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'hsla(' + hue + ',60%,45%,0.6)'; for (const d of [[-1.2, -1.2], [1, 0.6], [-0.4, 2]]) { ctx.beginPath(); ctx.arc(x + d[0] * s, y + d[1] * s, 0.6 * s, 0, TAU); ctx.fill(); }
  };
  Eg.draw = function (ctx, cam, t, G) {
    for (const n of nests) {
      const sx = n.x - cam.x; if (sx < -14 || sx > VW + 14) continue;
      const sy = n.y - cam.y;
      ctx.fillStyle = '#8a6a3c'; ctx.strokeStyle = '#4a3418'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.ellipse(sx, sy + 2.4, 6.6, 2.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#b48c52'; ctx.lineWidth = 0.6; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(sx + k * 2.4, sy + 1); ctx.lineTo(sx + k * 2.4 + 1.2, sy + 3.6); ctx.stroke(); }
      if (present(n)) Eg.drawEgg(ctx, sx, sy - 1, n.sp, 0.9, true, t);
    }
  };
  Eg.hud = function (ctx, G, t) {
    if (!Eg.bag.length) return;
    const h = OG.hud._h, w = 6 + Eg.bag.length * 9, x = VW - 8 - w, y = 66;
    h.rr(ctx, x, y, w, 11, 5); ctx.fillStyle = 'rgba(6,28,56,0.55)'; ctx.fill();
    Eg.bag.forEach((sp, i) => Eg.drawEgg(ctx, x + 8 + i * 9, y + 5.6, sp, 0.85, false, t));
  };
  Eg.map = function (ctx, X, y0) {
    for (const n of nests) { if (!Eg.known[n.sp] || !present(n)) continue; ctx.fillStyle = 'hsl(' + SP[n.sp].hue + ',90%,70%)'; ctx.fillRect(X(n.x) - 0.7, y0 + 4.2, 1.4, 1.4); }
  };
})();
