// Game logic: otter movement, food + breath meters, collecting, the shell-cracking minigame,
// camera, particles, saving, and the main loop. World art lives in art.js, sprites in sprites.js, UI in hud.js.
(function () {
  'use strict';
  const OG = window.OG;
  const { VW, VH, W, SURF, MAXCX, MAXCY } = OG.C;
  OG.VERSION = '0.26.1';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- canvas: sized to the window, capped at 1080p ----------
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let S = 6; // pixels per world unit
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = Math.min(innerWidth / VW, innerHeight / VH);
    const cssW = Math.floor(VW * k), cssH = Math.floor(VH * k);
    canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
    let pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
    const cap = Math.min(1, 1920 / pw, 1080 / ph);
    canvas.width = Math.round(pw * cap); canvas.height = Math.round(ph * cap);
    S = canvas.width / VW;
  }
  addEventListener('resize', resize);
  resize();

  // ---------- state ----------
  // food values: clams are cheap snacks, crabs and lobsters are shy and pay well (bonus = extra shells)
  const TYPES = {
    clam: { hard: 2, food: 0.16, r: 12, lift: 0.5, bonus: 0, rank: 0 },
    urchin: { hard: 3, food: 0.3, r: 12, lift: 0.5, bonus: 1, rank: 1 },
    crab: { hard: 4, food: 0.42, r: 10, lift: 0.5, bonus: 3, rank: 2 },
    oyster: { hard: 3, food: 0.45, r: 12, lift: 0.5, bonus: 4, rank: 3 },
    lobster: { hard: 5, food: 0.6, r: 10, lift: 0.5, bonus: 7, rank: 4 },
  };
  OG.TYPES = TYPES;
  const MOVERS = { crab: { detect: 54, flee: 50, r: 10, drop: 6 }, lobster: { detect: 72, flee: 64, r: 10, drop: 7 } };
  const G = {
    state: 'title', t: 0, belly: 0.7, breath: 1, shells: 0, pouch: [], cap: 3,
    fullFlash: 0, hintT: 0, toast: '', toastT: 0, lowT: 0, device: 'kb', sparkT: 0,
    up: { breath: 1, speed: 1, pouch: 1, crack: 1, net: 1, fur: 1, lungs: 1, nose: 1, toss: 1, sprint: 1, echo: 1, reso: 1, gourmet: 1, torpedo: 1, aegis: 1, showboat: 1, salvage: 1, pumpm: 1, rock: 1, pfur: 1, sense: 1 }, visited: [true, false, false, false, false, false, false], travel: null, pages: ['swim', 'food', 'go'], sel: 0, throwCD: 0, page: 0, nap: null, pile: 0, pileT: 0, homeHinted: false, rows: [], throwLabel: 'Throw snack', home: { bed: 1, care: 1, raft: 1 }, airHinted: false, crabHinted: false, chestN: 0, navPrev: 0, shopFlash: 0, shopRow: -1, shopMsg: '', shopMsgT: 0,
    banner: null, bannerT: 0, bannerAt: -99, biomeId: null, limitT: 0, helpFrom: 'play', nearRaft: false, actLabel: 'Crack shell', actDim: false, shopHinted: false,
  };

  // ---------- upgrades (bought at the raft) ----------
  // the upgrade tree: two pages (Swim and Food). Some upgrades need another one first (req).
  const UPS = [
    { id: 'breath', tab: 'swim', name: 'Deep Breath', max: 8, cost: [12, 30, 62, 115, 420, 1000, 1800], desc: ['Dive into the Kelp Forest', 'Dive into the Coral Reef', 'Dive into Shipwreck Bay', 'Dive into the deepest trenches', 'Dive into Abyss I. It is dark and heavy', 'Dive into Abyss II. Void crystals wait below', 'Dive into Abyss III, the bottom of the sea'] },
    { id: 'speed', tab: 'swim', name: 'Fast Paws', max: 4, cost: [10, 24, 50], desc: ['Swim a little faster', 'Swim faster still', 'Zoom!'] },
    { id: 'lungs', tab: 'swim', name: 'Big Lungs', max: 4, cost: [16, 34, 70], req: { id: 'breath', lvl: 2, name: 'Deep Breath' }, desc: ['Hold your breath longer, bubbles give more', 'Even longer!', 'A champion diver!'] },
    { id: 'fur', tab: 'swim', name: 'Thick Fur', max: 4, cost: [18, 38, 75], req: { id: 'breath', lvl: 3, name: 'Deep Breath' }, desc: ['Your belly empties more slowly', 'Cosy and warm', 'Never hungry!'] },
    { id: 'pouch', tab: 'food', name: 'Big Pouch', max: 4, cost: [10, 24, 50], desc: ['Carry 4 snacks', 'Carry 5 snacks', 'Carry 6 snacks'] },
    { id: 'crack', tab: 'food', name: 'Lucky Paws', max: 4, cost: [10, 24, 50], desc: ['Cracking gets easier', 'Even easier', 'A cracking pro!'] },
    { id: 'net', tab: 'food', name: 'Crab Net', max: 4, cost: [12, 28, 54], req: { id: 'crack', lvl: 2, name: 'Lucky Paws' }, desc: ['Easier to catch crabs', 'Crabs spot you later', 'Nothing escapes you!'] },
    { id: 'nose', tab: 'food', name: 'Sharp Nose', max: 4, cost: [16, 34, 66], req: { id: 'pouch', lvl: 2, name: 'Big Pouch' }, desc: ['Sniff out food nearby (arrows at the edge)', 'Smell food from further away', 'You can smell a lobster a mile off!'] },
    { id: 'toss', tab: 'food', name: 'Mighty Toss', max: 4, cost: [14, 30, 58], req: { id: 'speed', lvl: 2, name: 'Fast Paws' }, desc: ['Thrown snacks scare predators for longer', 'Longer and from further away', 'Predators run a long way!'] },
    // mastery: deeper tech for the tricks and tools you already have
    { id: 'sprint', tab: 'mastery', name: 'Sprint Tail', max: 4, cost: [60, 140, 300], req: { id: 'speed', lvl: 4, name: 'Fast Paws' }, desc: ['Dash recharges faster and goes farther', 'Even faster dashes', 'A blur in the water!'] },
    { id: 'echo', tab: 'mastery', name: 'Echo Tuning', max: 4, cost: [50, 120, 260], req: { id: 'nose', lvl: 3, name: 'Sharp Nose' }, desc: ['Sonar reaches farther and lasts longer', 'Sonar sees even more', 'You hear the whole reef!'] },
    { id: 'pumpm', tab: 'mastery', name: 'Pump Muscles', max: 4, cost: [70, 160, 340], req: { id: 'lungs', lvl: 3, name: 'Big Lungs' }, desc: ['Super launches go higher', 'Even higher!', 'Launch like a rocket!'] },
    { id: 'rock', tab: 'mastery', name: 'Rock Paws', max: 4, cost: [80, 180, 380], req: { id: 'crack', lvl: 3, name: 'Lucky Paws' }, desc: ['A wider chisel zone', 'Wider zone and fewer taps needed', 'Crystals practically fall off!'] },
    { id: 'pfur', tab: 'mastery', name: 'Pressure Fur', max: 4, cost: [150, 400, 800], req: { id: 'breath', lvl: 6, name: 'Deep Breath' }, desc: ['Less deep-sea pressure on your lungs', 'Much less pressure', 'The abyss feels almost light'] },
    // expert: the deepest tech, gated behind Mastery levels
    { id: 'reso', tab: 'expert', name: 'Resonance', max: 4, cost: [110, 260, 520], req: { id: 'echo', lvl: 3, name: 'Echo Tuning' }, desc: ['Mega Ping recharges faster and booms farther', 'Mega Ping again faster and farther', 'A mighty roar! Predators flee from miles away'] },
    { id: 'gourmet', tab: 'expert', name: 'Gourmet Tongue', max: 4, cost: [100, 240, 480], req: { id: 'net', lvl: 3, name: 'Crab Net' }, desc: ['Snacks fill your belly 15% more', 'Snacks fill 30% more', 'Every bite is a feast! 45% more'] },
    { id: 'torpedo', tab: 'expert', name: 'Torpedo Tail', max: 4, cost: [120, 280, 560], req: { id: 'sprint', lvl: 3, name: 'Sprint Tail' }, desc: ['Dashes go farther and shrug off hits longer', 'Even farther, even safer', 'Nothing can touch you mid-dash!'] },
    { id: 'aegis', tab: 'expert', name: 'Bubble Aegis', max: 4, cost: [110, 250, 500], req: { id: 'sprint', lvl: 2, name: 'Sprint Tail' }, desc: ['Bubble shield lasts longer and recharges faster', 'Longer and faster still', 'An almost permanent bubble!'] },
    { id: 'showboat', tab: 'expert', name: 'Showboat', max: 4, cost: [100, 240, 480], req: { id: 'pumpm', lvl: 3, name: 'Pump Muscles' }, desc: ['Air tricks earn 15% more Style', '30% more Style', 'The crowd goes wild! 45% more Style'] },
    { id: 'salvage', tab: 'expert', name: 'Salvage Paws', max: 4, cost: [110, 260, 520], req: { id: 'rock', lvl: 3, name: 'Rock Paws' }, desc: ['A chance of an extra crystal from veins', 'A better chance of extras', 'Veins often crumble into extras!'] },
    { id: 'sense', tab: 'mastery', name: 'Treasure Sense', max: 4, cost: [90, 220, 500], req: { id: 'pouch', lvl: 3, name: 'Big Pouch' }, desc: ['Chests hold more shells, leaps pay more', 'Even richer chests', 'Treasure finds you!'] },
  ];
  // v0.16: upgrades cost a good deal more the higher you climb (the deep Breath levels were already steep)
  UPS.forEach((u) => { u.cost = u.cost.map((c, i) => (u.id === 'breath' && i >= 4 ? c : Math.round(c * (u.id === 'breath' ? 1.6 + 0.3 * i : 1.7 + 0.35 * i)))); });
  OG.UPS = UPS;
  // things you can buy for the Home Raft (shown on the Home page of the raft menu)
  const HOME = [
    { id: 'bed', name: 'Cozy Bed', max: 3, cost: [6, 14], desc: ['Quicker naps that fill your belly more', 'Instant naps that fill you right up!'] },
    { id: 'care', name: 'Pup Toys', max: 3, cost: [8, 16], desc: ['Happy pups dig up shells faster', 'Pups dig up shells super fast!'] },
    { id: 'raft', name: 'Big Raft', max: 3, cost: [10, 22], desc: ['A hut, more deck and a bigger shell pile', 'Lanterns, bunting and the biggest pile'] },
  ];
  HOME.forEach((h) => { h.cost = h.cost.map((c, i) => Math.round(c * (2 + 0.6 * i))); });
  const NAP = { dur: [4, 2.6, 1.4], belly: [0.5, 0.8, 1] };
  const PILE_CAP = [4, 8, 12], DIG_SECS = [42, 28, 17];
  const DEPTH = [0, 180, 280, 380, 520, 700, 850, 1000, 1150]; // how deep each Breath level lets you dive
  const applyUps = () => { G.cap = 2 + G.up.pouch + (OG.lodge.lv.den >= 3 ? 1 : 0) + (OG.lodge.lv.den >= 4 ? 1 : 0); OG.depthLimit = DEPTH[G.up.breath]; };
  const crackP = () => { const l = G.up.crack - 1; return { dur: 1.25 + 0.15 * l, pw: 2.2 + 0.5 * l, gw: 5.5 + 0.8 * l }; };
  // ---------- baby otters hiding around the sea (st: 0 hiding, 1 following you, 2 safe at the raft) ----------
  G.pups = [...OG.caves.slice(0, 5).map((c) => c.x1 - 55), 4440, 8030, ...OG.caves.slice(5).map((c) => c.x1 - 55)].map((x, i) => ({ hx: x, hy: OG.floorY(x) - 7, x, y: OG.floorY(x) - 7, st: 0, raft: 0, ph: i * 1.7, face: i % 2 ? -1 : 1, joy: 0.6 }));
  G.follow = []; G.immune = 0; G.hidden = false; G.sharkHinted = false; G.hideHinted = false;
  const homeCount = () => G.pups.filter((p) => p.st === 2).length;
  const SAVE_KEY = 'otter.save.v2';
  try {
    let sv = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    const old = !sv;
    if (old) sv = JSON.parse(localStorage.getItem('otter.save.v1') || 'null'); // v1 worlds had different pups and chests
    if (sv && typeof sv.shells === 'number') G.shells = sv.shells;
    if (!old && sv && typeof sv.pm === 'number') OG.playMs = sv.pm;
    if (!old && sv && Array.isArray(sv.pups)) sv.pups.forEach((v, i) => { if (v === 2 && G.pups[i]) G.pups[i].st = 2; });
    if (!old && sv && sv.home) for (const k in G.home) if (typeof sv.home[k] === 'number') G.home[k] = clamp(Math.round(sv.home[k]), 1, 3);
    if (!old && sv && typeof sv.pile === 'number') G.pile = clamp(Math.round(sv.pile), 0, 12);
    if (!old && sv && Array.isArray(sv.chests)) sv.chests.forEach((id) => { const c = OG.chests[id]; if (c) { c.open = true; const ct = sv.chestT && sv.chestT[id]; c.at = ct && ct < 1e11 ? ct : OG.playMs; } });
    if (!old && sv && Array.isArray(sv.rafts)) sv.rafts.forEach((i) => { if (i >= 0 && i < G.visited.length) G.visited[i] = true; });
    if (sv && sv.up) for (const k in G.up) if (typeof sv.up[k] === 'number') G.up[k] = clamp(Math.round(sv.up[k]), 1, k === 'breath' ? 8 : 4);
    try { if (!old && sv && sv.ex) OG.extras.load(sv.ex); } catch (_) {}
    try { if (!old && sv && sv.lodge) OG.lodge.load(sv.lodge); } catch (_) {}
    try { if (!old && sv && sv.shore) OG.shore.load(sv.shore); } catch (_) {}
    try { if (!old && sv && sv.eg) OG.eggs.load(sv.eg); } catch (_) {}
    try { if (!old && sv && sv.mv) OG.moves.load(sv.mv); } catch (_) {}
    try { if (!old && sv && sv.st) OG.struct.load(sv.st); } catch (_) {}
    try { if (!old && sv && sv.fm) OG.family.load(sv.fm); } catch (_) {}
    try { if (!old && sv && sv.zn) OG.zones.load(sv.zn); } catch (_) {}
    try { if (!old && sv && sv.ld) OG.land.load(sv.ld); } catch (_) {}
  } catch (_) {}
  applyUps();
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ shells: G.shells, up: G.up, home: G.home, pile: G.pile, pups: G.pups.map((p) => (p.st === 2 ? 2 : 0)), chests: OG.chests.filter((c) => c.open).map((c) => c.id), chestT: OG.chests.reduce((m, c) => { if (c.open) m[c.id] = c.at || OG.playMs; return m; }, {}), rafts: G.visited.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), ex: OG.extras.dump(), lodge: OG.lodge.dump(), shore: OG.shore.dump(), eg: OG.eggs.dump(), mv: OG.moves.dump(), st: OG.struct.dump(), fm: OG.family.dump(), zn: OG.zones.dump(), ld: OG.land.dump(), pm: Math.round(OG.playMs) })); } catch (_) {} }
  const toast = (s) => { G.toast = s; G.toastT = 2.6; };

  const MAXV = 62, BOOST = 1.7, BREATH_SECS = 32;
  const breathSecs = () => BREATH_SECS + 12 * (G.up.breath - 1) + 9 * (G.up.lungs - 1);
  const NOSE = [0, 90, 150, 230];
  const otter = { x: 330, y: 90, vx: 0, vy: 0, face: 1, anim: 0, tilt: 0, moving: false };
  OG.otterRef = otter;
  const cam = { x: 0, y: 0 };
  const bubbles = [], parts = [], floaters = [];
  let trailT = 0, breathT = 2;
  const ventTimers = OG.vents.map(() => Math.random());

  // ---------- food in the world (spread out: you have to go looking) ----------
  const items = []; OG.items = items;
  {
    let sd = 99;
    const r = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
    const mk = (type, x) => ({ type, x, home: x, y: OG.floorY(x) - TYPES[type].lift, alive: true, respawn: 0, ph: r() * TAU, tx: x, wait: r() * 3, dir: 1, moving: false });
    // scatter n items of a type across [a, b], keeping a gap between neighbours; caves only when asked
    const scatter = (type, a, b, n, gap, cave) => {
      for (let k = 0, tries = 0; k < n && tries < n * 40; tries++) {
        const x = a + r() * (b - a);
        if (!cave && OG.nearCave(x)) continue;
        if (items.some((it) => it.type === type && Math.abs(it.x - x) < gap)) continue;
        items.push(mk(type, x)); k++;
      }
    };
    const ZONES = OG.BIOMES.map((bm, i) => [i ? bm.x0 + 30 : 230, bm.x1 - 50]);
    const flat = (x) => Math.abs(OG.floorY(x + 7) - OG.floorY(x - 7)) < 9;
    const spread = (type, a, b, n, gap) => {
      for (let k = 0, tries = 0; k < n && tries < n * 60; tries++) {
        const x = a + r() * (b - a);
        if (OG.nearCave(x) || !flat(x) || items.some((it) => it.type === type && Math.abs(it.x - x) < gap)) continue;
        items.push(mk(type, x)); k++;
      }
    };
    // clams grow in beds: a few together, then long empty stretches (use a Sharp Nose to find them)
    const bed = (a, b, beds, per) => {
      for (let k = 0, tries = 0; k < beds && tries < 200; tries++) {
        const cx = a + 60 + r() * (b - a - 120);
        if (OG.nearCave(cx) || OG.nearTrench(cx, 20) || items.some((it) => it.type === 'clam' && Math.abs(it.x - cx) < 420)) continue;
        for (let m = 0, t2 = 0; m < per && t2 < 40; t2++) {
          const x = cx + (r() - 0.5) * 120;
          if (OG.nearCave(x) || !flat(x) || items.some((it) => it.type === 'clam' && Math.abs(it.x - x) < 24)) continue;
          items.push(mk('clam', x)); m++;
        }
        k++;
      }
    };
    [[3, 3], [3, 3], [3, 3], [2, 3], [1, 3], [3, 3], [3, 3]].forEach((bp, i) => bed(ZONES[i][0], ZONES[i][1], bp[0], bp[1]));
    OG.rocks.filter((rk, i) => i % 3 === 0 && rk.x > 250 && flat(rk.x)).slice(0, 26).forEach((rk, i) => items.push(mk('urchin', rk.x + (i % 2 ? 1 : -1) * (rk.a + 4))));
    [3, 4, 5, 4, 2, 5, 5].forEach((n, i) => spread('crab', ZONES[i][0], ZONES[i][1], n, 120));
    [0, 0, 4, 5, 5, 7, 6].forEach((n, i) => spread('oyster', ZONES[i][0], ZONES[i][1], n, 110));
    [0, 0, 0, 3, 4, 5, 5].forEach((n, i) => spread('lobster', ZONES[i][0], ZONES[i][1], n, 200));
    OG.caves.forEach((c) => scatter('oyster', c.x0 + 100, c.x1 - 90, 3, 40, true));
    // trench bottoms hold the best food
    OG.TRENCHES.forEach((tr, i) => {
      if (i >= 2) for (let k = 0; k < 3; k++) items.push(mk('oyster', tr.c + (k - 1) * 34 + 8));
      if (i >= 3) items.push(mk('lobster', tr.c + 55));
      if (i < 2) for (let k = 0; k < 2; k++) items.push(mk('urchin', tr.c + (k ? 30 : -30)));
    });
  }

  // ---------- effects ----------
  function spark(x, y, n, col, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = (spd || 16) * (0.4 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, life: 0.6 + Math.random() * 0.5, max: 1.1, size: 0.4 + Math.random() * 0.7, col, grav: 10 });
    }
  }
  function droplets(x, y, n) {
    for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * 22, vy: -(20 + Math.random() * 34), life: 0.7, max: 0.7, size: 0.5 + Math.random() * 0.6, col: '#dff6ff', grav: 90 });
  }
  function pieces(x, y, col) {
    for (let i = 0; i < 7; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: -(14 + Math.random() * 30), life: 0.9, max: 0.9, size: 1 + Math.random() * 0.8, col, grav: 90 });
  }
  function floater(text, x, y, color, size) { floaters.push({ text, x, y, life: 1.1, color, size }); }
  function addBubble(x, y, r, vy) { if (bubbles.length < 140) bubbles.push({ x, y, r, vy, ph: Math.random() * TAU }); }

  // ---------- cracking a shell (floating on your back at the surface) ----------
  const RT = 7, R0 = 22;
  const crack = { active: false, exiting: false, flip: 0, enterT: 0, type: null, need: 0, hits: 0, perfects: 0, ringT: -1, doneT: 0, bump: 0, showMeat: false };
  const shellPos = () => ({ x: otter.x + otter.face * 5.5, y: otter.y - 12 });

  function loadNext() {
    const c = crack;
    c.type = G.pouch[0]; c.need = TYPES[c.type].hard; c.hits = 0; c.perfects = 0; c.ringT = -0.6; c.showMeat = false;
  }
  function startCrack() {
    const c = crack;
    c.active = true; c.exiting = false; c.enterT = 0; c.doneT = 0;
    loadNext();
    OG.audio.ui();
  }
  function finishItem() {
    const c = crack, def = TYPES[c.type], p = shellPos();
    G.pouch.shift();
    G.belly = Math.min(1, G.belly + def.food * (1 + 0.15 * (G.up.gourmet - 1)));
    const gain = 1 + c.perfects + def.bonus;
    G.shells += gain; save();
    c.doneT = 1.0; c.showMeat = true;
    floater('+' + gain, p.x, p.y - 20, '#ffe28a', 8);
    pieces(p.x, p.y, c.type === 'crab' || c.type === 'lobster' ? '#e8603c' : c.type === 'urchin' ? '#6b3c9e' : c.type === 'oyster' ? '#bdb4d8' : '#f2c6d0');
    setTimeout(() => OG.audio.eat(), 180);
  }
  function judge(r, timeout) {
    const c = crack, p = shellPos();
    const err = Math.abs(r - RT), P = crackP();
    const res = timeout ? 'miss' : err <= P.pw ? 'perfect' : err <= P.gw ? 'good' : 'miss';
    c.ringT = -0.55;
    if (res === 'miss') {
      OG.audio.miss(); floater('Miss', p.x, p.y - 22, '#aee0ff', 5.6);
      return;
    }
    c.hits++; c.bump = 1;
    if (res === 'perfect') {
      c.perfects++; OG.audio.perfect(); OG.input.rumble(0.3, 0.6, 100);
      floater('Perfect!', p.x, p.y - 22, '#ffe066', 6.4); spark(p.x, p.y, 16, '#fff2a0', 28);
    } else {
      OG.audio.good(); OG.input.rumble(0.1, 0.35, 70);
      floater('Good', p.x, p.y - 22, '#ffffff', 5.6); spark(p.x, p.y, 7, '#ffffff', 18);
    }
    if (c.hits >= c.need) finishItem();
  }
  function updateCrack(dt, playing, inp) {
    const c = crack, o = otter;
    c.flip += clamp(((c.active && !c.exiting) || G.nap ? 1 : 0) - c.flip, -3 * dt, 3 * dt);
    c.bump = Math.max(0, c.bump - dt * 4);
    if (!c.active) {
      if (playing && inp.actionPressed && o.y <= SURF + 4 && G.pouch.length > 0 && !G.nearRaft) startCrack();
      return;
    }
    c.enterT += dt;
    if (c.exiting) { if (c.flip <= 0.001) { c.active = false; c.exiting = false; c.type = null; } return; }
    if (c.enterT > 0.6 && inp.moveStrength > 0.6 && inp.source !== 'mouse') { c.exiting = true; return; }
    if (c.doneT > 0) {
      c.doneT -= dt;
      if (c.doneT <= 0) { if (G.pouch.length) loadNext(); else c.exiting = true; }
      return;
    }
    if (c.flip < 0.95) return;
    c.ringT += dt;
    if (c.ringT < 0) return;
    const P = crackP(), r = R0 * (1 - c.ringT / P.dur);
    const tap = inp.actionPressed || inp.boostPressed || inp.clickPressed;
    if (tap && c.ringT > 0.15) judge(r, false);
    else if (c.ringT >= P.dur) judge(-99, true);
  }

  // ---------- sharks (each patrols a zone), cave eels (a fixed rhythm to learn), baby otters ----------
  // sharks patrol the open water; anglerfish haunt the dark. Both give up if you hide, and both can be shooed with a thrown snack.
  const mkShark = (x, z0, z1, y0, y1, kind) => ({ x, y: (y0 + y1) / 2, vx: 0, vy: 0, face: 1, state: 'patrol', tx: x, ty: (y0 + y1) / 2, cool: 0, z0, z1, y0, y1, kind: kind || 'shark', fleeT: 0 });
  const sharks = [
    mkShark(2500, 2100, 3800, 150, 330), mkShark(4500, 3950, 5650, 190, 400), mkShark(6300, 5800, 7500, 260, 470),
    mkShark(7900, 7650, 8500, 380, 640, 'angler'), mkShark(9000, 8600, 9500, 360, 620, 'angler'),
    mkShark(10900, 9700, 12700, 260, 500), mkShark(10380, 10150, 10600, 430, 590, 'angler'), mkShark(14000, 12900, 15950, 130, 270),
  ];
  const shark = sharks[0];
  const EEL_CYC = {
    kelp: { safe: 2.8, warn: 1.0, strike: 0.25, hold: 0.55, retract: 0.55 },
    reef: { safe: 2.1, warn: 0.9, strike: 0.22, hold: 0.5, retract: 0.5 },
    deep: { safe: 1.6, warn: 0.8, strike: 0.2, hold: 0.45, retract: 0.4 },
    ruins: { safe: 1.45, warn: 0.75, strike: 0.2, hold: 0.42, retract: 0.4 },
  };
  const eels = [], puffers = [];
  OG.caves.forEach((c, ci) => {
    if (c.haz === 'eel') {
      const cyc = EEL_CYC[c.id], P = cyc.safe + cyc.warn + cyc.strike + cyc.hold + cyc.retract;
      const xs = c.n === 1 ? [c.x0 + 50] : c.n === 2 ? [c.x0 + 55, c.x0 + 190] : [c.x0 + 60, c.x0 + 170, c.x0 + 290];
      xs.forEach((x, k) => eels.push({ x, cyc, P, off: (k * P) / xs.length + ci * 0.7, L: 0, st: 'safe', last: 'safe', full: OG.floorY(x) - OG.roofY(x) - 2 }));
    } else {
      // puffers bob up and down the tunnel: wait until one is at the top or bottom, then slip past
      const P = c.id === 'tide' ? 4.6 : 3.4, xs = c.n === 1 ? [c.x0 + 150] : [c.x0 + 100, c.x0 + 200, c.x0 + 300];
      xs.forEach((x, k) => puffers.push({ x, P, ph: (k / xs.length) * TAU * 1.3 + ci, y: 0, vy: 0 }));
    }
  });
  function eelPhase(e) {
    const c = e.cyc; let tt = (G.t + e.off) % e.P;
    if (tt < c.safe) return ['safe', 0];
    tt -= c.safe; if (tt < c.warn) return ['warn', 4 + 9 * Math.min(1, (tt / c.warn) * 5)];
    tt -= c.warn; if (tt < c.strike) { const u = tt / c.strike; return ['strike', 13 + (e.full - 13) * (1 - (1 - u) * (1 - u))]; }
    tt -= c.strike; if (tt < c.hold) return ['hold', e.full];
    tt -= c.hold; return ['retract', e.full * (1 - tt / c.retract)];
  }
  const trail = []; let trailS = 0;
  function pickTarget(s, away) {
    s.tx = away ? clamp(s.x + Math.sign(s.x - otter.x || 1) * 220, s.z0, s.z1) : s.z0 + Math.random() * (s.z1 - s.z0);
    s.ty = Math.min(s.y0 + Math.random() * (s.y1 - s.y0), OG.floorY(s.tx) - 30);
    const sl = OG.slabTop(s.tx); if (sl !== null) s.ty = Math.min(s.ty, sl - 22);
  }
  function hiddenInKelp() {
    for (const k of OG.kelpStalks) {
      if (Math.abs(k.x - otter.x) < 7) { const fy = OG.floorY(k.x); if (otter.y > fy - k.len * 0.92 && otter.y < fy + 2) return true; }
    }
    return false;
  }
  function bonk(dx, maxLose, s) {
    const o = otter, inp = OG.input;
    G.immune = 3; OG.danger.hit(maxLose > 1 ? 0.3 : 0.2, 'bite', xapi, null);
    if (s) { s.state = 'patrol'; s.cool = 7; pickTarget(s, true); }
    G.pouch.length -= Math.min(maxLose, G.pouch.length);
    o.vx = Math.sign(dx || 1) * 110; o.vy = -30;
    floater('Oops!', o.x, o.y - 16, '#ffb7a3', 7); OG.audio.miss(); inp.rumble(0.5, 0.8, 250);
    for (let i = 0; i < 8; i++) addBubble(o.x + (Math.random() - 0.5) * 10, o.y + (Math.random() - 0.5) * 6, 0.6 + Math.random(), 18 + Math.random() * 12);
  }
  function scare(s) { // a thrown snack: swim away for a while
    const L = G.up.toss - 1; s.state = 'patrol'; s.cool = 9 + 2.5 * L; s.fleeT = 3.2 + 1.0 * L; pickTarget(s, true);
  }
  function updateShark(s, dt, playing) {
    const o = otter, inp = OG.input, ang = s.kind === 'angler';
    if (s.cool > 0) s.cool -= dt;
    if (s.fleeT > 0) s.fleeT -= dt;
    const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy);
    const inZone = o.x > s.z0 - 40 && o.x < s.z1 + 40;
    const visible = playing && o.y > SURF + 10 && !G.hidden && G.immune <= 0 && OG.roofY(o.x) === null && inZone;
    let tx = s.tx, ty = s.ty, sp = s.fleeT > 0 ? 76 : ang ? 22 : 30;
    if (s.state === 'chase') {
      if (!visible || d > (ang ? 140 : 170)) { s.state = 'patrol'; s.cool = 4; pickTarget(s, false); floater('?', s.x, s.y - 18, '#ffffff', 9); }
      else { tx = o.x; ty = o.y; sp = ang ? 42 : 50; }
    } else {
      if (visible && d < (ang ? 80 : 95) && s.cool <= 0) {
        s.state = 'chase'; OG.audio.warn(); inp.rumble(0.3, 0.3, 150);
        if (!G.sharkHinted) { G.sharkHinted = true; toast(ang ? 'An anglerfish! Throw a snack or hide' : 'A shark! Hide in kelp, or throw a snack'); }
      }
      if (Math.hypot(s.tx - s.x, s.ty - s.y) < 6) pickTarget(s, false);
    }
    const a = Math.atan2(ty - s.y, tx - s.x), k = Math.min(1, dt * 3);
    s.vx += (Math.cos(a) * sp - s.vx) * k; s.vy += (Math.sin(a) * sp - s.vy) * k;
    s.x = clamp(s.x + s.vx * dt, s.z0, s.z1);
    let ymax = OG.floorY(s.x) - 14; const sl = OG.slabTop(s.x); if (sl !== null) ymax = Math.min(ymax, sl - 14);
    s.y = clamp(s.y + s.vy * dt, Math.min(Math.max(SURF + 70, s.y0 - 40), ymax - 2), ymax);
    if (Math.abs(s.vx) > 4) s.face = s.vx > 0 ? 1 : -1;
    if (s.state === 'chase' && d < (ang ? 16 : 13) && G.immune <= 0 && playing) bonk(dx, 2, s);
  }

  // ---------- throwing a snack to shoo a predator ----------
  const shots = [];
  const lowestSnack = () => { let bi = 0; G.pouch.forEach((ty, i) => { if (TYPES[ty].rank < TYPES[G.pouch[bi]].rank) bi = i; }); return bi; };
  function doThrow(inp) {
    const o = otter;
    if (G.throwCD > 0) return;
    G.throwCD = 0.6;
    if (!G.pouch.length) { toast('Pick up a snack to throw!'); OG.audio.miss(); return; }
    const type = G.pouch.splice(lowestSnack(), 1)[0];
    let dx = o.face, dy = 0;
    if (inp.moveStrength > 0.35) { const m = Math.hypot(inp.x, inp.y) || 1; dx = inp.x / m; dy = inp.y / m; }
    let best = null, bd = 150 + 22 * (G.up.toss - 1);   // gentle aim-assist toward any predator in front
    for (const s of sharks) {
      const px = s.x - o.x, py = s.y - o.y, d = Math.hypot(px, py);
      if (d < bd && (px * dx + py * dy) / (d || 1) > 0.8) { best = s; bd = d; }
    }
    if (best) { const m = Math.hypot(best.x - o.x, best.y - o.y) || 1; dx = (best.x - o.x) / m; dy = (best.y - o.y) / m; }
    shots.push({ x: o.x + dx * 8, y: o.y + dy * 6, vx: dx * 150, vy: dy * 150, type, life: 1.1, rot: 0 });
    OG.audio.throw(); inp.rumble(0.05, 0.2, 60);
  }
  function updateShots(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const h = shots[i];
      h.life -= dt; h.rot += dt * 14;
      const dr = Math.exp(-0.9 * dt); h.vx *= dr; h.vy = h.vy * dr + 14 * dt;
      h.x += h.vx * dt; h.y += h.vy * dt;
      let hit = null;
      for (const s of sharks) if (Math.hypot(s.x - h.x, s.y - h.y) < (s.kind === 'angler' ? 13 : 16)) { hit = s; break; }
      if (hit) {
        scare(hit); shots.splice(i, 1); OG.audio.thunk(); OG.input.rumble(0.2, 0.3, 90);
        floater('Shoo!', hit.x, hit.y - 18, '#fff4a8', 7); spark(hit.x, hit.y, 12, '#fff2a0', 26);
        continue;
      }
      if (h.life <= 0 || h.y > OG.floorY(h.x) || h.y < SURF) { for (let k = 0; k < 3; k++) addBubble(h.x, h.y, 0.5 + Math.random() * 0.5, 14); shots.splice(i, 1); }
    }
  }
  const amb = { heartT: 2, pupT: 5, folT: 4 };
  function homePos(p) {
    const hp = G.pups.filter((q) => q.st === 2), i = hp.indexOf(p); if (i < 0) return null;
    const deck = 34.5 + 11.5 * (G.home.raft - 1), sp = Math.min(6.4, (deck - 10) / 6);
    return { x: OG.RAFTS[0] - 3 - ((hp.length - 1) * sp) / 2 + i * sp, y: SURF - 5 - (i % 2 ? 1.2 : 0) };
  }
  function updateWorldLife(dt, playing) {
    const o = otter, inp = OG.input;
    G.hidden = playing && !crack.active && hiddenInKelp();
    if (G.hidden && !G.hideHinted) { G.hideHinted = true; toast('Hidden in the kelp!'); }
    if (G.immune > 0) G.immune -= dt;
    trailS -= dt; if (trailS <= 0) { trailS = 0.05; trail.push({ x: o.x, y: o.y, face: o.face }); if (trail.length > 160) trail.shift(); }
    for (const s of sharks) updateShark(s, dt, playing);
    for (const pf of puffers) {
      const fy = OG.floorY(pf.x), rf = OG.roofY(pf.x);
      if (rf === null) continue;
      const py = (rf + fy) / 2 + Math.sin((G.t * TAU) / pf.P + pf.ph) * ((fy - rf) / 2 - 7);
      pf.vy = py - pf.y; pf.y = py;
      if (playing && G.immune <= 0 && Math.abs(o.x - pf.x) < 10 && Math.abs(o.y - py) < 10.5) bonk(o.x - pf.x, 1, null);
    }
    for (const e of eels) {
      const [st, L] = eelPhase(e); e.st = st; e.L = L;
      if (st !== e.last) {
        if (playing && Math.abs(o.x - e.x) < 150) {
          if (st === 'warn') OG.audio.warn();
          if (st === 'strike') { OG.audio.splash(); inp.rumble(0.1, 0.4, 80); }
        }
        e.last = st;
      }
      if (playing && L > 10 && G.immune <= 0 && Math.abs(o.x - e.x) < 8.5 && o.y > OG.floorY(e.x) - L - 4) bonk(o.x - e.x, 1, null);
    }
    G.pups.forEach((p) => { p.ph += dt * (p.st === 1 ? 6 : 1.4); });
    for (const p of G.pups) {
      if (p.st === 0 && playing && Math.hypot(o.x - p.x, o.y - p.y) < 15) {
        p.st = 1; G.follow.push(p); toast('Found a baby otter! Take it to the Home Raft'); OG.audio.sparkle(); OG.audio.collect();
        spark(p.x, p.y, 14, '#ffd9a0', 22); inp.rumble(0.2, 0.3, 120);
      }
    }
    G.follow.forEach((p, i) => {
      const q = trail[Math.max(0, trail.length - 1 - (i + 1) * 7)] || o;
      p.x += (q.x - p.x) * Math.min(1, dt * 9); p.y += (q.y - p.y) * Math.min(1, dt * 9); p.face = q.face;
    });
    if (playing && G.nearRaft && G.raftIdx > 0 && G.follow.length && !G.homeHinted) { G.homeHinted = true; toast('Baby otters move in at the Home Raft on the far left'); }
    if (playing && G.nearRaft && G.raftIdx === 0 && G.follow.length) {
      const n = G.follow.length;
      for (const p of G.follow) { p.st = 2; p.raft = 0; p.joy = 0.7; spark(p.x, SURF, 10, '#ffe28a', 22); floater('+5', p.x, SURF - 10, '#ffe28a', 7); OG.audio.pup(); }
      G.follow.length = 0; G.shells += 5 * n; save(); OG.audio.perfect(); OG.audio.sparkle(); inp.rumble(0.3, 0.6, 200);
      if (homeCount() === G.pups.length) { G.banner = { name: 'Otter family complete!', sub: 'Everyone is home safe' }; G.bannerT = 4; G.bannerAt = G.t; }
      else toast(n > 1 ? 'Pups moved in! Feed them at the Home menu' : 'A pup moved in! Feed it at the Home menu');
    }
    // home life: pups get hungry, happy pups dig up shells, and squeak
    const homePups = G.pups.filter((p) => p.st === 2);
    let happy = 0;
    for (const p of homePups) { p.joy = Math.max(0, p.joy - dt / 300); if (p.joy > 0.25) happy++; }
    if (homePups.length) {
      if (G.pile < PILE_CAP[G.home.raft - 1]) G.pileT += (dt * happy * OG.weather.pileMul()) / (DIG_SECS[G.home.care - 1] * 3 * OG.lodge.digMul()); else G.pileT = 0;
      if (G.pileT >= 1) {
        G.pileT = 0; G.pile++; save();
        const hx = OG.RAFTS[0];
        if (Math.abs(o.x - hx) < 260) { OG.audio.heart(); spark(hx + 16, SURF - 3, 6, '#ffe28a', 14); }
      }
      amb.heartT -= dt;
      if (amb.heartT <= 0) {
        amb.heartT = 2.2 + Math.random() * 2.5;
        const hp = homePups.filter((p) => p.joy > 0.5); const p = hp[Math.floor(Math.random() * hp.length)];
        if (p && homePos(p)) { const q = homePos(p); floater('\u2665', q.x, q.y - 12, '#ff8fb0', 6); }
      }
      amb.pupT -= dt;
      if (amb.pupT <= 0) { amb.pupT = 7 + Math.random() * 7; if (Math.abs(o.x - OG.RAFTS[0]) < 240) OG.audio.pup(); }
    }
    if (G.follow.length) { amb.folT -= dt; if (amb.folT <= 0) { amb.folT = 6 + Math.random() * 8; OG.audio.pup(); } }
    if (playing && G.pile > 0 && G.nearRaft && G.raftIdx === 0 && !crack.active) {
      const n = G.pile; G.pile = 0; G.shells += n; save();
      floater('+' + n, OG.RAFTS[0] + 16, SURF - 14, '#ffe28a', 8); spark(OG.RAFTS[0] + 14, SURF - 4, 12, '#ffe28a', 22); OG.audio.collect(); OG.audio.sparkle();
    }
  }

  // ---------- big air bubbles (breathe!) and treasure chests ----------
  OG.CHEST_RESET_MS = 30 * 60 * 1000;   // chests refill after 30 minutes of actual play (time away does not count)
  OG.playMs = OG.playMs || 0;
  const airState = OG.airs.map(() => ({ alive: true, respawn: 0, pop: 0 }));
  function updateAirChests(dt, playing) {
    const o = otter, inp = OG.input;
    OG.airs.forEach((a, i) => {
      const st = airState[i];
      if (st.pop > 0) { st.pop += dt * 4; if (st.pop >= 1) st.pop = 0; }
      if (!st.alive) { if (G.t >= st.respawn && Math.abs(a.x - (cam.x + VW / 2)) > VW * 0.75) st.alive = true; return; }
      if (playing && G.breath < 0.9 && Math.abs(o.x - a.x) < 13 && Math.abs(o.y - a.y) < 13) {
        st.alive = false; st.pop = 0.001; st.respawn = G.t + 25 + Math.random() * 10;
        G.breath = Math.min(1, G.breath + 0.55 + 0.07 * (G.up.lungs - 1));
        OG.audio.air(); inp.rumble(0.15, 0.2, 80); spark(a.x, a.y, 10, '#c9f3ff', 20);
        floater('Ahh!', a.x, a.y - 10, '#c9f3ff', 6.4);
        for (let k = 0; k < 6; k++) addBubble(a.x + (Math.random() - 0.5) * 8, a.y + (Math.random() - 0.5) * 6, 0.5 + Math.random() * 0.8, 16 + Math.random() * 10);
      }
    });
    let refilled = false; const nowMs = OG.playMs;
    for (const c of OG.chests) if (c.open && c.at && nowMs - c.at > OG.CHEST_RESET_MS) { c.open = false; c.at = 0; refilled = true; }
    if (refilled) { save(); if (playing) toast('Treasure chests have refilled!'); }
    for (const c of OG.chests) {
      if (c.open || !playing) continue;
      if (Math.abs(o.x - c.x) < 12 && Math.abs(o.y - (c.y - 4)) < 13) {
        c.open = true; c.at = OG.playMs; G.shells += Math.round(c.v * (1 + 0.25 * (G.up.sense - 1)) * (OG.zones.perk('wreck') ? 1.25 : 1)); save();
        OG.audio.chest(); inp.rumble(0.3, 0.6, 200);
        floater('+' + c.v, c.x, c.y - 20, '#ffe28a', 9); spark(c.x, c.y - 6, 26, '#ffe070', 34);
        G.banner = { name: 'Treasure!', sub: '+' + c.v + ' shells' }; G.bannerT = 3; G.bannerAt = G.t;
      }
    }
  }

  // what the extras (pals, rallies, digging) can do in the world
  const R_POS = () => OG.rooms.pos;
  const xapi = {
    floater: (s, x, y, col, size) => floater(s, x, y, col, size), spark: (x, y, n, col, spd) => spark(x, y, n, col, spd), toast: (s) => toast(s), save: () => save(),
    shells: (n) => { G.shells += n; }, sfx: (n) => { try { OG.audio[n] && OG.audio[n](); } catch (_) {} },
    bubble: (x, y) => addBubble(x, y, 0.5 + Math.random() * 0.8, 16 + Math.random() * 12), rumble: (a, b, ms) => OG.input.rumble(a, b, ms),
    enter: (id) => OG.rooms.enter(id, G, xapi),
    exitTo: (x) => { otter.x = x; otter.y = OG.floorY(x) - 14; otter.vx = otter.vy = 0; trail.length = 0; for (const p of G.follow) { p.x = otter.x; p.y = otter.y; } const c = camTarget(null); cam.x = c.x; cam.y = c.y; G.air = null; G.onLand = false; },
    megaScare: (x, y, R) => { let n = 0; for (const s of sharks) { if (Math.hypot(s.x - x, s.y - y) > R) continue; n++; s.state = 'patrol'; s.cool = 45; s.fleeT = 14; s.tx = Math.abs(s.z0 - x) > Math.abs(s.z1 - x) ? s.z0 + 30 : s.z1 - 30; s.ty = (s.y0 + s.y1) / 2; s.vx = Math.sign(s.tx - s.x) * 90; floater('!', s.x, s.y - 18, '#ffe070', 9); } return n + OG.abyss.scareAll(x, y, R); },
    exitLand: (x, y) => { otter.x = y === undefined ? x + 2 : x; otter.y = y === undefined ? SURF - 6 : y; otter.vx = otter.vy = 0; trail.length = 0; for (const p of G.follow) { p.x = otter.x; p.y = otter.y; } const c = camTarget(null); cam.x = c.x; cam.y = c.y; G.air = null; G.onLand = y === undefined; },
    napDone: () => { G.belly = Math.min(1, G.belly + NAP.belly[G.home.bed - 1]); G.breath = 1; OG.danger.heal(xapi); OG.lodge.onNap(xapi); OG.audio.chime(); },
    takeSnack: () => { if (!G.pouch.length) return -1; const bi = lowestSnack(), ty = G.pouch.splice(bi, 1)[0]; return TYPES[ty].rank; },
    feedPup: (p) => { if (!G.pouch.length) { toast('Bring a snack to feed them!'); OG.audio.miss(); return false; } const bi = lowestSnack(), ty = G.pouch.splice(bi, 1)[0]; p.joy = Math.min(1, p.joy + 0.55 + 0.08 * TYPES[ty].rank); OG.audio.eat(); OG.audio.pup(); floater('\u2665', R_POS().x, R_POS().y - 14, '#ff8fb0', 7); return true; },
    openBuild: () => { G.lodgeMenu = true; G.state = 'shop'; G.navPrev = 0; G.navX = 0; G.page = 0; G.sel = 0; G.rows = buildRows(); G.toastT = 0; G.bannerT = 0; OG.audio.ui(); },
    banner: (name, sub) => { G.banner = { name, sub }; G.bannerT = 3.2; G.bannerAt = G.t; },
  };

  // ---------- helpers ----------
  function toggleFs() {
    try { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); } catch (_) {}
  }
  OG.otterScreenPx = function () {
    const r = canvas.getBoundingClientRect(), k = r.width / VW;
    return { x: r.left + (otter.x - cam.x) * k, y: r.top + (otter.y - cam.y) * k, scale: k };
  };
  function camTarget(inp) {
    return {
      x: clamp(otter.x - VW / 2 + otter.face * 22 + (inp ? inp.lookX * 46 : 0), 0, MAXCX),
      y: clamp(otter.y - VH / 2 + 8 + (inp ? inp.lookY * 32 : 0), G.air ? -270 : 0, MAXCY),
    };
  }
  { const c = camTarget(null); cam.x = c.x; cam.y = c.y; }

  // ---------- raft menu: a Gear page at every raft, plus a Home page at the Home Raft ----------
  const homePupsList = () => G.pups.filter((p) => p.st === 2);
  // rare materials needed for each upgrade step (index = current level - 1)
  const UPMATS = {
    breath: [null, { coral: 3 }, { plank: 4, pearl: 2 }, { pearl: 5, stone: 3 }, { pearl: 8, stone: 6, ice: 6 }, { void: 6, stone: 10, ice: 8 }, { void: 12, pearl: 12, ice: 10 }],
    sprint: [{ kelp: 4, coral: 3 }, { plank: 4, pearl: 3 }, { void: 2, ice: 4 }], echo: [{ pearl: 3 }, { pearl: 4, coral: 4 }, { void: 2, pearl: 6 }], pumpm: [{ coral: 3, wood: 3 }, { plank: 4, stone: 3 }, { void: 3, stone: 6 }],
    rock: [{ stone: 3 }, { stone: 5, ice: 3 }, { void: 3, ice: 5 }], pfur: [{ ice: 5, pearl: 4 }, { void: 4, ice: 6 }, { void: 8, pearl: 8 }], sense: [{ wood: 4, kelp: 4 }, { plank: 5, pearl: 4 }, { void: 4, plank: 8 }], speed: [null, { kelp: 4, coral: 3 }, { plank: 5, ice: 3 }],
    lungs: [{ kelp: 3 }, { coral: 4, plank: 3 }, { pearl: 4, ice: 4 }], fur: [{ kelp: 3 }, { ice: 3 }, { ice: 6, stone: 3 }],
    pouch: [{ wood: 3 }, { kelp: 4 }, { coral: 4, plank: 2 }], crack: [{ wood: 3 }, { coral: 3 }, { stone: 4 }], net: [{ coral: 2 }, { plank: 3 }, { stone: 3, pearl: 2 }],
    reso: [{ pearl: 5, stone: 3 }, { pearl: 6, ice: 5, void: 2 }, { void: 6, pearl: 10 }], gourmet: [{ coral: 4, kelp: 4 }, { plank: 5, pearl: 3 }, { void: 3, ice: 6 }],
    torpedo: [{ plank: 4, coral: 4 }, { stone: 5, ice: 4 }, { void: 4, stone: 8 }], aegis: [{ pearl: 3, kelp: 5 }, { pearl: 5, stone: 4 }, { void: 3, ice: 6 }],
    showboat: [{ coral: 5, plank: 3 }, { pearl: 4, stone: 4 }, { void: 3, pearl: 8 }], salvage: [{ stone: 4, wood: 4 }, { stone: 6, ice: 4 }, { void: 4, stone: 8 }],
    nose: [{ pearl: 2 }, { pearl: 3, coral: 2 }, { pearl: 5, ice: 3 }], toss: [{ wood: 2, kelp: 2 }, { plank: 3 }, { ice: 4 }],
  };
  const TABS = { mastery: 'Mastery', expert: 'Expert', swim: 'Swim', food: 'Food', home: 'Home', go: 'Travel', build: 'Lodge', craft: 'Craft', family: 'Family', style: 'Style' };
  OG.TABS = TABS;
  function buildRows() {
    const rs = [], lockOf = (u) => (u.req && G.up[u.req.id] < u.req.lvl ? u.req : null);
    const row = (id, name, lvl, max, costArr, descArr, u) => {
      const lk = u ? lockOf(u) : null;
      const um = u && UPMATS[id] && lvl < max ? UPMATS[id][lvl - 1] : null;
      return { id, name, lvl, max, mats: um ? OG.lodge.matRows(um) : [], um, cost: lvl >= max ? 0 : costArr[lvl - 1], desc: lk ? 'Needs ' + lk.name + ' level ' + lk.lvl : lvl >= max ? 'All done!' : descArr[lvl - 1], locked: !!lk };
    };
    G.pages = G.lodgeMenu ? ['build', 'craft'].concat(OG.family.married() ? ['family'] : [], ['style']) : G.raftIdx === 0 ? ['swim', 'food', 'mastery', 'expert', 'home', 'build', 'craft'].concat(OG.family.married() ? ['family'] : [], ['style', 'go']) : ['swim', 'food', 'mastery', 'expert', 'go'];
    if (G.page >= G.pages.length || G.page < 0) G.page = 0;
    const pg = G.pages[G.page];
    if (pg === 'swim' || pg === 'food' || pg === 'mastery' || pg === 'expert') UPS.filter((u) => u.tab === pg).forEach((u) => rs.push(row(u.id, u.name, G.up[u.id], u.max, u.cost, u.desc, u)));
    else if (pg === 'build') OG.lodge.rows(G).forEach((r) => rs.push(r));
    else if (pg === 'craft') OG.lodge.rows(G, 'craft').forEach((r) => rs.push(r));
    else if (pg === 'family') OG.lodge.rows(G, 'fam').forEach((r) => rs.push(r));
    else if (pg === 'style') OG.moves.rows(G).forEach((r) => rs.push(r));
    else if (pg === 'home') {
      rs.push({ id: 'feed', name: 'Feed the pups', n: homePupsList().length, desc: homePupsList().length ? 'Give a snack. Happy pups dig up shells!' : 'Bring baby otters home first' });
      HOME.forEach((h) => rs.push(row(h.id, h.name, G.home[h.id], h.max, h.cost, h.desc)));
    } else {
      OG.RAFTS.forEach((rx, j) => {
        if (j === G.raftIdx) return;
        const bm = OG.biomeAt(rx + 1), known = G.visited[j];
        rs.push({ id: 'go', j, name: bm.name, biome: OG.BIOMES.indexOf(bm), known, desc: known ? 'Zoom to the raft in ' + bm.name : 'Swim to this raft once to unlock it' });
      });
    }
    return rs;
  }
  function act(i) {
    const r = G.rows[i]; if (!r) return false;
    if (r.id === 'feed') return feedPups();
    if (r.id === 'go') {
      if (!r.known) { G.shopMsg = 'Swim to that raft first!'; G.shopMsgT = 1.6; OG.audio.miss(); return false; }
      G.travel = { t: 0, j: r.j, done: false }; G.state = 'play'; OG.audio.chime(); return true;
    }
    if (r.style) {
      const res = OG.moves.buy(r.id);
      if (!res.ok) { G.shopMsg = res.msg; G.shopMsgT = 1.8; OG.audio.miss(); return false; }
      save(); G.rows = buildRows(); G.shopFlash = 0.6; G.shopRow = i; OG.audio.perfect(); OG.audio.sparkle(); OG.input.rumble(0.2, 0.5, 120);
      G.shopMsg = 'Placed! Go look at your lodge'; G.shopMsgT = 1.8; return true;
    }
    if (r.build) {
      const res = OG.lodge.build(r.id, G);
      if (!res.ok) { if (res.msg) { G.shopMsg = res.msg; G.shopMsgT = 1.8; } OG.audio.miss(); return false; }
      applyUps(); save(); G.rows = buildRows(); G.shopFlash = 0.6; G.shopRow = i; OG.audio.perfect(); OG.audio.sparkle(); OG.input.rumble(0.2, 0.5, 120);
      G.shopMsg = 'Built! Your lodge grows'; G.shopMsgT = 1.8; return true;
    }
    if (r.locked) { G.shopMsg = r.desc; G.shopMsgT = 1.8; OG.audio.miss(); return false; }
    const isHome = HOME.some((h) => h.id === r.id), lvl = r.lvl;
    if (lvl >= r.max) { OG.audio.miss(); return false; }
    if (G.shells < r.cost) { G.shopMsg = 'Find more shells!'; G.shopMsgT = 1.6; OG.audio.miss(); return false; }
    if (r.um && !OG.lodge.has(r.um)) { G.shopMsg = 'Need more building materials!'; G.shopMsgT = 1.8; OG.audio.miss(); return false; }
    if (r.um) OG.lodge.pay(r.um);
    G.shells -= r.cost;
    if (isHome) G.home[r.id] = lvl + 1; else { G.up[r.id] = lvl + 1; applyUps(); }
    save(); G.rows = buildRows(); G.shopFlash = 0.6; G.shopRow = i; OG.audio.perfect(); OG.audio.sparkle(); OG.input.rumble(0.2, 0.5, 120);
    return true;
  }
  const buy = act;
  function feedPups() {
    const hp = homePupsList();
    if (!hp.length) { G.shopMsg = 'No baby otters at home yet'; G.shopMsgT = 1.8; OG.audio.miss(); return false; }
    if (!G.pouch.length) { G.shopMsg = 'Bring a snack to feed them!'; G.shopMsgT = 1.8; OG.audio.miss(); return false; }
    const bi = lowestSnack(), type = G.pouch.splice(bi, 1)[0];
    for (const p of hp) p.joy = Math.min(1, p.joy + (0.55 + 0.08 * TYPES[type].rank) * OG.lodge.mossMul());
    G.shopMsg = 'Yum! The pups are happy'; G.shopMsgT = 1.8; G.shopFlash = 0.6; G.shopRow = 0;
    OG.audio.eat(); OG.audio.pup(); setTimeout(() => OG.audio.pup(), 220);
    for (const p of hp) { const q = homePos(p); if (q) floater('\u2665', q.x, q.y - 12, '#ff8fb0', 7); }
    return true;
  }
  function startNap() {
    G.nap = { t: 0, dur: NAP.dur[G.home.bed - 1], zz: 0, lodge: !G.nearRaft, y0: otter.y };
    OG.audio.ui();
  }
  function updateNap(dt, inp) {
    const n = G.nap, o = otter;
    n.t += dt; n.zz -= dt;
    if (n.zz <= 0) { n.zz = 0.9; floater('Z', o.x + o.face * 9, o.y - 13, '#dff3ff', 6.4); OG.audio.zz(); }
    if (inp.moveStrength > 0.6 && n.t > 0.5) { G.nap = null; return; }
    if (n.t >= n.dur) {
      G.nap = null; G.belly = Math.min(1, G.belly + NAP.belly[G.home.bed - 1]); G.breath = 1; OG.danger.heal(xapi); if (n.lodge) OG.lodge.onNap(xapi);
      OG.audio.chime(); spark(o.x, o.y - 6, 14, '#fff2a0', 24); floater('Refreshed!', o.x, o.y - 20, '#fff4a8', 7); inp.rumble(0.1, 0.3, 100);
    }
  }
  function mouseRow() {
    const m = OG.input.mouse; if (!m) return -1;
    const r = canvas.getBoundingClientRect(), k = VW / r.width;
    const x = (m.x - r.left) * k, y = (m.y - r.top) * k;
    for (let i = 0; i < G.rows.length; i++) { const q = OG.hud.shopRow(i); if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) return i; }
    return -1;
  }
  const padClose = (inp) => inp.pausePressed || inp.helpPressed || (inp.device === 'pad' && inp.boostPressed);

  // ---------- update ----------
  function tickFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i]; f.life -= dt; f.y -= 9 * dt;
      if (f.life <= 0) floaters.splice(i, 1);
    }
  }
  function update(dt) {
    const inp = OG.input;
    inp.update();
    G.device = inp.device;
    if (G.state === 'pause' || G.state === 'help' || G.state === 'legend' || G.state === 'shop') OG.audio.update(otter.x, otter.y, dt, false, 0, false);
    if (inp.fsPressed) toggleFs();
    if (inp.mutePressed) toast(OG.audio.toggleMusic() ? 'Music on' : 'Music off');
    if (inp.padEvent) {
      if (inp.padEvent === 'connected') {
        toast('Controller connected');
        if (G.padPaused && G.state === 'pause') G.state = 'play';
        G.padPaused = false;
      } else { toast('Controller disconnected'); if (G.state === 'play') { G.state = 'pause'; G.padPaused = true; } }
      inp.padEvent = null;
    }
    if (G.toastT > 0) G.toastT -= dt;
    if (G.bannerT > 0) G.bannerT -= dt;
    if (G.shopMsgT > 0) G.shopMsgT -= dt;
    if (G.shopFlash > 0) G.shopFlash -= dt;
    OG.depthLimit = DEPTH[G.up.breath];

    if (G.travel) {   // whoosh to another raft: fade out, move, fade in
      const tv = G.travel; tv.t += dt;
      if (!tv.done && tv.t >= 0.4) {
        tv.done = true; const rx = OG.RAFTS[tv.j];
        G.air = null; G.onLand = false; otter.x = rx; otter.y = SURF - 2; otter.vx = otter.vy = 0; trail.length = 0; G.nap = null;
        for (const p of G.follow) { p.x = otter.x; p.y = otter.y; }
        const c = camTarget(null); cam.x = c.x; cam.y = c.y; G.visited[tv.j] = true; save();
      }
      if (tv.t >= 0.9) G.travel = null;
      OG.audio.update(otter.x, otter.y, dt, false, 0, false);
      return;
    }
    if (inp.helpPressed && G.state !== 'shop') {
      if (G.state === 'help') G.state = G.helpFrom; else { G.helpFrom = G.state; G.state = 'help'; }
      G.toastT = 0; OG.audio.ui(); return;
    }
    if (inp.legendPressed && (G.state === 'play' || G.state === 'pause' || G.state === 'legend') && !G.room) {
      if (G.state === 'legend') G.state = G.helpFrom; else { G.helpFrom = G.state; G.state = 'legend'; }
      G.toastT = 0; OG.audio.ui(); return;
    }
    if (G.state === 'legend') {
      if (inp.pausePressed || inp.actionPressed || inp.clickPressed || inp.helpPressed || (inp.device === 'pad' && inp.boostPressed)) { G.state = G.helpFrom; OG.audio.ui(); }
      return;
    }
    if (G.state === 'help') {
      if (inp.pausePressed || inp.actionPressed || inp.clickPressed || (inp.device === 'pad' && inp.boostPressed)) { G.state = G.helpFrom; OG.audio.ui(); }
      return;
    }
    if (G.state === 'shop') {
      G.rows = buildRows();
      const ny = inp.source !== 'mouse' && Math.abs(inp.y) > 0.6 ? Math.sign(inp.y) : 0;
      if (ny && ny !== G.navPrev) { G.sel = (G.sel + ny + G.rows.length) % G.rows.length; OG.audio.ui(); }
      G.navPrev = ny;
      const nx = inp.source !== 'mouse' && Math.abs(inp.x) > 0.6 ? Math.sign(inp.x) : 0;
      if (nx && nx !== G.navX) { G.page = (G.page + nx + G.pages.length) % G.pages.length; G.sel = 0; G.rows = buildRows(); OG.audio.ui(); }
      G.navX = nx;
      if (G.sel >= G.rows.length) G.sel = 0;
      if (inp.clickPressed) {
        const m = inp.mouse, rc = canvas.getBoundingClientRect(), kx = VW / rc.width, mx = (m.x - rc.left) * kx, my = (m.y - rc.top) * kx;
        const ti = OG.hud.tabAt(G, mx, my);
        if (ti >= 0) { G.page = ti; G.sel = 0; G.rows = buildRows(); OG.audio.ui(); return; }
      }
      const mr = mouseRow();
      if (inp.mouseMoved && mr >= 0 && mr !== G.sel) { G.sel = mr; OG.audio.ui(); }
      if (inp.clickPressed && mr >= 0) { G.sel = mr; buy(mr); }
      else if (inp.actionPressed) buy(G.sel);
      if (padClose(inp)) { G.state = 'play'; OG.audio.ui(); }
      return;
    }

    if (G.state === 'pause') {
      if (inp.pausePressed || inp.actionPressed || inp.clickPressed) { G.state = 'play'; OG.audio.ui(); }
      return;
    }
    if (G.state === 'title') {
      if (inp.anyPressed || inp.actionPressed || inp.clickPressed || inp.boostPressed) {
        OG.audio.unlock(); OG.audio.ui(); G.state = 'play'; G.hintT = 14;
      }
    } else if (inp.pausePressed) { G.state = 'pause'; OG.audio.ui(); return; }

    G.t += dt; if (G.state === 'play' || G.state === 'shop') OG.playMs += dt * 1000;
    OG.lodge.tick(dt, G, xapi); OG.family.tick(dt, G, xapi); OG.eggs.update(dt, otter, G, xapi, G.state === 'play');
    if (G.room || OG.rooms.trans) { OG.rooms.update(dt, inp, G, xapi); tickFx(dt); OG.audio.update(otter.x, otter.y, dt, false, 0, false); return; }
    const o = otter, playing = G.state === 'play';
    if (playing && G.hintT > 0) G.hintT -= dt;
    if (G.fullFlash > 0) G.fullFlash -= dt;
    if (G.throwCD > 0) G.throwCD -= dt;

    G.raftIdx = OG.RAFTS.findIndex((rx, i) => Math.abs(o.x - rx) < 26 + (i === 0 ? (G.home.raft - 1) * 6 : 0));
    G.nearRaft = G.raftIdx >= 0 && o.y <= SURF + 6;
    G.ox = o.x;
    if (playing && G.nearRaft && !G.visited[G.raftIdx]) { G.visited[G.raftIdx] = true; save(); G.banner = { name: 'Raft found!', sub: 'You can travel here from any raft' }; G.bannerT = 3.2; G.bannerAt = G.t; OG.audio.chime(); }
    G.actLabel = crack.active ? 'Tap!' : G.nearRaft ? (G.raftIdx === 0 ? 'Home menu' : 'Shop') : 'Crack shell';
    G.throwLabel = G.nearRaft ? 'Nap' : 'Throw snack';
    OG.homeLevel = G.home.raft;
    G.actDim = !crack.active && !G.nearRaft && G.pouch.length === 0;
    const chz = OG.lodge.chiselTick(dt, inp, xapi, G, o, playing);
    if (chz) inp.actionPressed = false;
    OG.moves.update(dt, o, G, inp, xapi, { playing, free: playing && !crack.active && !G.nap && !chz });
    if (G.air) { G.actLabel = 'Roll'; G.actDim = false; G.throwLabel = 'Spin'; }
    G.xnear = playing && !G.nearRaft && !crack.active && !G.nap && !chz && !G.air ? OG.extras.nearest(o) : null;
    G.inLodge = playing && !G.nearRaft && !crack.active && OG.lodge.inside(o);
    if (G.padPaused && G.state !== 'pause') G.padPaused = false;
    if (G.xnear && G.xnear.kind === 'pal' && G.xnear.ref.friend && o.y <= SURF + 4 && G.pouch.length) G.xnear = null;   // keep A for cracking shells
    G.lnear = playing && !G.nearRaft && !crack.active && !G.nap && !chz && !G.air && !G.xnear ? (OG.lodge.nearest(o, G) || OG.struct.nearest(o) || OG.zones.nearest(o) || OG.land.nearest(o, G) || OG.family.nearest(o, G)) : null;
    if (G.lnear) { G.actLabel = G.lnear.what === 'build' ? 'Build' : G.lnear.what === 'chisel' ? 'Chisel' : G.lnear.what === 'lever' ? 'Pull' : G.lnear.what === 'wife' ? 'Talk' : G.lnear.what.indexOf('enter') === 0 ? 'Enter' : G.lnear.what === 'stock' ? 'Stock' : 'Take'; G.actDim = false; G.throwLabel = 'Nap'; if (inp.actionPressed) { OG.lodge.act(G.lnear, xapi, G); inp.actionPressed = false; } }
    if (G.xnear) { G.actLabel = G.xnear.kind === 'pal' ? 'Say hi' : 'Dig!'; G.actDim = false; if (inp.actionPressed) { OG.extras.act(G.xnear, xapi, G, o); inp.actionPressed = false; } }
    if (!G.nearRaft && !G.inLodge && G.nap) G.nap = null;
    if (playing && G.nearRaft && !crack.active && !G.nap && !chz && inp.actionPressed) { G.lodgeMenu = false; G.state = 'shop'; G.navPrev = 0; G.navX = 0; G.page = 0; G.sel = 0; G.rows = buildRows(); G.toastT = 0; G.bannerT = 0; OG.audio.ui(); return; }
    if (playing && !G.shopHinted && G.shells >= UPS[0].cost[0]) { G.shopHinted = true; toast('Shells! Spend them at the raft'); }

    let ix = playing ? inp.x : 0, iy = playing ? inp.y : 0, boost = playing && inp.boost;
    updateCrack(dt, playing, inp);
    if (crack.active || G.nap || chz) { ix = iy = 0; boost = false; }
    if (G.onLand) iy = 0;

    const underwater = o.y > SURF + 3;
    const gasping = playing && G.breath <= 0;
    if (gasping && iy > 0) iy = 0;

    const sparkle = G.belly >= 0.8, cold = G.belly < 0.2;
    const sp = MAXV * (1 + 0.12 * (G.up.speed - 1)) * (sparkle ? 1.2 : cold ? 0.85 : 1) * OG.lodge.speedMul() * OG.danger.speedMul() * (G.onLand ? 0.55 : 1) * (boost ? BOOST : 1);
    if (playing && !G.air && !G.onLand && boost && o.y < SURF + 9 && o.y > SURF - 2 && o.vy < -66 && !crack.active && !G.nap && !chz) {   // fast enough: leap out like a dolphin
      const lc = OG.moves.launch(o); G.air = { t: 0, peak: o.y, dr: 0 }; o.vy = lc.v; if (lc.big) toast('SUPER LAUNCH!'); droplets(o.x, SURF - 1, 18); OG.audio.splash(); OG.audio.whoosh(); inp.rumble(0.2, 0.2, 90);
      if (!G.leapHinted) { G.leapHinted = true; toast('Boost up through the surface to leap!'); }
    }
    const mag = Math.hypot(ix, iy);
    const k = 1 - Math.exp(-(mag > 0 ? 6 : 2.5) * dt);
    o.vx += (ix * sp - o.vx) * (G.air ? k * 0.3 : k);
    if (G.air) o.vy += 235 * dt; else o.vy += (iy * sp - o.vy) * k;
    OG.moves.vel(o);
    if (mag === 0 && !G.air) o.vy -= 22 * dt;    // gentle buoyancy: drift up when idle
    if (gasping && !G.air) o.vy -= 110 * dt;     // out of breath: bob up to the surface
    const prevY = o.y;
    const cu = playing && !crack.active && !G.nap ? OG.extras.push(o) : [0, 0];
    if (!G.air) cu[0] += OG.weather.push(o);
    o.x = clamp(o.x + (o.vx + cu[0]) * dt, 72, W - 14);
    o.y += (o.vy + cu[1]) * dt;
    if (G.nap && G.nap.lodge) { o.y = G.nap.y0; o.vy = 0; }
    const floor = OG.floorY(o.x) - 8;
    if (o.y > floor) { o.y = floor; if (o.vy > 0) o.vy = 0; }
    const minY = G.air ? -330 : crack.active || G.nap ? SURF - 3 : SURF - 1;
    if (o.y < minY && !G.onLand) { o.y = minY; if (o.vy < 0) o.vy = 0; }
    if (G.air) {
      G.air.t += dt; if (o.y < G.air.peak) G.air.peak = o.y;
      G.air.dr -= dt; if (G.air.dr <= 0) { G.air.dr = 0.05; droplets(o.x, o.y + 2, 1); }
      const lt = OG.shore.topAt(o.x);
      if (lt !== null && o.vy > 0 && o.y >= lt - 5) { OG.moves.land(G, o, xapi, G.air.peak); o.y = lt - 5; G.onLand = true; G.air = null; OG.audio.thud && OG.audio.thud(); }
      else if (o.vy > 0 && o.y > SURF + 1) {
        const a = G.air; G.air = null; OG.moves.land(G, o, xapi, a.peak);
        if (a.t > 0.7) { const h = Math.round(SURF - a.peak); G.leaps = (G.leaps || 0) + 1; G.shells += 1; floater('Leap! ' + h + 'm', o.x, SURF - 14, '#fff4a8', 6.4); spark(o.x, SURF - 6, 10, '#ffffff', 34); }
      }
    } else OG.shore.pin(o, G, dt);
    const lim = OG.depthLimit - 6; // your breath decides how deep you can dive
    if (o.y > lim) {
      o.y = lim; if (o.vy > 0) o.vy = 0;
      if (playing && G.limitT <= 0) { G.limitT = 8; toast('Too deep! Get Deep Breath at the raft'); }
    }
    if (G.limitT > 0) G.limitT -= dt;
    const rb = OG.roofY(o.x);   // cave roof: you can swim under or over the rock, never through it
    if (rb !== null) {
      const top = OG.slabTop(o.x);
      if (o.y < rb + 9 && o.y > top - 6) {
        if (o.y - (top - 6) < rb + 9 - o.y) { o.y = top - 6; if (o.vy > 0) o.vy = 0; } else { o.y = rb + 9; if (o.vy < 0) o.vy = 0; }
      }
    }
    if (!G.air && !G.onLand && !G.inLodge) OG.struct.collide(o);
    if (crack.active || G.nap) { o.vx = o.vy = 0; o.y += (SURF - 2.5 - o.y) * Math.min(1, dt * 6); }
    if ((prevY > SURF) !== (o.y > SURF) && Math.abs(o.vy) > 14) {
      droplets(o.x, SURF - 1, 14); OG.audio.splash(); inp.rumble(0.15, 0.1, 60);
    }
    if (Math.abs(ix) > 0.15) o.face = ix > 0 ? 1 : -1;

    const speed = Math.hypot(o.vx, o.vy);
    o.moving = speed > 6;
    o.anim += dt * (o.moving ? 3 + speed * 0.09 : 1.2);
    const tiltTarget = G.air ? clamp(o.vy / 115, -1, 1) * 1.05 : G.onLand ? 0 : crack.flip > 0.5 ? -0.1 : clamp(o.vy / MAXV, -1, 1) * 0.6;
    o.tilt += (tiltTarget - o.tilt) * Math.min(1, dt * 8);

    OG.extras.update(dt, o, G, xapi, playing);
    OG.lodge.update(dt, o, G, xapi, playing);
    OG.danger.update(dt, o, G, xapi, playing);
    OG.abyss.update(dt, o, G, xapi, playing);
    OG.struct.update(dt, o, G, xapi, playing); OG.family.update(dt, o, G, xapi, playing);
    OG.weather.update(dt, o, G, xapi, playing);
    OG.shore.update(dt, o, G, xapi, playing);
    updateWorldLife(dt, playing);
    G.nose = [];
    const nr = NOSE[G.up.nose - 1];
    if (playing && nr > 0) {
      for (const it of items) {
        if (!it.alive) continue;
        const dx = it.x - o.x; if (Math.abs(dx) > nr) continue;
        const sx = it.x - cam.x; if (sx > -4 && sx < VW + 4) continue;
        G.nose.push({ side: sx < 0 ? -1 : 1, y: clamp(it.y - cam.y, 16, VH - 16), rank: TYPES[it.type].rank, d: Math.abs(dx) });
      }
      G.nose.sort((a, b) => a.d - b.d); G.nose.length = Math.min(G.nose.length, 5);
    }
    if (playing && !crack.active && !G.nap && inp.throwPressed) { if (G.nearRaft || G.inLodge) startNap(); else doThrow(inp); }
    if (G.nap) updateNap(dt, inp);
    updateShots(dt);
    updateAirChests(dt, playing);

    // breath and belly
    if (playing) {
      if (underwater && !G.inLodge) G.breath = Math.max(0, G.breath - (dt / breathSecs()) * OG.danger.breathMul(o.x) * OG.abyss.pressure(o.y) * (boost ? 1.8 : 1));
      else G.breath = Math.min(1, G.breath + dt * 0.5);
      if (!G.airHinted && G.breath < 0.4 && underwater) { G.airHinted = true; toast('Big air bubbles refill your breath!'); }
      if (G.breath > 0 && G.breath < 0.25) {
        G.lowT -= dt;
        if (G.lowT <= 0) { G.lowT = 1.2; OG.audio.warn(); inp.rumble(0.3, 0, 90); }
      }
      G.belly = Math.max(0, G.belly - dt / ((crack.active ? 300 : G.nap ? 1e9 : 160) * (1 + 0.15 * homeCount()) * (1 + 0.2 * (G.up.fur - 1)) * OG.lodge.bellyMul() * OG.zones.bellyMul() * OG.danger.bellyMul() * OG.danger.coldMul(o.x) * OG.weather.bellyMul(o)));
      if (sparkle) {
        G.sparkT -= dt;
        if (G.sparkT <= 0) { G.sparkT = 0.09; spark(o.x + (Math.random() - 0.5) * 24, o.y + (Math.random() - 0.5) * 10, 1, '#fff0a0', 6); }
      }
    }

    if (playing) {
      const bm = OG.biomeAt(o.x);
      if (bm.id !== G.biomeId) {
        const first = G.biomeId === null; G.biomeId = bm.id;
        if (first || G.t - G.bannerAt > 1.5) {
          G.banner = { name: bm.name, sub: bm.need > G.up.breath ? 'Needs Deep Breath level ' + bm.need : '' };
          G.bannerT = 3.4; G.bannerAt = G.t; if (!first) OG.audio.sparkle();
        }
      }
    }

    {
      const inCave = OG.roofY(o.x) !== null && o.y > OG.roofY(o.x) - 2 && !!OG.caveAt(o.x);
      if (playing && inCave && !G.inCave) { const cv = OG.caveAt(o.x); G.banner = { name: cv ? cv.name : 'Cave', sub: cv && cv.haz === 'puffer' ? 'Time the puffers, then swim past!' : 'Watch the eel, then swim past!' }; G.bannerT = 3.4; G.bannerAt = G.t; OG.audio.sparkle(); }
      G.inCave = inCave;
    }

    // bubbles: boost trail, breath, seafloor vents
    trailT -= dt;
    if (boost && speed > 30 && trailT <= 0) {
      trailT = 0.05;
      addBubble(o.x - o.face * 16, o.y + (Math.random() - 0.5) * 6, 0.6 + Math.random() * 0.8, 16 + Math.random() * 10);
    }
    breathT -= dt;
    if (breathT <= 0) {
      breathT = 2 + Math.random() * 3;
      if (o.y > SURF + 8) addBubble(o.x + o.face * 14, o.y - 2, 0.6, 14 + Math.random() * 8);
    }
    OG.vents.forEach((v, i) => {
      ventTimers[i] -= dt;
      if (ventTimers[i] <= 0) {
        ventTimers[i] = 0.25 + Math.random() * 0.5;
        addBubble(v.x + (Math.random() - 0.5) * 4, v.y, 0.6 + Math.random() * 0.9, 14 + Math.random() * 10);
      }
    });
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y -= b.vy * dt; b.x += Math.sin(G.t * 3 + b.ph) * 6 * dt;
      if (b.y < SURF + 1) bubbles.splice(i, 1);
    }

    // food: crabs scuttle and flee, collecting, respawning
    for (const it of items) {
      if (!it.alive) {
        if (G.t >= it.respawn && Math.abs(it.x - (cam.x + VW / 2)) > VW * 0.75) { it.alive = true; it.x = it.home; it.tx = it.home; }
        continue;
      }
      const mv = MOVERS[it.type];
      if (mv) {   // shy creatures: they scuttle away when they notice you. Swim slowly to sneak up; the Crab Net helps.
        const N = G.up.net - 1, sneak = speed < 24 ? 0.5 : 1;
        const detect = (mv.detect - 6 * N) * sneak, flee = mv.flee - 5 * N;
        const dx = it.x - o.x, dy = o.y - it.y;
        let v = 0;
        if (playing && Math.abs(dx) < detect && Math.abs(dy) < detect * 0.8) {
          v = Math.sign(dx || 1) * flee * (0.75 + 0.5 * Math.abs(Math.sin(G.t * 3 + it.ph))); it.wait = 0.5;
          if (!G.crabHinted) { G.crabHinted = true; toast('Shy crabs! Swim slowly to sneak up'); }
        } else if (it.wait > 0) it.wait -= dt;
        else {
          const d = it.tx - it.x;
          if (Math.abs(d) < 2) { it.tx = clamp(it.x + (Math.random() - 0.5) * 120, it.home - 240, it.home + 240); it.wait = 1 + Math.random() * 3; }
          else v = Math.sign(d) * 9;
        }
        it.x = clamp(it.x + v * dt, Math.max(220, it.home - 260), Math.min(W - 30, it.home + 260));
        it.moving = v !== 0; if (v) it.dir = Math.sign(v);
        it.y = OG.floorY(it.x) - TYPES[it.type].lift;
      }
      if (playing && !crack.active) {
        const def = TYPES[it.type], cr = MOVERS[it.type] ? def.r + 2.5 * (G.up.net - 1) : def.r;
        if (Math.abs(o.x - it.x) < cr && Math.abs(o.y - (it.y - 3)) < cr + 2) {
          if (G.pouch.length < G.cap) {
            G.pouch.push(it.type); it.alive = false; it.respawn = G.t + 240 + Math.random() * 160;
            OG.audio.collect(); inp.rumble(0.2, 0.2, 60); spark(it.x, it.y - 3, 10, '#ffffff', 20);
          } else if (G.fullFlash <= 0) { G.fullFlash = 0.8; OG.audio.full(); }
        }
      }
    }

    tickFx(dt);

    OG.audio.update(o.x, o.y, dt, playing, speed, boost);
    const c = camTarget(playing ? inp : null), ck = 1 - Math.exp(-5 * dt);
    cam.x += (c.x - cam.x) * ck; cam.y += (c.y - cam.y) * ck;
  }

  // ---------- drawing ----------
  function drawItems(t) {
    for (const it of items) {
      if (!it.alive) continue;
      const sx = it.x - cam.x; if (sx < -14 || sx > VW + 14) continue;
      const sy = it.y - cam.y;
      if (it.type === 'clam') OG.drawClam(ctx, sx, sy, 1, t + it.ph);
      else if (it.type === 'oyster') OG.drawClam(ctx, sx, sy, 1.05, t + it.ph, 'oyster');
      else if (it.type === 'urchin') OG.drawUrchin(ctx, sx, sy, 1, t + it.ph);
      else if (it.type === 'lobster') OG.fauna.lobster(ctx, sx, sy, 1, t, it.dir, it.moving ? 1 : 0.15);
      else OG.drawCrab(ctx, sx, sy, 1, t, it.dir, it.moving ? 1 : 0.15);
    }
  }
  function drawWorldThings(t) {
    for (const c of OG.chests) { const sx = c.x - cam.x; if (sx < -20 || sx > VW + 20) continue; OG.fauna.chest(ctx, sx, c.y - cam.y, c.open, t); }
    OG.airs.forEach((a, i) => {
      const st = airState[i], sx = a.x - cam.x, sy = a.y - cam.y;
      if (sx < -16 || sx > VW + 16 || sy < -16 || sy > VH + 16) return;
      if (st.alive) OG.fauna.air(ctx, sx, sy, t, a.id * 1.7, 0); else if (st.pop > 0) OG.fauna.air(ctx, sx, sy, t, a.id * 1.7, st.pop);
    });
  }
  function drawShots(t) {
    for (const h of shots) {
      ctx.save(); ctx.translate(h.x - cam.x, h.y - cam.y); ctx.rotate(h.rot);
      OG.drawItem(ctx, h.type, 0, 0, 0.62, t); ctx.restore();
    }
  }
  function drawLife(t) {
    for (const pf of puffers) {
      const sx = pf.x - cam.x; if (sx < -20 || sx > VW + 20 || !pf.y) continue;
      OG.fauna.puffer(ctx, sx, pf.y - cam.y, pf.vy > 0 ? -1 : 1, t, pf.ph);
    }
    for (const e of eels) {
      const sx = e.x - cam.x; if (sx < -30 || sx > VW + 30) continue;
      const by = OG.floorY(e.x) - cam.y;
      ctx.fillStyle = '#39404f'; ctx.beginPath(); ctx.ellipse(sx, by + 1, 11, 6, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = '#080b16'; ctx.beginPath(); ctx.ellipse(sx, by - 1, 5.5, 2.4, 0, 0, TAU); ctx.fill();
      OG.drawEel(ctx, sx, by - 1, e.L, t, e.st);
      ctx.fillStyle = '#4a5363'; ctx.beginPath(); ctx.ellipse(sx, by - 1, 6.4, 2.8, 0, 0, Math.PI); ctx.fill();
    }
    const homeN = [0];
    for (const p of G.pups) {
      if (p.st === 0) {
        const sx = p.x - cam.x, sy = p.y - cam.y; if (sx < -20 || sx > VW + 20) continue;
        OG.drawPup(ctx, sx, sy, p.face, t, p.ph, false, 0.95);
        const b = Math.sin(t * 3 + p.ph);
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(sx, sy - 13 + b, 3.6, 0, TAU); ctx.fill();
        ctx.fillStyle = '#4a6a8a'; ctx.font = 'bold 5.6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', sx, sy - 12.6 + b);
      } else if (p.st === 1) {
        OG.drawPup(ctx, p.x - cam.x, p.y - cam.y, p.face, t, p.ph, true);
      } else {
        const q = homePos(p), i = homeN[0]++;
        const sx = q.x - cam.x, sy = q.y + Math.sin(t * 1.6) * 0.5 - cam.y;
        if (sx > -14 && sx < VW + 14) {
          OG.drawPup(ctx, sx, sy, i % 2 ? 1 : -1, t, p.ph, false);
          if (p.joy < 0.2) {
            const b = Math.sin(t * 3 + p.ph);
            ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(sx, sy - 12 + b, 3.6, 0, TAU); ctx.fill();
            OG.drawClam(ctx, sx, sy - 11.4 + b, 0.38, undefined, true);
          }
        }
      }
    }
    if (G.pile > 0) {   // shells the happy pups dug up
      const hx = OG.RAFTS[0] + 17 + (G.home.raft - 1) * 5 - cam.x, hy = SURF - 2.6 + Math.sin(t * 1.6) * 0.5 - cam.y;
      if (hx > -20 && hx < VW + 20) for (let k = 0; k < Math.min(G.pile, 8); k++) OG.drawClam(ctx, hx - (k % 4) * 3.1 + (k > 3 ? 1.5 : 0), hy - (k > 3 ? 2.6 : 0), 0.42, undefined, true);
    }
    for (const s of sharks) {
      const sx = s.x - cam.x, sy = s.y - cam.y;
      if (sx > -40 && sx < VW + 40 && sy > -30 && sy < VH + 30) {
        if (s.kind === 'angler') OG.fauna.angler(ctx, sx, sy, s.face, t, s.state === 'chase'); else OG.drawShark(ctx, sx, sy, s.face, t, s.state === 'chase');
        if (s.state === 'chase') {
          ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.arc(sx, sy - 22, 3.4, 0, TAU); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 5.4px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', sx, sy - 21.8);
        }
      }
    }
  }
  function drawBubbles() {
    for (const b of bubbles) {
      const x = b.x - cam.x, y = b.y - cam.y;
      if (x < -4 || x > VW + 4 || y < -4 || y > VH + 4) continue;
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, TAU); ctx.fillStyle = 'rgba(200,240,255,0.16)'; ctx.fill();
      ctx.strokeStyle = 'rgba(235,252,255,0.8)'; ctx.lineWidth = 0.3; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(x - b.r * 0.3, y - b.r * 0.3, b.r * 0.22, 0, TAU); ctx.fill();
    }
  }
  function drawParticles() {
    for (const p of parts) {
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawOtter(t) {
    const o = otter;
    const bob = o.y < SURF + 6 && !o.moving ? Math.sin(t * 2.2) * 0.8 : 0;
    const sx = o.x - cam.x, sy = o.y - cam.y + bob;
    if (G.belly >= 0.8) { // sparkle fur glow
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 30);
      g.addColorStop(0, 'rgba(255,225,120,' + (0.22 + 0.06 * Math.sin(t * 4)) + ')'); g.addColorStop(1, 'rgba(255,225,120,0)');
      ctx.fillStyle = g; ctx.fillRect(sx - 32, sy - 32, 64, 64); ctx.restore();
    }
    ctx.globalAlpha = G.immune > 0 ? (Math.floor(t * 10) % 2 ? 0.3 : 0.8) : G.hidden ? 0.62 : 1;
    OG.drawOtter(ctx, { x: sx, y: sy, face: o.face, tilt: o.tilt + OG.moves.rot, phase: o.anim, flip: crack.flip + OG.moves.roll, moving: o.moving, shiver: G.belly < 0.2, t });
    ctx.globalAlpha = 1;
    return { sx, sy };
  }
  function drawCrackWorld(t, sx, sy) {
    const c = crack;
    if (!(c.active && c.flip > 0.85 && c.type)) return;
    const f = otter.face;
    OG.drawStone(ctx, sx + f * 2, sy - 6.6, 0.9);
    const ix = sx + f * 5.5, iy = sy - 9.2;
    if (c.showMeat) {
      const k = Math.max(0, c.doneT);
      ctx.fillStyle = '#ffc9bd'; ctx.beginPath(); ctx.ellipse(ix, iy - 2, 3.2 * k, 2.2 * k, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(ix - 0.8, iy - 2.8, 1.1 * k, 0.6 * k, 0, 0, TAU); ctx.fill();
    } else {
      OG.drawItem(ctx, c.type, ix, iy, 1.15 * (1 + c.bump * 0.22), t);
      ctx.strokeStyle = 'rgba(40,20,10,0.85)'; ctx.lineWidth = 0.45; ctx.lineCap = 'round';
      for (let i = 0; i < c.hits; i++) {
        const y0 = iy - 4.6 + i * 1.7;
        ctx.beginPath(); ctx.moveTo(ix - 3.4, y0); ctx.lineTo(ix - 1, y0 + 1.5); ctx.lineTo(ix + 0.8, y0 - 0.5); ctx.lineTo(ix + 3.4, y0 + 1.2); ctx.stroke();
      }
    }
    ctx.fillStyle = '#74492b'; ctx.strokeStyle = '#3a2114'; ctx.lineWidth = 0.4;
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(ix + d * 4.6, iy - 0.6, 2, 1.4, d * 0.5, 0, TAU); ctx.fill(); ctx.stroke(); }
    if (!c.showMeat) {
      OG.hud.ring(ctx, ix, iy - 3.5, c, RT, R0, crackP());
      OG.hud.pips(ctx, ix, iy - 3.5 - R0 - 3, c.need, c.hits);
    }
  }
  function render(t) {
    ctx.setTransform(S, 0, 0, S, 0, 0);
    let pos = { sx: 0, sy: 0 };
    if (G.room) { OG.rooms.draw(ctx, cam, t, G); drawParticles(); } else {
    OG.art.back(ctx, cam, t);
    OG.weather.back(ctx, cam, t);
    OG.art.main(ctx, cam, t);
    OG.art.caveBack(ctx, cam, t);
    OG.art.raft(ctx, cam, t);
    OG.shore.draw(ctx, cam, t, G);
    OG.extras.drawBack(ctx, cam, t);
    drawItems(t);
    drawWorldThings(t);
    OG.lodge.draw(ctx, cam, t, G);
    OG.moves.drawWorld(ctx, cam, t, G);
    OG.struct.draw(ctx, cam, t, G);
    OG.zones.draw(ctx, cam, t, G);
    OG.land.draw(ctx, cam, t, G);
    OG.family.draw(ctx, cam, t, G);
    OG.eggs.draw(ctx, cam, t, G);
    OG.danger.draw(ctx, cam, t, G);
    OG.abyss.draw(ctx, cam, t, G);
    OG.extras.draw(ctx, cam, t, G);
    drawLife(t);
    drawShots(t);
    drawBubbles();
    pos = drawOtter(t);
    drawCrackWorld(t, pos.sx, pos.sy);
    OG.moves.draw(ctx, cam, t, G, otter);
    drawParticles();
    OG.art.surface(ctx, cam, t);
    OG.art.caveFront(ctx, cam, t);
    OG.art.front(ctx, cam, t);
    OG.abyss.front(ctx, cam, t, G, otter);
    OG.struct.front(ctx, cam, t, G, otter);
    OG.weather.front(ctx, cam, t);
    }
    if (G.state !== 'title' && !OG.zones.active(G) && !OG.land.active(G)) { OG.hud.draw(ctx, G, t); OG.family.hud(ctx, G, t); }
    if (G.state === 'play' && !crack.active && !G.room && !G.air) {
      if (G.nearRaft) OG.hud.prompt(ctx, pos.sx, pos.sy, G, t, 'shop');
      else if (G.xnear) OG.extras.prompt(ctx, cam, t, G, G.xnear);
      else if (G.lnear) OG.lodge.prompt(ctx, cam, t, G, G.lnear);
      else if (otter.y <= SURF + 4 && G.pouch.length) OG.hud.prompt(ctx, pos.sx, pos.sy, G, t, G.pouch[0]);
    }
    OG.hud.floaters(ctx, floaters.map((f) => ({ text: f.text, x: f.x - cam.x, y: f.y - cam.y, life: f.life, color: f.color, size: f.size })));
    if (G.state === 'title') OG.hud.title(ctx, G, t);
    if (G.state === 'pause') OG.hud.pause(ctx, G, t);
    if (G.state === 'shop') OG.hud.shop(ctx, G, t);
    if (G.state === 'help') OG.hud.help(ctx, G, t);
    if (G.state === 'legend') OG.hud.legend(ctx, G, t);
    OG.rooms.overlay(ctx);
    if (G.travel) { const a = Math.sin(Math.PI * clamp(G.travel.t / 0.9, 0, 1)); ctx.fillStyle = 'rgba(225,248,255,' + clamp(a * 1.4, 0, 1) + ')'; ctx.fillRect(0, 0, VW, VH); }
  }

  let last = performance.now(), time = 0;
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05); // rAF time can precede the first performance.now()
    last = now;
    time += dt;
    update(dt);
    render(time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  OG._debug = { puffers, shots, airState, doThrow, G, otter, cam, crack, items, parts, update, render, TYPES, RT, R0, shark, sharks, eels, eelPhase, trail, UPS, DEPTH, crackP, buy, applyUps };
})();
