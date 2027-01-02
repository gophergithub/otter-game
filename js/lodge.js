// The Otter Lodge (v0.10): a home on the seabed that grows as you bring back building materials from every biome.
// Starts as a pocket of kelp with an air bubble. Pieces: Den (walls, roof, grand lodge), Pup Beds, Pantry, Map Table, Warm Lantern.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const L = (OG.lodge = {});
  const { SURF, VW, VH } = OG.C;
  const B = OG.BIOMES;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rngS = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const E = (ctx, x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); };

  const LX = 265, AQX = 372, BASE = OG.floorY(LX), CAP = 24, RESET = 40 * 60 * 1000, VRESET = 75 * 60 * 1000;   // minutes of actual play (OG.playMs), not wall-clock
  L.LX = LX; L.AQX = AQX; L.BASE = BASE;

  // one building material per biome, in biome order
  const MATS = [
    { id: 'wood', name: 'Driftwood' }, { id: 'kelp', name: 'Kelp Rope' }, { id: 'coral', name: 'Coral' }, { id: 'plank', name: 'Ship Planks' },
    { id: 'pearl', name: 'Glow Pearl' }, { id: 'stone', name: 'Temple Stone' }, { id: 'ice', name: 'Ice Crystal' }, { id: 'void', name: 'Void Crystal' },
    { id: 'timber', name: 'Timber' }, { id: 'amber', name: 'Amber' }, { id: 'moss', name: 'Moss' },   // land materials (v0.20)
  ];
  L.MATS = MATS;
  L.mats = {}; MATS.forEach((m) => { L.mats[m.id] = 0; });
  L.lv = { den: 1, beds: 1, pantry: 1, table: 1, lamp: 1, shop: 1, aqua: 1, glow: 1, charm: 1, amberl: 1, mossbed: 1, garden: 1, vanity: 1, nook: 1 };
  L.salves = 0; L.salveMax = () => L.lv.shop - 1 + (OG.zones && OG.zones.perk('kelp') ? 1 : 0);
  L.pantry = [];
  L.buff = { t: 0, spd: 1, belly: 1 };

  // what each piece costs to go from its current level to the next (index 0 = level 1 -> 2), and the den level it needs
  const PIECES = [
    { id: 'den', name: 'Home Den', max: 4, steps: [
      { m: { wood: 8, kelp: 5 }, s: 20, need: 1, d: 'Wooden walls make the den snug' },
      { m: { wood: 6, plank: 6, coral: 4 }, s: 50, need: 1, d: 'A roof and a glowing lantern spot' },
      { m: { stone: 9, ice: 6, pearl: 5 }, s: 110, need: 1, d: 'The Grand Lodge!' }] },
    { id: 'beds', name: 'Pup Beds', max: 4, steps: [
      { m: { kelp: 6, coral: 4 }, s: 16, need: 2, d: '2 cosy beds. Pups dig a bit faster' },
      { m: { kelp: 6, coral: 6, plank: 4 }, s: 40, need: 3, d: '4 bunk beds. Pups dig faster still' },
      { m: { wood: 6, coral: 8, pearl: 4 }, s: 80, need: 4, d: '6 beds for the whole family' }] },
    { id: 'pantry', name: 'Pantry', max: 4, steps: [
      { m: { wood: 5, kelp: 4 }, s: 16, need: 2, d: 'Store 3 snacks for later' },
      { m: { plank: 6, kelp: 4 }, s: 40, need: 3, d: 'Store 6 snacks' },
      { m: { stone: 6, plank: 6 }, s: 80, need: 4, d: 'Store 9 snacks' }] },
    { id: 'table', name: 'Map Table', max: 3, steps: [
      { m: { plank: 5, coral: 4, pearl: 2 }, s: 36, need: 2, d: 'Minimap shows treasure and lost pups' },
      { m: { stone: 6, pearl: 5, ice: 4 }, s: 90, need: 3, d: 'Also shows new pals and ring rallies' }] },
    { id: 'lamp', name: 'Warm Lantern', max: 3, steps: [
      { m: { pearl: 3, kelp: 3 }, s: 28, need: 2, d: 'A nap here makes you faster for a while' },
      { m: { pearl: 6, ice: 5 }, s: 70, need: 3, d: 'Faster and not so hungry after a nap' }] },
    { id: 'shop', name: 'Workshop', max: 4, steps: [
      { m: { wood: 6, plank: 4, coral: 3 }, s: 40, need: 2, d: 'Wider chisel zone. Makes kelp salves that heal you' },
      { m: { plank: 6, pearl: 3, stone: 3 }, s: 80, need: 3, d: 'Even wider chisel zone. 2 salves' },
      { m: { stone: 6, ice: 5, pearl: 5 }, s: 140, need: 4, d: 'Master chiseller! 3 salves and bonus pieces' }] },
    { id: 'aqua', name: 'Aquarium', max: 6, steps: [
      { m: { wood: 6, plank: 5, coral: 5 }, s: 60, need: 2, d: 'Build the Aquarium! 2 egg nests, room for 4 creatures' },
      { m: { coral: 8, pearl: 4, plank: 6 }, s: 110, need: 3, d: '3 nests, room for 7. Gifts +25%, and a reef bed grows materials' },
      { m: { pearl: 8, stone: 6, ice: 5 }, s: 170, need: 4, d: '4 nests, room for 10. Gifts +50%, faster reef bed' },
      { m: { coral: 6, pearl: 5, stone: 4, ice: 3 }, s: 90, need: 4, d: 'Grand Aquarium: 5 nests, room for 14. Gifts +75%' },
      { m: { pearl: 6, ice: 4, stone: 5, void: 2 }, s: 150, need: 4, d: 'Ocean Hall: 6 nests, room for 18. Gifts x2!' }] },
  ];
  // v0.16: everything costs more the further up you go (materials and shells)
  PIECES.forEach((p) => p.steps.forEach((st, i) => { const km = 1.4 + 0.22 * i; for (const k in st.m) st.m[k] = Math.round(st.m[k] * km + 1); st.s = Math.round(st.s * (1.8 + 0.35 * i)); }));
  // crafting for the dark and hot zones
  PIECES.push(
    { id: 'glow', name: 'Glowlight Jelly', max: 4, steps: [
      { m: { pearl: 5, kelp: 6 }, s: 45, need: 2, d: 'Tame a glowing jelly. It lights dark zones (warrens, temples, the abyss)' },
      { m: { pearl: 9, plank: 6, ice: 5 }, s: 120, need: 3, d: 'A brighter jelly with a wider glow' },
      { m: { void: 5, pearl: 12, stone: 8 }, s: 320, need: 4, d: 'A radiant jelly that lights up the deep' }] },
    { id: 'charm', name: 'Thermal Charm', max: 3, steps: [
      { m: { coral: 10, stone: 8, plank: 5 }, s: 140, need: 3, d: 'Steam vents and lava hurt much less' },
      { m: { ice: 10, void: 4, stone: 10 }, s: 360, need: 4, d: 'Almost fireproof! Vents and lava barely sting' }] },
  );
  // things made from island materials (v0.20)
  PIECES.push(
    { id: 'amberl', name: 'Amber Lantern', max: 3, steps: [
      { m: { amber: 3, timber: 4, pearl: 2 }, s: 90, need: 2, d: 'Amber light: your glow reaches farther in the dark' },
      { m: { amber: 6, timber: 6, pearl: 5 }, s: 220, need: 3, d: 'Brighter amber: a much wider glow' }] },
    { id: 'mossbed', name: 'Mossy Bedding', max: 3, steps: [
      { m: { moss: 5, timber: 4, kelp: 4 }, s: 70, need: 2, d: 'Soft moss beds: pups get 20% happier from snacks' },
      { m: { moss: 9, timber: 8, coral: 5 }, s: 180, need: 3, d: 'Deep moss beds: pups get 40% happier from snacks' }] },
  );
  // Marina's things (shown on the Family tab once you are married)
  PIECES.push(
    { id: 'garden', name: 'Kelp Garden', max: 4, steps: [
      { m: { kelp: 7, coral: 6, wood: 5 }, s: 80, need: 2, d: 'Marina grows a few materials for you to harvest' },
      { m: { kelp: 11, coral: 9, pearl: 5 }, s: 200, need: 3, d: 'A bigger garden: faster, with planks and pearls' },
      { m: { coral: 13, stone: 9, pearl: 9 }, s: 420, need: 4, d: 'A lush garden that even grows stone and ice' }] },
    { id: 'vanity', name: 'Pearl Vanity', max: 4, steps: [
      { m: { coral: 7, pearl: 5 }, s: 90, need: 2, d: 'Marina stays happy longer and loves gifts more' },
      { m: { pearl: 9, plank: 7, ice: 5 }, s: 230, need: 3, d: 'Happiness fades even more slowly' },
      { m: { pearl: 13, ice: 9, stone: 9 }, s: 460, need: 4, d: 'A royal vanity. She glows with joy' }] },
    { id: 'nook', name: 'Family Nook', max: 4, steps: [
      { m: { kelp: 9, wood: 7, coral: 5 }, s: 120, need: 2, d: 'A cosy nook for your first child' },
      { m: { kelp: 13, plank: 9, pearl: 6 }, s: 290, need: 3, d: 'A second child joins the family' },
      { m: { pearl: 11, stone: 9, ice: 7, coral: 11 }, s: 520, need: 4, d: 'A third child! The kids find shells as they play' }] },
  );
  L.PIECES = PIECES;
  L.charmMul = () => [1, 0.6, 0.35][L.lv.charm - 1];
  L.mossMul = () => 1 + 0.2 * (L.lv.mossbed - 1);
  L.glowR = () => 38 + 22 * (L.lv.glow - 1) + 10 * (L.lv.lamp - 1) + 12 * (L.lv.amberl - 1) + (OG.zones.tool('runelamp') ? 16 : 0) + (L.buff.t > 0 ? 24 : 0);
  const PCAP = [0, 3, 6, 9];
  L.pantryCap = () => PCAP[L.lv.pantry - 1];
  L.bedCount = () => [0, 2, 4, 6][L.lv.beds - 1];
  L.digMul = () => (1 - 0.15 * (L.lv.beds - 1)) * (OG.family ? OG.family.digMul() : 1);
  L.speedMul = () => (L.buff.t > 0 ? L.buff.spd : 1);
  L.bellyMul = () => (L.buff.t > 0 ? L.buff.belly : 1);

  // ---------- material nodes: common ones are picked up, rare veins (reef and deeper) have to be chiselled out ----------
  const nodes = [];
  const VCOL = { coral: '#ff6f9a', plank: '#b9874e', pearl: '#bfe9ff', stone: '#d9cfa0', ice: '#a8e6ff', void: '#c98cff' };
  const VHITS = [0, 0, 3, 3, 4, 4, 5, 6], VZONE = [0, 0, 0.3, 0.26, 0.22, 0.2, 0.17, 0.14], VYIELD = [0, 0, 2, 3, 3, 4, 4, 2];
  {
    const r = rngS(601), fy = OG.floorY;
    const flat = (x) => Math.abs(fy(x + 7) - fy(x - 7)) < 8;
    const COMMON = [5, 5, 4, 3, 0, 0, 0], VEINS = [0, 0, 3, 3, 4, 4, 4];
    const spot = (i, k) => {
      const bm = B[i];
      for (let tries = 0; tries < 300; tries++) {
        const x = (i ? bm.x0 + 80 : 420) + r() * (bm.x1 - bm.x0 - (i ? 160 : 500));
        if (OG.nearCave(x) || OG.nearTrench(x, 25) || !flat(x) || nodes.some((q) => Math.abs(q.x - x) < 110)) continue;
        return x;
      }
      return null;
    };
    const vein = (i, x, extra) => nodes.push({ id: nodes.length, x, y: fy(x) - 8, mat: MATS[i].id, bi: i, vein: true, n: VYIELD[i] + (extra || 0), taken: false, at: 0, ph: r() * TAU, crack: 0 });
    const plain = (i, x, n, surf) => nodes.push({ id: nodes.length, x, y: surf ? SURF + 2 : fy(x) - 6, mat: MATS[i].id, bi: i, n, surf, taken: false, at: 0, ph: r() * TAU });
    B.forEach((bm, i) => {
      for (let k = 0; k < COMMON[i]; k++) { const x = spot(i, k); if (x !== null) plain(i, x, 1, i === 0 && k % 2 === 0); }
      for (let k = 0; k < VEINS[i]; k++) { const x = spot(i, k); if (x !== null) vein(i, x); }
    });
    OG.caves.forEach((c) => {
      const bi = B.indexOf(OG.biomeAt(c.x0 + 5));
      for (let k = 0; k < 2; k++) { const x = c.x0 + 90 + k * (c.x1 - c.x0 - 180); if (bi >= 2) vein(bi, x, 1); else plain(bi, x, 2); }
    });
    OG.TRENCHES.forEach((tr, i) => { const x = tr.c + (tr.ab ? (i % 2 ? -84 : 84) : (i % 2 ? -18 : 18)); if (i >= 2) vein(i, x, 2); else plain(i, x, 3); });
    (OG.danger ? OG.danger.volcanoes : []).forEach((v) => { for (const sgn of [-1, 1]) vein(v.bi, v.x + sgn * 52, 1); });   // the best veins sit next to volcanoes
  }
  L.nodes = nodes;
  L.add = (i, n) => { const id = MATS[i].id; L.mats[id] = Math.min(CAP, L.mats[id] + n); };
  L.has = (m) => { for (const k in m) if (L.mats[k] < m[k]) return false; return true; };
  L.pay = (m) => { for (const k in m) L.mats[k] -= m[k]; };
  L.matRows = (m) => Object.keys(m || {}).map((id) => ({ id, n: m[id], have: L.mats[id] }));

  // ---------- chiselling a vein: stop the swinging marker in the green ----------
  L.ch = null;
  L.chiseling = () => !!L.ch;
  L.startChisel = function (n, api, G) {
    const bi = n.bi, rk = G.up.rock - 1, zw = Math.min(0.5, VZONE[bi] * (1 + 0.25 * (L.lv.shop - 1)) * (1 + 0.2 * rk));
    L.ch = { n, hits: 0, need: Math.max(2, VHITS[bi] - Math.floor(rk / 1.5)), pos: 0, dir: 1, spd: 0.8 + 0.08 * bi, zw, zone: 0.2 + Math.random() * (0.8 - zw - 0.2), t: 0, miss: 0, age: 0 };
    api.sfx('ui');
  };
  L.chiselTick = function (dt, inp, api, G, o, playing) {
    const c = L.ch; if (!c) return false;
    c.age += dt; c.t += dt;
    const cancel = (msg) => { if (msg) api.toast(msg); L.ch = null; };
    if (!playing) return true;
    if (G.breath < 0.12) { cancel('Need air! Come back later'); return false; }
    if (OG.danger && OG.danger.flash > 0.5) { cancel('Ouch! The chisel slipped'); return false; }
    if (c.age > 0.5 && (inp.throwPressed || inp.moveStrength > 0.75)) { cancel(); return false; }
    if (c.age > 22) { cancel('The vein cooled. Try again'); return false; }
    o.face = c.n.x >= o.x ? 1 : -1; o.vx *= 0.8; o.vy *= 0.8;
    c.pos += c.dir * c.spd * dt; if (c.pos > 1) { c.pos = 1; c.dir = -1; } else if (c.pos < 0) { c.pos = 0; c.dir = 1; }
    if (inp.actionPressed && c.age > 0.25) {
      if (c.pos >= c.zone && c.pos <= c.zone + c.zw) {
        c.hits++; c.n.crack = c.hits / c.need; c.spd += 0.09; c.zone = 0.05 + Math.random() * (0.9 - c.zw);
        api.sfx('clink'); api.spark(c.n.x, c.n.y - 4, 8, VCOL[c.n.mat] || '#fff', 34); api.floater(c.hits + '/' + c.need, c.n.x, c.n.y - 22, '#fff4c0', 6);
        if (c.hits >= c.need) {
          const add = Math.min(c.n.n + (c.miss === 0 ? 1 : 0) + (L.lv.shop >= 4 ? 1 : 0) + (OG.zones.tool('icepick') ? 1 : 0) + (Math.random() < 0.22 * (G.up.salvage - 1) ? 1 : 0), CAP - L.mats[c.n.mat]);
          if (add > 0) { L.mats[c.n.mat] += add; api.floater('+' + add + ' ' + MATS.find((m) => m.id === c.n.mat).name, c.n.x, c.n.y - 16, '#fff4c0', 6.4); }
          else api.toast('That bag is full!');
          c.n.taken = true; c.n.at = OG.playMs || 1; c.n.crack = 0; api.sfx('perfect'); api.spark(c.n.x, c.n.y - 6, 26, '#ffffff', 50);
          api.toast(c.miss === 0 ? 'Perfect chiselling! Bonus material' : 'Rare find!'); api.save(); L.ch = null;
        }
      } else { c.miss++; api.sfx('miss'); if (c.hits > 0) { c.hits--; c.n.crack = c.hits / c.need; } }
    }
    return true;
  };

  // ---------- persistence ----------
  L.dump = () => ({ mats: L.mats, lv: L.lv, pantry: L.pantry, salves: L.salves, nodes: nodes.filter((q) => q.taken).map((q) => [q.id, q.at || OG.playMs || 1]) });
  L.load = (d) => {
    if (!d) return;
    if (d.mats) MATS.forEach((m) => { if (typeof d.mats[m.id] === 'number') L.mats[m.id] = clamp(Math.round(d.mats[m.id]), 0, CAP); });
    if (d.lv) PIECES.forEach((p) => { if (typeof d.lv[p.id] === 'number') L.lv[p.id] = clamp(Math.round(d.lv[p.id]), 1, p.max); });
    if (typeof d.salves === 'number') L.salves = clamp(Math.round(d.salves), 0, 3);
    if (Array.isArray(d.pantry)) L.pantry = d.pantry.filter((t) => typeof t === 'string').slice(0, 9);
    (d.nodes || []).forEach((e) => { const q = nodes[e[0]]; if (q) { q.taken = true; q.at = e[1] && e[1] < 1e11 ? e[1] : (OG.playMs || 1); } });
  };

  // ---------- building ----------
  const CRAFT = ['glow', 'charm', 'amberl', 'mossbed'], FAM = ['garden', 'vanity', 'nook'];
  L.rows = function (G, kind) {
    const grp = (id) => (CRAFT.includes(id) ? 'craft' : FAM.includes(id) ? 'fam' : 'build');
    return PIECES.filter((p) => grp(p.id) === (kind || 'build')).map((p) => {
      const lvl = L.lv[p.id], max = lvl >= p.max, st = max ? null : p.steps[lvl - 1];
      const mats = st ? Object.keys(st.m).map((id) => ({ id, n: st.m[id], have: L.mats[id] })) : [];
      const lockDen = st && L.lv.den < st.need && p.id !== 'den';
      return { id: p.id, name: p.name, lvl, max: p.max, cost: st ? st.s : 0, mats, build: true, locked: !!lockDen,
        desc: max ? 'All done!' : lockDen ? 'Needs Home Den level ' + st.need : st.d };
    });
  };
  L.build = function (id, G) {
    const p = PIECES.find((q) => q.id === id); if (!p) return { ok: false, msg: '' };
    const lvl = L.lv[id]; if (lvl >= p.max) return { ok: false, msg: 'All done!' };
    const st = p.steps[lvl - 1];
    if (id !== 'den' && L.lv.den < st.need) return { ok: false, msg: 'Needs Home Den level ' + st.need };
    for (const k in st.m) if (L.mats[k] < st.m[k]) { const nm = MATS.find((m) => m.id === k).name; return { ok: false, msg: 'Need more ' + nm + '!' }; }
    if (G.shells < st.s) return { ok: false, msg: 'Find more shells!' };
    for (const k in st.m) L.mats[k] -= st.m[k];
    G.shells -= st.s; L.lv[id] = lvl + 1;
    return { ok: true, msg: '' };
  };

  // ---------- gameplay ----------
  const homeX = () => LX;
  L.inside = (o) => (Math.abs(o.x - homeX()) < 38 && o.y > BASE - 46 && o.y < BASE + 2) || (L.lv.aqua >= 2 && Math.abs(o.x - AQX) < 34 && o.y > BASE - 40 && o.y < BASE + 2);
  const PANTRY_X = LX + 30;
  L.nearest = function (o, G) {
    let bv = null, bd = 16;
    for (const q of nodes) { if (!q.vein || q.taken) continue; const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < bd) { bd = d; bv = q; } }
    if (bv) return { kind: 'lodge', what: 'chisel', node: bv, x: bv.x, y: bv.y - 20 };
    if (o.y > BASE - 52 && o.y < BASE + 4) {
      if (Math.abs(o.x - LX) < 30) return { kind: 'lodge', what: 'enter', x: LX, y: BASE - 30 };
      if (Math.abs(o.x - AQX) < 30) return { kind: 'lodge', what: L.lv.aqua >= 2 ? 'enter-aqua' : 'build', x: AQX, y: BASE - 34 };
    }
    return null;
  };
  L.act = function (n, api, G) {
    if (n.what === 'stock') {
      let c = 0; while (G.pouch.length && L.pantry.length < L.pantryCap()) { L.pantry.push(G.pouch.shift()); c++; }
      api.toast('Stored ' + c + (c > 1 ? ' snacks' : ' snack')); api.sfx('collect'); api.save();
    } else if (n.what === 'take') {
      let c = 0; while (L.pantry.length && G.pouch.length < G.cap) { G.pouch.push(L.pantry.shift()); c++; }
      if (c) { api.toast('Took ' + c + (c > 1 ? ' snacks' : ' snack')); api.sfx('collect'); api.save(); } else api.toast('Your pouch is full!');
    } else if (n.what === 'enter') api.enter('lodge');
    else if (n.what === 'enter-aqua') api.enter('aqua');
    else if (n.what === 'enter-zone') api.enter('z:' + n.zone);
    else if (n.what === 'enter-land') api.enter('l:' + n.bi);
    else if (n.what === 'chisel') L.startChisel(n.node, api, G);
    else if (n.what === 'lever') OG.struct.act(n, api, G);
    else if (n.what === 'wife') OG.family.act(n, api, G);
    else api.openBuild();
  };
  L.refill = function (api) { if (L.salves < L.salveMax()) { L.salves = L.salveMax(); if (api) api.toast('Kelp salves restocked'); } };
  L.tick = function (dt, G, api) {   // runs everywhere: the pantry feeds the pups, happy pups forage
    const hp = G.pups.filter((p) => p.st === 2), T = OG.TYPES;
    if (L.pantry.length && hp.length && T) {
      L.feedT = (L.feedT || 0) - dt;
      if (L.feedT <= 0) {
        L.feedT = 2; const p = hp.reduce((a, b) => (b.joy < a.joy ? b : a));
        if (p.joy < 0.4) { let bi = 0; L.pantry.forEach((ty, i) => { if (T[ty].rank < T[L.pantry[bi]].rank) bi = i; }); const ty = L.pantry.splice(bi, 1)[0]; p.joy = Math.min(1, p.joy + 0.55 + 0.08 * T[ty].rank); api.toast('The pantry fed a hungry pup'); api.sfx('pup'); api.save(); }
      }
    }
    const happy = hp.filter((p) => p.joy > 0.6).length;
    L.giftT = (L.giftT || 0) + dt * happy;
    if (L.giftT >= (OG.moves && OG.moves.has('party') ? 130 : 260)) {
      L.giftT = 0; const vis = Math.max(...G.visited.map((v, i) => (v ? i : 0))), pool = [0, 1].concat(vis >= 2 ? [2] : [], vis >= 3 ? [3] : []), i = pool[Math.floor(Math.random() * pool.length)];
      if (L.mats[MATS[i].id] < CAP) { L.add(i, 1); api.toast('A pup found some ' + MATS[i].name + '!'); api.sfx('sparkle'); api.save(); }
    }
    if (OG.danger.hurt >= 0.6 && L.salves > 0) { L.salves--; OG.danger.hurt = 0.1; api.toast('Used a kelp salve!'); api.sfx('sparkle'); api.save(); }
  };
  L.onNap = function (api) {
    L.refill(api);
    const lamp = L.lv.lamp;
    if (lamp >= 2) {
      L.buff = { t: 240, spd: lamp >= 3 ? 1.15 : 1.08, belly: lamp >= 3 ? 1.5 : 1.25 };
      api.toast('Well rested! Swim faster for a while');
    }
  };
  L.update = function (dt, o, G, api, playing) {
    if (L.buff.t > 0) L.buff.t -= dt;
    const now = OG.playMs || 0;
    for (const q of nodes) {
      if (q.taken) { if (q.at && now - q.at > (q.vein ? VRESET : RESET)) { q.taken = false; q.at = 0; } continue; }
      if (!playing || q.vein) continue;
      if (Math.abs(o.x - q.x) < 10 && Math.abs(o.y - q.y) < 13) {
        if (L.mats[q.mat] >= CAP) { if (G.t - (L.fullT || -9) > 2.5) { L.fullT = G.t; api.toast('Your ' + MATS.find((m) => m.id === q.mat).name + ' bag is full!'); } continue; }
        const add = Math.min(q.n + (OG.zones.tool('shears') ? 1 : 0), CAP - L.mats[q.mat]); L.mats[q.mat] += add; q.taken = true; q.at = now;
        api.sfx('collect'); api.spark(q.x, q.y, 10, '#ffffff', 22);
        api.floater('+' + add + ' ' + MATS.find((m) => m.id === q.mat).name, q.x, q.y - 12, '#fff4c0', 5.6); api.save();
        if (!L.hinted) { L.hinted = true; api.toast('Building materials! Take them to your Lodge'); }
      }
    }
  };

  // ---------- drawing ----------
  function matIcon(ctx, id, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (id === 'wood') {
      ctx.strokeStyle = '#5a3a1e'; ctx.fillStyle = '#c8a06a'; ctx.lineWidth = 0.6;
      ctx.save(); ctx.rotate(-0.35); ctx.beginPath(); ctx.roundRect(-5, -1.6, 10, 3.2, 1.4); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.rotate(0.5); ctx.beginPath(); ctx.roundRect(-4, -1.2, 8, 2.6, 1.2); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (id === 'kelp') {
      ctx.strokeStyle = '#2f8f52'; ctx.lineWidth = 1.5; for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(0, 0, 4.2 - k * 1.4, 3.4 - k * 1.1, 0, 0, TAU); ctx.stroke(); }
      ctx.strokeStyle = '#7fd88f'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(0, 0, 3.4, 2.6, 0, 0, TAU); ctx.stroke();
    } else if (id === 'coral') {
      ctx.strokeStyle = '#ff6f9a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 4.4); ctx.lineTo(0, -1); ctx.moveTo(0, 2); ctx.lineTo(-3.4, -2.4); ctx.moveTo(0, 0.6); ctx.lineTo(3.4, -3.4); ctx.moveTo(-3.4, -2.4); ctx.lineTo(-3.6, -4.4); ctx.stroke();
      ctx.fillStyle = '#ffd2e0'; for (const d of [[0, -1.4], [-3.4, -4.4], [3.4, -3.6]]) { ctx.beginPath(); ctx.arc(d[0], d[1], 0.9, 0, TAU); ctx.fill(); }
    } else if (id === 'plank') {
      ctx.strokeStyle = '#3e2612'; ctx.fillStyle = '#9a6a3a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(-5, -2.8, 10, 5.6, 0.8); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.stroke(); ctx.fillStyle = '#d8d0c0'; for (const d of [[-3.4, -1.4], [3.4, 1.4]]) { ctx.beginPath(); ctx.arc(d[0], d[1], 0.5, 0, TAU); ctx.fill(); }
    } else if (id === 'pearl') {
      const g = ctx.createRadialGradient(-1, -1.2, 0.3, 0, 0, 3.8); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#cdeeff'); g.addColorStop(1, '#8fc8ee');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.5; ctx.stroke();
    } else if (id === 'stone') {
      ctx.fillStyle = '#c9c1a8'; ctx.strokeStyle = '#6f684f'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(-4.6, -3.2, 9.2, 6.4, 1); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4.6, 0); ctx.lineTo(4.6, 0); ctx.moveTo(-1, -3.2); ctx.lineTo(-1, 0); ctx.moveTo(1.6, 0); ctx.lineTo(1.6, 3.2); ctx.stroke();
    } else if (id === 'timber') {
      ctx.fillStyle = '#a0703a'; ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(-5, -2.6, 10, 5.2, 1.4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0b87a'; ctx.beginPath(); ctx.ellipse(-4.6, 0, 1.6, 2.6, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#8a5a2a'; ctx.beginPath(); ctx.ellipse(-4.6, 0, 0.7, 1.3, 0, 0, TAU); ctx.stroke();
    } else if (id === 'amber') {
      ctx.fillStyle = '#ffb02a'; ctx.strokeStyle = '#a05a08'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, -4.6); ctx.quadraticCurveTo(4.6, 0, 2.6, 3.6); ctx.quadraticCurveTo(0, 5, -2.6, 3.6); ctx.quadraticCurveTo(-4.6, 0, 0, -4.6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-1.2, -1, 0.9, 1.8, 0.3, 0, TAU); ctx.fill();
    } else if (id === 'moss') {
      ctx.fillStyle = '#5fb04a'; ctx.strokeStyle = '#2f6a26'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(0, 1, 5, 3.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8ad66a'; for (const d of [[-2.6, -1.6], [0.4, -2.6], [3, -1.2]]) { ctx.beginPath(); ctx.arc(d[0], d[1], 1.7, 0, TAU); ctx.fill(); }
    } else if (id === 'void') {
      const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 6); g.addColorStop(0, 'rgba(230,190,255,0.8)'); g.addColorStop(1, 'rgba(150,60,230,0)'); ctx.fillStyle = g; ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = '#7a3cc4'; ctx.strokeStyle = '#e6c8ff'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(3.4, -0.6); ctx.lineTo(1.8, 4.4); ctx.lineTo(-1.8, 4.4); ctx.lineTo(-3.4, -0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.moveTo(0, -4.6); ctx.lineTo(0.4, 3.6); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(170,228,255,0.95)'; ctx.strokeStyle = '#eaf9ff'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-3.6, 3.6); ctx.lineTo(-2.4, -1.6); ctx.lineTo(0, -4.8); ctx.lineTo(2.6, -1); ctx.lineTo(3.6, 3.6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.moveTo(0, -4.4); ctx.lineTo(0.4, 3); ctx.stroke();
    }
    ctx.restore();
  }
  L.icon = matIcon;

  function kelpStalk(ctx, x, h, lean, t, ph, w) {
    const sw = Math.sin(t * 0.9 + ph) * 1.6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2e8f50'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + lean * 0.5 + sw, -h * 0.55, x + lean + sw * 1.4, -h); ctx.stroke();
    ctx.strokeStyle = '#6fce86'; ctx.lineWidth = w * 0.35; ctx.beginPath(); ctx.moveTo(x - w * 0.2, -1); ctx.quadraticCurveTo(x + lean * 0.5 + sw - w * 0.2, -h * 0.55, x + lean + sw * 1.4, -h + 1); ctx.stroke();
    ctx.fillStyle = '#4fb56c';
    for (let k = 1; k < 4; k++) { const u = k / 4, lx = x + lean * u * u + sw * u, ly = -h * u; ctx.beginPath(); ctx.ellipse(lx + (k % 2 ? 2.6 : -2.6), ly, 2.6, 1.1, k % 2 ? -0.5 : 0.5, 0, TAU); ctx.fill(); }
  }
  function drawDen(ctx, t) {
    const den = L.lv.den;
    // sandy floor patch over the slope
    ctx.fillStyle = den >= 4 ? '#b3ab98' : '#d9c48f'; ctx.beginPath(); ctx.ellipse(0, 1.2, 50, 3.6, 0, 0, TAU); ctx.fill();
    if (den >= 2) {
      const g = ctx.createLinearGradient(0, -40, 0, 0);
      if (den >= 4) { g.addColorStop(0, '#d8d2bd'); g.addColorStop(1, '#a9a28c'); } else { g.addColorStop(0, '#c59a62'); g.addColorStop(1, '#8a6238'); }
      ctx.fillStyle = g; ctx.fillRect(-43, -38, 86, 38);
      ctx.strokeStyle = den >= 4 ? 'rgba(90,84,66,0.5)' : 'rgba(60,36,14,0.5)'; ctx.lineWidth = 0.4;
      if (den >= 4) { for (let r = 0; r < 5; r++) { const y = -r * 7.6; ctx.beginPath(); ctx.moveTo(-43, y); ctx.lineTo(43, y); ctx.stroke(); for (let c = 0; c < 9; c++) { const x = -43 + c * 10 + (r % 2 ? 5 : 0); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 7.6); ctx.stroke(); } } }
      else for (let c = 0; c < 15; c++) { ctx.beginPath(); ctx.moveTo(-43 + c * 6.2, 0); ctx.lineTo(-43 + c * 6.2, -38); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,30,0.2)'; ctx.fillRect(-43, -38, 86, 5);
      // posts
      const pg = ctx.createLinearGradient(-3, 0, 3, 0); pg.addColorStop(0, den >= 4 ? '#bdb7a2' : '#a87d4a'); pg.addColorStop(1, den >= 4 ? '#8f8974' : '#6e4a26');
      ctx.fillStyle = pg; ctx.strokeStyle = 'rgba(40,24,8,0.6)'; ctx.lineWidth = 0.5;
      for (const sx of [-44, 44]) { ctx.beginPath(); ctx.roundRect(sx - 3, -44, 6, 46, 1.4); ctx.fill(); ctx.stroke(); }
      // round window
      ctx.fillStyle = 'rgba(170,225,255,0.55)'; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(-26, -24, 4.4, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(-26, -28.4); ctx.lineTo(-26, -19.6); ctx.moveTo(-30.4, -24); ctx.lineTo(-21.6, -24); ctx.stroke();
    }
    if (den >= 3) {   // roof with kelp thatch
      const rg = ctx.createLinearGradient(0, -66, 0, -40);
      if (den >= 4) { rg.addColorStop(0, '#5f7f9a'); rg.addColorStop(1, '#3d5c78'); } else { rg.addColorStop(0, '#c4563e'); rg.addColorStop(1, '#8e3a2a'); }
      ctx.fillStyle = rg; ctx.strokeStyle = 'rgba(30,14,8,0.6)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-54, -38); ctx.lineTo(0, -68); ctx.lineTo(54, -38); ctx.lineTo(48, -38); ctx.lineTo(0, -63); ctx.lineTo(-48, -38); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-54, -38); ctx.lineTo(0, -68); ctx.lineTo(54, -38); ctx.lineTo(50, -35); ctx.lineTo(0, -62); ctx.lineTo(-50, -35); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 0.5; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-54 + k * 10.8 * 0.9, -38 - k * 5.5); ctx.lineTo(54 - k * 10.8 * 0.9, -38 - k * 5.5); ctx.stroke(); }
      for (let k = 0; k < 9; k++) { const x = -48 + k * 12; kelpStalk(ctx, x, 7 + (k % 3) * 2, 0, t, k, 1.3); ctx.save(); ctx.translate(0, -35); ctx.scale(1, -0.4); ctx.restore(); }
    }
    if (den >= 4) {   // grand lodge: crystal finial and flag
      ctx.fillStyle = 'rgba(190,235,255,0.95)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-3, -68); ctx.lineTo(0, -80); ctx.lineTo(3, -68); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.4 + 0.2 * Math.sin(t * 2);
      const rg2 = ctx.createRadialGradient(0, -74, 0, 0, -74, 16); rg2.addColorStop(0, 'rgba(190,240,255,' + a + ')'); rg2.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = rg2; ctx.fillRect(-16, -90, 32, 32); ctx.restore();
    }
  }
  function drawPocket(ctx, t) {
    const hs = [34, 40, 30, 38, 42, 36, 32, 40, 35];
    for (let i = 0; i < 9; i++) { const x = -44 + i * 11, lean = (0 - x) * 0.32; kelpStalk(ctx, x, hs[i], lean, t, i * 0.9, 3.4); }
  }
  function drawDecor(ctx, t, G) {
    // woven nap mat in the middle
    ctx.fillStyle = '#d6b66c'; ctx.strokeStyle = 'rgba(90,60,20,0.6)'; ctx.lineWidth = 0.4; E(ctx, 0, -1, 14, 2.4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,80,30,0.45)'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 5, -3); ctx.lineTo(k * 5 + 1, 1); ctx.stroke(); }
    ctx.fillStyle = '#f3eadc'; E(ctx, -7, -3.2, 3.6, 1.6); ctx.fill();
    // beds and sleeping pups
    const nb = L.bedCount(), hp = G.pups.filter((p) => p.st === 2);
    if (nb > 0) {
      if (nb > 3) { ctx.fillStyle = '#9a7040'; ctx.fillRect(-43, -17, 42, 1.8); ctx.fillStyle = '#6e4a26'; ctx.fillRect(-42, -17, 1.6, 17); ctx.fillRect(-3, -17, 1.6, 17); }
      for (let k = 0; k < nb; k++) {
        const x = -36 + (k % 3) * 13.6, y = k < 3 ? 0 : -17;
        ctx.fillStyle = ['#8fb8ff', '#ffb0c8', '#b8e6a0'][k % 3]; ctx.strokeStyle = 'rgba(40,30,60,0.6)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.roundRect(x - 6.2, y - 3.2, 12.4, 3.4, 1.4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 6, y - 5, 4.4, 2.4, 1.1); ctx.fill();
        const p = hp[k];
        if (p) {
          OG.drawPup(ctx, x + 1, y - 5.6, k % 2 ? 1 : -1, t, p.ph, false, 1);
          const z = (t * 0.6 + k * 0.37) % 1; ctx.fillStyle = 'rgba(255,255,255,' + (0.9 - z * 0.9) + ')'; ctx.font = 'bold 4.4px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('z', x + 5 + z * 3, y - 11 - z * 5);
        }
      }
    }
    // pantry shelves
    if (L.lv.pantry >= 2) {
      ctx.fillStyle = '#8a5f32'; ctx.strokeStyle = 'rgba(40,24,8,0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.roundRect(19, -36, 22, 36, 1.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3e2a16'; for (let r = 0; r < 3; r++) ctx.fillRect(20.5, -33 + r * 11.4, 19, 9.2);
      ctx.fillStyle = '#a57a48'; for (let r = 1; r <= 3; r++) ctx.fillRect(19.4, -33 + r * 11.4 - 2.4, 21.2, 1.2);
      const cap = L.pantryCap();
      for (let k = 0; k < cap; k++) {
        const x = 24.6 + (k % 3) * 6.4, y = -26 + Math.floor(k / 3) * 11.4 - 0.2 + (cap > 6 ? 0 : 0), it = L.pantry[k];
        const rowY = -33 + Math.floor(k / 3) * 11.4 + 7.8;
        if (it) OG.drawItem(ctx, it, x, rowY, 0.5, t); else { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(x, rowY - 2, 2, 0, TAU); ctx.fill(); }
      }
    }
    // map table
    if (L.lv.table >= 2) {
      ctx.fillStyle = '#9a6a3a'; ctx.strokeStyle = 'rgba(40,24,8,0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.roundRect(1, -11, 17, 2.4, 0.8); ctx.fill(); ctx.stroke(); ctx.fillRect(2.4, -9, 1.6, 9); ctx.fillRect(15, -9, 1.6, 9);
      ctx.fillStyle = '#efe0b0'; ctx.strokeStyle = '#a88a4a'; ctx.beginPath(); ctx.roundRect(3, -14.4, 13, 3.6, 0.6); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c0452e'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(10, -13.6); ctx.lineTo(13, -11.6); ctx.moveTo(13, -13.6); ctx.lineTo(10, -11.6); ctx.stroke();
      if (L.lv.table >= 3) { ctx.fillStyle = 'rgba(190,235,255,0.95)'; ctx.beginPath(); ctx.moveTo(14, -14.4); ctx.lineTo(15, -19); ctx.lineTo(16.2, -14.4); ctx.closePath(); ctx.fill(); }
    }
    // warm lantern
    if (L.lv.lamp >= 2) {
      const sw = Math.sin(t * 1.2) * 0.8, ly = L.lv.den >= 3 ? -44 : -34;
      ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, ly - 8); ctx.lineTo(sw, ly); ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rad = 20 + 8 * L.lv.lamp, a = 0.42 + 0.1 * Math.sin(t * 3);
      const gg = ctx.createRadialGradient(sw, ly + 2, 0, sw, ly + 2, rad); gg.addColorStop(0, 'rgba(255,230,150,' + a + ')'); gg.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = gg; ctx.fillRect(sw - rad, ly + 2 - rad, rad * 2, rad * 2); ctx.restore();
      const pg = ctx.createRadialGradient(sw - 0.6, ly + 1, 0.2, sw, ly + 2, 3.4); pg.addColorStop(0, '#fff'); pg.addColorStop(1, '#ffd98a'); ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(sw, ly + 2.4, 3, 0, TAU); ctx.fill();
    }
  }
  function drawDoor(ctx, t) {
    ctx.fillStyle = 'rgba(255,225,150,0.35)'; ctx.beginPath(); ctx.roundRect(-8, -24, 16, 24, [8, 8, 0, 0]); ctx.fill();
    ctx.strokeStyle = L.lv.den >= 4 ? '#7c7a6a' : '#5a3a1e'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-8, -24, 16, 24, [8, 8, 0, 0]); ctx.stroke();
    if (L.lv.lamp >= 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.4 + 0.1 * Math.sin(t * 3), gg = ctx.createRadialGradient(0, -14, 0, 0, -14, 24); gg.addColorStop(0, 'rgba(255,230,150,' + a + ')'); gg.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = gg; ctx.fillRect(-24, -38, 48, 48); ctx.restore(); }
  }
  function drawAqua(ctx, cam, t) {
    const sx = AQX - cam.x; if (sx < -60 || sx > VW + 60) return;
    const by = OG.floorY(AQX) - cam.y, lv = L.lv.aqua;
    ctx.save(); ctx.translate(sx, by);
    ctx.fillStyle = '#8c8a7c'; ctx.strokeStyle = '#4a483e'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.roundRect(-36, -5, 72, 7, 2); ctx.fill(); ctx.stroke();
    if (lv < 2) {   // foundation and a sign
      ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 1.6; for (const x of [-30, -10, 10, 30]) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, -18); ctx.stroke(); }
      ctx.fillStyle = '#c99a62'; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.roundRect(-16, -32, 32, 10, 1.5); ctx.fill(); ctx.stroke(); OG.hud._h.text(ctx, 'Aquarium soon', 0, -26.6, 4.2, '#4a2e10', 'center');
    } else {
      const g = ctx.createRadialGradient(0, -22, 4, 0, -22, 40); g.addColorStop(0, 'rgba(150,235,255,0.35)'); g.addColorStop(1, 'rgba(60,160,220,0.5)');
      ctx.fillStyle = g; ctx.strokeStyle = 'rgba(225,250,255,0.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, -5, 34, 38, 0, Math.PI, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 0.6; for (const u of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(u, -5); ctx.quadraticCurveTo(u * 0.7, -30, u * 0.3, -42); ctx.stroke(); }
      for (let k = 0; k < Math.min(5, OG.eggs.tank.length); k++) { const c = OG.eggs.tank[k], fx = -20 + ((t * 6 + k * 19) % 40), fy = -30 + Math.sin(t + k * 2) * 6 - (k % 2) * 6; ctx.fillStyle = 'hsl(' + OG.eggs.SP[c.sp].hue + ',70%,65%)'; ctx.beginPath(); ctx.ellipse(fx, fy, 3.4, 1.8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(fx - 3, fy); ctx.lineTo(fx - 6, fy - 2); ctx.lineTo(fx - 6, fy + 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,225,150,0.4)'; ctx.beginPath(); ctx.roundRect(-8, -24, 16, 20, [8, 8, 0, 0]); ctx.fill(); ctx.strokeStyle = '#c9d8e2'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-8, -24, 16, 20, [8, 8, 0, 0]); ctx.stroke();
      if (lv >= 4) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.4 + 0.15 * Math.sin(t * 2), gg = ctx.createRadialGradient(0, -46, 0, 0, -46, 16); gg.addColorStop(0, 'rgba(190,240,255,' + a + ')'); gg.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = gg; ctx.fillRect(-16, -62, 32, 32); ctx.restore(); ctx.fillStyle = 'rgba(190,235,255,0.95)'; ctx.beginPath(); ctx.moveTo(-3, -42); ctx.lineTo(0, -52); ctx.lineTo(3, -42); ctx.fill(); }
    }
    ctx.restore();
  }
  L.draw = function (ctx, cam, t, G) {
    drawAqua(ctx, cam, t);
    const sx = LX - cam.x; if (sx < -80 || sx > VW + 80) {} else {
      const by = BASE - cam.y;
      ctx.save(); ctx.translate(sx, by);
      // air bubble dome
      ctx.fillStyle = 'rgba(190,240,255,0.06)'; ctx.strokeStyle = 'rgba(225,250,255,0.32)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 47, 46, 0, Math.PI, TAU); ctx.fill(); ctx.stroke();
      drawDen(ctx, t);
      if (L.lv.den === 1) drawPocket(ctx, t);
      drawDoor(ctx, t);
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0, 0, 42, 42, 0, Math.PI * 1.08, Math.PI * 1.3); ctx.stroke();
      ctx.restore();
    }
    for (const q of nodes) {   // material nodes
      if (q.taken) continue;
      if (q.vein) {
        const vx = q.x - cam.x; if (vx < -20 || vx > VW + 20) continue;
        const vy = q.y - cam.y + 6, col = VCOL[q.mat] || '#fff', sc = 1.15 + Math.min(q.bi, 6) * 0.08;
        ctx.save(); ctx.translate(vx, vy); ctx.scale(sc, sc);
        ctx.fillStyle = '#3a3f4e'; ctx.strokeStyle = '#1a1e2a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-7, -7, 0, -7); ctx.quadraticCurveTo(8, -7, 11, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const ga = 0.3 + 0.16 * Math.sin(t * 2.4 + q.ph), gg = ctx.createRadialGradient(0, -8, 0, 0, -8, 20); gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = ga; ctx.fillStyle = gg; ctx.fillRect(-20, -28, 40, 40); ctx.restore();
        ctx.fillStyle = col; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.5;
        for (const c of [[-6, 3, 6, 13], [0, 0, 7, 19], [6, 3, 5, 11], [-2.4, 1, 4, 9]]) { ctx.beginPath(); ctx.moveTo(c[0] - c[2] / 2, c[1]); ctx.lineTo(c[0] - c[2] * 0.15, c[1] - c[3]); ctx.lineTo(c[0] + c[2] * 0.2, c[1] - c[3] * 0.92); ctx.lineTo(c[0] + c[2] / 2, c[1]); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        if (q.crack > 0) { ctx.strokeStyle = 'rgba(20,10,30,0.8)'; ctx.lineWidth = 0.7; ctx.beginPath(); for (let k = 0; k < Math.ceil(q.crack * 4); k++) { ctx.moveTo(-4 + k * 3, -16 + k); ctx.lineTo(-2 + k * 3, -10); ctx.lineTo(-5 + k * 3, -5); } ctx.stroke(); }
        ctx.restore();
        continue;
      }
      const nx = q.x - cam.x; if (nx < -12 || nx > VW + 12) continue;
      const bob = q.surf ? Math.sin(t * 1.4 + q.ph) * 0.8 : Math.sin(t * 2 + q.ph) * 0.9, ny = q.y - cam.y + bob;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.3 + 0.18 * Math.sin(t * 3 + q.ph);
      const rg = ctx.createRadialGradient(nx, ny, 0, nx, ny, 9); rg.addColorStop(0, 'rgba(255,245,190,' + a + ')'); rg.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = rg; ctx.fillRect(nx - 9, ny - 9, 18, 18); ctx.restore();
      matIcon(ctx, q.mat, nx, ny, q.n > 1 ? 1.15 : 0.95);
      if (q.n > 1) { ctx.fillStyle = '#fff4c0'; ctx.font = 'bold 4px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('x' + q.n, nx, ny - 6); }
    }
  };
  L.prompt = function (ctx, cam, t, G, n) {
    const sx = n.x - cam.x, sy = n.y - cam.y + Math.sin(t * 3) - 4, h = OG.hud._h;
    h.rr(ctx, sx - 12, sy - 6.5, 24, 13, 4); ctx.fillStyle = 'rgba(6,28,56,0.62)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5; ctx.stroke();
    OG.drawGlyph(ctx, sx - 5.5, sy, G.device, 'action', 1);
    if (n.what === 'enter' || n.what === 'enter-aqua') {   // door
      ctx.fillStyle = '#d9b784'; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.roundRect(sx + 3, sy - 4, 7, 8, [3.5, 3.5, 0.5, 0.5]); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx + 8, sy + 0.4, 0.6, 0, TAU); ctx.fill();
    } else if (n.what === 'build' || n.what === 'chisel') {   // hammer
      ctx.strokeStyle = '#d9b784'; ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx + 4.6, sy + 3); ctx.lineTo(sx + 8, sy - 1); ctx.stroke();
      ctx.fillStyle = '#b9c4cf'; ctx.fillRect(sx + 5.4, sy - 4.2, 5, 2.6);
    } else {
      OG.drawClam(ctx, sx + 6.4, sy + 2.6, 0.66, undefined, true);
      ctx.fillStyle = n.what === 'stock' ? '#9fe8a0' : '#ffe28a'; ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n.what === 'stock' ? '\u2193' : '\u2191', sx + 10.6, sy - 1.2);
    }
  };
  // requirement icons shown under the build list
  L.drawReq = function (ctx, row, x0, cy, h) {
    if (!row || !row.mats) return;
    row.mats.forEach((m, i) => {
      const x = x0 + i * 27 + 4, ok = m.have >= m.n;
      matIcon(ctx, m.id, x, cy, 0.85);
      h.text(ctx, m.have + '/' + m.n, x + 5.6, cy + 0.4, 5, ok ? '#a8f0b0' : '#ff9d8a', 'left');
    });
  };
  L.buildIcon = function (ctx, id) {
    ctx.lineJoin = 'round'; ctx.lineWidth = 0.6; ctx.strokeStyle = '#3a2410';
    if (id === 'den') { ctx.fillStyle = '#c59a62'; ctx.fillRect(-4.6, -1, 9.2, 5.2); ctx.strokeRect(-4.6, -1, 9.2, 5.2); ctx.fillStyle = '#c4563e'; ctx.beginPath(); ctx.moveTo(-5.8, -1); ctx.lineTo(0, -5.4); ctx.lineTo(5.8, -1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (id === 'beds') { ctx.fillStyle = '#ffb0c8'; ctx.beginPath(); ctx.roundRect(-5, 0, 10, 4, 1.4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-4.4, -2.6, 4.6, 2.8, 1.2); ctx.fill(); ctx.stroke(); }
    else if (id === 'pantry') { ctx.fillStyle = '#8a5f32'; ctx.fillRect(-4.2, -4.6, 8.4, 9.2); ctx.strokeRect(-4.2, -4.6, 8.4, 9.2); ctx.beginPath(); ctx.moveTo(-4.2, -0.4); ctx.lineTo(4.2, -0.4); ctx.stroke(); OG.drawClam(ctx, -1.6, -1.6, 0.4, undefined, true); OG.drawClam(ctx, 1.8, 3.2, 0.4, undefined, true); }
    else if (id === 'table') { ctx.fillStyle = '#efe0b0'; ctx.beginPath(); ctx.roundRect(-5, -3, 10, 6, 0.8); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#c0452e'; ctx.beginPath(); ctx.moveTo(-1.4, -1.4); ctx.lineTo(1.6, 1.4); ctx.moveTo(1.6, -1.4); ctx.lineTo(-1.4, 1.4); ctx.stroke(); }
    else if (id === 'glow') { const g = ctx.createRadialGradient(0, -1, 0.5, 0, -1, 8); g.addColorStop(0, 'rgba(160,255,230,0.9)'); g.addColorStop(1, 'rgba(90,220,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -1, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8fff0'; ctx.beginPath(); ctx.arc(0, -1, 3.6, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#8af0d8'; for (let k = -2; k <= 2; k += 2) { ctx.beginPath(); ctx.moveTo(k, -1); ctx.lineTo(k * 1.3, 4); ctx.stroke(); } }
    else if (id === 'garden') { ctx.fillStyle = '#8a5f32'; ctx.fillRect(-5, 1.5, 10, 3.6); ctx.strokeRect(-5, 1.5, 10, 3.6); ctx.strokeStyle = '#3f9f5a'; ctx.lineWidth = 1.1; for (const k of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(k, 1.5); ctx.quadraticCurveTo(k + 1.5, -2, k, -5); ctx.stroke(); } }
    else if (id === 'vanity') { ctx.fillStyle = '#bfe9ff'; ctx.beginPath(); ctx.ellipse(0, -1, 3.8, 4.8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#d9b784'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1.4, -2.4, 1, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd0e8'; ctx.fillRect(-4, 4.2, 8, 1.6); }
    else if (id === 'nook') { ctx.fillStyle = '#c59a62'; ctx.beginPath(); ctx.roundRect(-5.5, 0, 11, 4.6, 1.4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9fc4'; ctx.beginPath(); ctx.arc(0, -0.6, 2.6, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#8a5a36'; ctx.beginPath(); ctx.arc(0, -1.6, 1.8, 0, TAU); ctx.fill(); }
    else if (id === 'charm') { ctx.fillStyle = '#ff8a4a'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.quadraticCurveTo(6, 0, 0, 5); ctx.quadraticCurveTo(-6, 0, 0, -5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(0, 0.6, 1.8, 0, TAU); ctx.fill(); }
    else { const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 7); g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd98a'; ctx.strokeStyle = '#8a5a20'; ctx.beginPath(); ctx.roundRect(-2.6, -3, 5.2, 6, 1.6); ctx.fill(); ctx.stroke(); }
  };
  L.hud = function (ctx, G, t) {
    const h = OG.hud._h;
    const have = MATS.filter((m) => L.mats[m.id] > 0);
    if (have.length) {
      // two rows, up to 6 per row, right-aligned (v0.24: was one cramped row)
      const w = 18, per = 6, rows = Math.ceil(have.length / per);
      ctx.fillStyle = 'rgba(6,28,56,0.38)'; h.rr(ctx, VW - 6 - Math.min(per, have.length) * w, 46, Math.min(per, have.length) * w, rows * 11 + 1.6, 3); ctx.fill();
      have.forEach((m, i) => {
        const r = Math.floor(i / per), inRow = Math.min(per, have.length - r * per), c = i - r * per, x = VW - 6 - inRow * w + c * w, y = 52 + r * 11;
        matIcon(ctx, m.id, x + 4.6, y, 0.8); h.text(ctx, String(L.mats[m.id]), x + 9.4, y + 1, 5.4, '#fff4d0', 'left');
      });
    }
    L.chiselHud(ctx, G, t);
    if (L.buff.t > 0) {
      const mm = Math.floor(L.buff.t / 60), ss = Math.floor(L.buff.t % 60);
      h.rr(ctx, 8, 64, 38, 8.4, 4.2); ctx.fillStyle = 'rgba(6,28,56,0.55)'; ctx.fill();
      ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('\u263E', 11.5, 68.4);
      h.text(ctx, 'Rested ' + mm + ':' + (ss < 10 ? '0' : '') + ss, 17, 68.6, 4.8, '#fff4cf', 'left');
    }
  };
  L.chiselHud = function (ctx, G, t) {
    const c = L.ch; if (!c) return;
    const h = OG.hud._h, w = 120, x = VW / 2 - w / 2, y = VH - 40;
    h.rr(ctx, x - 6, y - 15, w + 12, 32, 5); ctx.fillStyle = 'rgba(6,28,56,0.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5; ctx.stroke();
    h.text(ctx, 'Chisel: press A in the green!', VW / 2, y - 8, 5.6, '#fff4cf', 'center');
    h.rr(ctx, x, y, w, 7, 3.5); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    h.rr(ctx, x + w * c.zone, y, w * c.zw, 7, 3.5); ctx.fillStyle = 'rgba(120,235,140,0.85)'; ctx.fill();
    const mx = x + w * c.pos; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#223'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.roundRect(mx - 1.4, y - 2, 2.8, 11, 1.2); ctx.fill(); ctx.stroke();
    for (let k = 0; k < c.need; k++) { ctx.beginPath(); ctx.arc(VW / 2 - (c.need - 1) * 3.6 + k * 7.2, y + 14, 2.1, 0, TAU); ctx.fillStyle = k < c.hits ? '#ffd84a' : 'rgba(255,255,255,0.18)'; ctx.fill(); }
  };
  // little dots on the minimap, unlocked by the Map Table
  L.map = function (ctx, X, y0, h, G) {
    const lv = L.lv.table; if (lv < 2) return;
    const dot = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(X(x) - 0.6, y, 1.2, 1.3); };
    for (const c of OG.chests) if (!c.open) dot(c.x, y0 + 0.4, '#ffd24a');
    for (const p of G.pups) if (p.st === 0) dot(p.hx, y0 + 1.9, '#ff9a4a');
    if (lv >= 3) {
      if (OG.eggs) OG.eggs.map(ctx, X, y0);
      for (const p of OG.extras.pals) if (!p.friend) dot(p.x, y0 + 3.3, '#ff7fa4');
      for (const q of OG.extras.rallies) if (!q.done) dot(q.rings[0].x, y0 + 3.3, '#8dff8a');
    }
  };
})();
