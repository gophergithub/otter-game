// Moves and style (v0.13): sonar ping, spin dash, bubble shield, pump launch, air tricks, Style decor.
// Exposes OG.moves. Everything here is driven from main.js through a few hooks.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const { SURF, VW, VH } = OG.C;
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const M = (OG.moves = {});

  M.style = 0; M.decor = {}; M.best = 0; M.nTricks = 0;
  M.cd = { sonar: 0, dash: 0, shield: 0 };
  M.dashT = 0; M.dvx = 0; M.dvy = 0;
  M.shieldT = 0;
  M.pump = 0; M.pumpIdle = 0;
  M.son = null; M.marks = [];
  M.tr = null; M.q = null; M.rot = 0; M.roll = 0;
  M.bank = 0; M.done = []; M.airMsg = null; M.combo = 0;

  // ---------- decor you buy with Style ----------
  const DECOR = [
    { id: 'banner', name: 'Otter Banner', cost: 40, desc: 'A bold banner for the lodge. Tricks earn 20% more Style' },
    { id: 'streamers', name: 'Streamers', cost: 70, desc: 'Swishy ribbons. Your dash recharges much faster' },
    { id: 'chandelier', name: 'Pearl Chandelier', cost: 110, desc: 'Glows softly. Sonar recharges faster and marks last longer' },
    { id: 'trophy', name: 'Trophy Case', cost: 150, desc: 'Show off your moves. Clean landings with 3+ tricks drop shells' },
    { id: 'jets', name: 'Bubble Launchpad', cost: 200, desc: 'A bubble geyser near the raft that fires you at the surface' },
    { id: 'party', name: 'Party Lights', cost: 260, desc: 'Disco! Pups are happier and find materials twice as often' },
  ];
  M.DECOR = DECOR;
  M.has = (id) => !!M.decor[id];
  M.rows = function (G) {
    return DECOR.map((d) => ({ id: d.id, name: d.name, lvl: M.decor[d.id] ? 1 : 0, max: 1, cost: M.decor[d.id] ? 0 : d.cost, style: true, desc: M.decor[d.id] ? 'Placed in your lodge!' : d.desc }));
  };
  M.buy = function (id) {
    const d = DECOR.find((q) => q.id === id); if (!d) return { ok: false, msg: '' };
    if (M.decor[id]) return { ok: false, msg: 'Already placed!' };
    if (M.style < d.cost) return { ok: false, msg: 'Land more tricks for Style!' };
    M.style -= d.cost; M.decor[id] = 1; return { ok: true };
  };
  M.dump = () => ({ s: M.style, d: Object.keys(M.decor), b: M.best, n: M.nTricks, mg: Math.round(M.megaAt) });
  M.load = (d) => { if (!d) return; M.style = clamp(Math.round(+d.s || 0), 0, 99999); M.decor = {}; (d.d || []).forEach((k) => { if (DECOR.some((q) => q.id === k)) M.decor[k] = 1; }); M.best = +d.b || 0; M.nTricks = +d.n || 0; M.megaAt = typeof d.mg === 'number' ? Math.min(d.mg, OG.playMs || 0) : -1e12; };
  M.styleMul = () => 1 + (M.has('banner') ? 0.2 : 0) + (OG.zones && OG.zones.perk('reef') ? 0.25 : 0) + 0.15 * lv('showboat');
  const lv = (k) => (M.upg && M.upg[k] ? M.upg[k] - 1 : 0);
  // v0.21: hold the sonar button to charge it. A full charge is the Mega Ping: it scares predators far away, but only once in a long while.
  M.sch = 0; M.megaAt = -1e12;
  const FULL = 1.5, MIN = 0.22;
  const megaCD = () => 300000 * (1 - 0.12 * lv('reso')), megaR = () => 850 + 120 * lv('reso');
  M.megaReady = () => (OG.playMs || 0) - M.megaAt >= megaCD();
  M.megaFrac = () => clamp(((OG.playMs || 0) - M.megaAt) / megaCD(), 0, 1);
  const dashCD = () => (M.has('streamers') ? 1.3 : 2.4) * (1 - 0.13 * lv('sprint')) * (OG.zones && OG.zones.tool('fins') ? 0.75 : 1), sonarCD = () => (M.has('chandelier') ? 2.6 : 5) * (1 - 0.1 * lv('echo')), markT = () => (M.has('chandelier') ? 10 : 6) + 1.5 * lv('echo');
  const sonarR = () => 190 + 35 * lv('echo') + (OG.zones && OG.zones.perk('ruins') ? 45 : 0);

  // ---------- air tricks ----------
  const TRICKS = {
    back:  { name: 'Backflip', pts: 12, dur: 0.6 },
    front: { name: 'Frontflip', pts: 12, dur: 0.6 },
    roll:  { name: 'Barrel Roll', pts: 10, dur: 0.55 },
    spin:  { name: 'Double Spin', pts: 20, dur: 0.75 },
    sup:   { name: 'Superman', pts: 8, dur: 0.7 },
  };
  const ease = (p) => p * p * (3 - 2 * p);

  // rings floating high above the water: pass through them in the air for Style
  const rings = [];
  OG.BIOMES.forEach((b, i) => { [[0.2, -70], [0.5, -120], [0.78, -180]].forEach(([f, y]) => rings.push({ x: Math.round(b.x0 + (b.x1 - b.x0) * f), y, hit: false, bi: i })); });
  M.rings = rings;

  // ---------- pad (the launchpad decor) ----------
  const PADX = 205;

  function startTrick(key, o, api) {
    M.tr = { k: key, t: 0, dur: TRICKS[key].dur };
    api.sfx('flip');
  }
  function finishTrick(o, api) {
    const def = TRICKS[M.tr.k], last = M.done.length ? M.done[M.done.length - 1] : null;
    const pts = Math.round(def.pts * (last === M.tr.k ? 0.5 : 1));
    M.done.push(M.tr.k); M.bank += pts;
    const distinct = new Set(M.done).size;
    M.combo = M.done.length;
    api.floater(def.name + '! +' + pts, o.x, o.y - 14, last === M.tr.k ? '#ffd9a0' : '#fff4a8', 6);
    api.spark(o.x, o.y, 8, '#fff4a8', 30);
    M.tr = null; M.rot = M.roll = 0;
    if (M.q) { const k = M.q; M.q = null; startTrick(k, o, api); }
    return distinct;
  }

  M.update = function (dt, o, G, inp, api, ctl) {
    // ctl: { playing, free } free = nothing else is using the otter (cracking, napping, chiselling)
    M.upg = G.up;
    for (const k in M.cd) if (M.cd[k] > 0) M.cd[k] -= dt;
    if (M.shieldT > 0) M.shieldT -= dt;
    if (M.son) { M.son.t += dt; if (M.son.t > (M.son.dur || 0.9)) M.son = null; }
    for (const m of M.marks) m.life -= dt;
    if (M.marks.length && M.marks[0].life <= 0) M.marks = M.marks.filter((m) => m.life > 0);
    if (M.dashT > 0) M.dashT -= dt;
    const dashP = inp.dashPressed, shieldP = inp.shieldPressed, sonarP = inp.sonarPressed;
    const inAir = !!G.air;

    // ---- tricks while airborne ----
    if (inAir && ctl.playing) {
      const map = [[dashP, 'back'], [shieldP, 'front'], [inp.actionPressed, 'roll'], [inp.throwPressed, 'spin'], [sonarP, 'sup']];
      for (const [pr, k] of map) if (pr) { if (!M.tr) startTrick(k, o, api); else M.q = k; }
      inp.actionPressed = inp.throwPressed = false;
      if (M.tr) {
        M.tr.t += dt; const p = clamp(M.tr.t / M.tr.dur, 0, 1), e = ease(p), k = M.tr.k;
        M.rot = k === 'back' ? -TAU * e : k === 'front' ? TAU * e : k === 'spin' ? TAU * 2 * e : k === 'sup' ? -0.55 * Math.sin(Math.PI * p) : 0;
        M.roll = k === 'roll' ? 2 * e : 0;
        if (k === 'sup' && Math.random() < 0.6) api.spark(o.x - o.face * 8, o.y, 1, '#ffe8a0', 16);
        if (p >= 1) finishTrick(o, api);
      }
      // rings
      for (const r of rings) {
        if (r.hit || Math.abs(o.x - r.x) > 13 || Math.abs(o.y - r.y) > 13) continue;
        r.hit = true; M.bank += 8; api.floater('Ring! +8', r.x, r.y - 10, '#ffe070', 6); api.spark(r.x, r.y, 14, '#ffe070', 36); api.sfx('sparkle');
      }
    } else if (!inAir) { M.rot *= 0.8; M.roll *= 0.8; if (Math.abs(M.rot) < 0.01) M.rot = 0; if (Math.abs(M.roll) < 0.01) M.roll = 0; }

    // ---- launchpad ----
    if (M.has('jets') && ctl.playing && !inAir && o.y > SURF + 2 && Math.abs(o.x - PADX) < 11 && o.y > SURF + 3) {
      o.vy = Math.min(o.vy - 620 * dt, -70); if (o.vy < -210) o.vy = -210;
      if (inp.boost) M.pump = Math.max(M.pump, 3);
      if (Math.random() < 0.3) api.bubble(o.x + (Math.random() - 0.5) * 6, o.y + 4);
    }

    if (!ctl.playing || !ctl.free || inAir || G.room) { M.pumpIdle = 1; if (!inAir) M.pump = Math.max(0, M.pump - dt * 3); return; }

    // ---- pump launch: hold boost, swim up near the surface, tap A fast ----
    const nearSurf = o.y > SURF - 2 && o.y < SURF + 230, rising = inp.y < -0.3;
    if (nearSurf && inp.boost && inp.actionPressed) {
      M.pump = Math.min(10, M.pump + 1); M.pumpIdle = 0; inp.actionPressed = false;
      if (rising && o.y > SURF + 6) o.vy = Math.max(-330, Math.min(o.vy, -100) - 30);
      api.sfx('pump'); api.bubble(o.x - o.face * 6, o.y + 3); api.bubble(o.x, o.y + 4);
    }
    M.pumpIdle += dt; M.pump = Math.max(0, M.pump - dt * (M.pumpIdle > 1.4 ? 1.6 : M.pumpIdle > 0.6 ? 0.4 : 0));
    if (!G.pumpToast && nearSurf && inp.boost && o.y > SURF + 6) { G.pumpToast = true; api.toast('Hold boost and mash A to charge a super launch, then swim up!'); }

    // ---- dash / shield / sonar on the new buttons ----
    if (dashP && M.cd.dash <= 0 && inp.moveStrength + 0.0 >= 0 && o.y > SURF + 2) {
      const mx = inp.x, my = inp.y, m = Math.hypot(mx, my), dx = m > 0.2 ? mx / m : o.face, dy = m > 0.2 ? my / m : 0;
      M.dashT = 0.3 + 0.03 * lv('sprint') + 0.03 * lv('torpedo'); M.dvx = dx * 230 * (1 + 0.1 * lv('sprint') + 0.07 * lv('torpedo')); M.dvy = dy * 230 * (1 + 0.1 * lv('sprint') + 0.07 * lv('torpedo')); M.cd.dash = dashCD();
      if (OG.danger) OG.danger.imm = Math.max(OG.danger.imm || 0, 0.4 + 0.2 * lv('torpedo'));
      api.sfx('dash'); api.spark(o.x, o.y, 10, '#cfefff', 28); for (let k = 0; k < 4; k++) api.bubble(o.x - dx * 6 * k, o.y - dy * 6 * k);
      api.rumble(0.2, 0.3, 80);
    }
    if (shieldP && M.cd.shield <= 0 && M.shieldT <= 0) {
      M.shieldT = 5 + 1.3 * lv('aegis'); M.cd.shield = 9 - 1.1 * lv('aegis'); api.sfx('shield'); api.toast('Bubble shield up!');
      if (o.y > SURF + 6) G.breath = Math.max(0.05, G.breath - 0.08);
    }
    // sonar: tap = quick ping, hold = charge (longer reach), full charge = Mega Ping if it has recharged
    if (!ctl.playing || inAir) M.sch = 0;
    else {
      if (sonarP && M.cd.sonar <= 0 && M.sch <= 0) M.sch = 0.001;
      if (M.sch > 0) {
        if (inp.sonarHeld) {
          const was = M.sch; M.sch += dt;
          if (was < FULL && M.sch >= FULL) { api.sfx(M.megaReady() ? 'perfect' : 'sparkle'); api.rumble(0.2, 0.4, 120); if (M.megaReady()) api.toast('MEGA PING ready! Let go!'); }
        } else {
          const c = M.sch; M.sch = 0;
          if (c >= FULL && M.megaReady()) mega(o, G, api);
          else ping(o, G, api, c < MIN ? 0 : clamp((c - MIN) / (FULL - MIN), 0, 1));
        }
      }
    }
  };

  // a hit is soaked up by the bubble shield
  M.absorb = function (api) {
    if (M.shieldT <= 0) return false;
    M.shieldT = 0; M.cd.shield = Math.max(M.cd.shield, 5);
    if (api) { api.sfx('shield'); api.toast('The bubble shield popped!'); }
    return true;
  };
  // applied after normal swim smoothing
  M.vel = function (o) { if (M.dashT > 0) { o.vx = M.dvx; o.vy = M.dvy; } };

  // leaving the water at the surface: launch speed depends on how fast you pumped
  M.launch = function (o) {
    const pm = 1 + 0.07 * lv('pumpm'), v = Math.max(-340 * pm, Math.min(-(168 + 17 * M.pump) * pm, o.vy * 1.4));
    const big = M.pump >= 4; M.pump = 0; M.bank = 0; M.done = []; M.tr = null; M.q = null; M.combo = 0; M.rot = M.roll = 0;
    rings.forEach((r) => { r.hit = false; });
    return { v, big };
  };
  // back in the water (or on land): bank the points
  M.land = function (G, o, api, peak) {
    const h = Math.max(0, Math.round(SURF - peak)), sloppy = !!M.tr;
    let pts = M.bank;
    if (sloppy) pts = Math.round(pts * 0.5);
    const distinct = new Set(M.done).size;
    if (distinct > 1) pts = Math.round(pts * (1 + 0.35 * (distinct - 1)));
    if (pts > 0) pts += Math.floor(h / 12);
    pts = Math.round(pts * M.styleMul());
    const n = M.done.length;
    M.nTricks += n; if (h > M.best) M.best = h;
    if (pts > 0) {
      M.style = Math.min(99999, M.style + pts);
      api.floater((sloppy ? 'Sloppy' : n >= 3 ? 'SICK!' : 'Nice') + ' landing! +' + pts + ' Style', o.x, SURF - 24, sloppy ? '#ffd9a0' : '#ffe070', 7);
      api.spark(o.x, SURF - 4, 16, '#ffe070', 40);
      if (!sloppy && n >= 3 && M.has('trophy')) { const sh = n * 3; api.shells(sh); api.floater('+' + sh + ' shells', o.x, SURF - 14, '#fff4a8', 6); }
      api.save();
    }
    M.airMsg = { t: 3, text: pts > 0 ? (n ? n + ' tricks' : 'Ring run') + '  +' + pts : '' };
    M.bank = 0; M.done = []; M.tr = null; M.q = null; M.combo = 0; M.rot = M.roll = 0;
  };

  // ---------- sonar ----------
  function ping(o, G, api, f, big) {
    f = f || 0; const R = big ? megaR() * 0.8 : sonarR() * (1 + 0.9 * f);
    M.cd.sonar = sonarCD() + f * 3; M.son = { x: o.x, y: o.y, t: 0, R, dur: big ? 1.8 : 0.9 + 0.5 * f, mega: !!big };
    const out = [], add = (x, y, c, big) => { const d = Math.hypot(x - o.x, y - o.y); if (d < R) out.push({ x, y, c, big, d }); };
    for (const it of OG.items || []) if (it.alive) add(it.x, it.y, '#fff1a0');
    for (const c of OG.chests) if (!c.open) { const dd = Math.hypot(c.x - o.x, c.y - o.y); if (dd < R) add(c.x, c.y - 4, '#ffe070', true); else if (OG.zones && OG.zones.tool('spyglass') && dd < R * 2.2) out.push({ x: c.x, y: c.y - 4, c: '#ffe070', big: true, d: dd }); }
    for (const n of OG.lodge.nodes) if (!n.taken) add(n.x, n.y, n.vein ? '#ff9ad0' : '#a0ffd0', !!n.vein);
    for (const d of OG.extras.digs) if (!d.done) add(d.x, OG.floorY(d.x) - 6, '#ffc890', true);
    if (OG.eggs) for (const n of OG.eggs.nests) if (OG.eggs.present(n)) { const d = Math.hypot(n.x - o.x, n.y - o.y); if (d < 130) out.push({ x: n.x, y: n.y, c: '#ffb0f0', big: true, egg: true, d }); }
    M.marks = out.sort((a, b) => a.d - b.d).slice(0, big ? 70 : 40).map((m) => Object.assign(m, { life: markT() * (1 + 0.6 * f) * (big ? 1.6 : 1) }));
    api.sfx('ping'); if (f > 0.6 && !big) api.sfx('sparkle');
    if (!out.length) api.toast('Sonar: nothing nearby'); else if (out.some((m) => m.egg)) api.toast('Sonar: something egg-shaped!');
  }

  function mega(o, G, api) {
    M.megaAt = OG.playMs || 0; ping(o, G, api, 1, true); M.cd.sonar = 6;
    const n = api.megaScare ? api.megaScare(o.x, o.y, megaR()) : 0;
    api.sfx('thunder'); api.sfx('whoosh'); api.rumble(0.7, 1, 420); api.spark(o.x, o.y, 30, '#bff4ff', 60);
    api.toast(n ? 'MEGA PING! ' + n + (n > 1 ? ' predators' : ' predator') + ' fled far away' : 'MEGA PING! The sea is calm - no predators near'); if (!n) M.megaAt -= megaCD() * 0.5;
    if (OG.danger) OG.danger.imm = Math.max(OG.danger.imm || 0, 1.2);
  }

  // ---------- drawing ----------
  M.draw = function (ctx, cam, t, G, o) {
    // launchpad bubbles are drawn from drawWorld; here: sonar wave, marks, rings, shield, pump meter
    if (M.son) {
      const dur = M.son.dur || 0.9, r = (M.son.t / dur) * (M.son.mega ? megaR() : M.son.R || sonarR()), a = Math.max(0, 1 - M.son.t / dur);
      ctx.strokeStyle = M.son.mega ? 'rgba(255,230,140,' + (0.9 * a) + ')' : 'rgba(150,240,255,' + (0.7 * a) + ')'; ctx.lineWidth = M.son.mega ? 2.6 : 1.2; ctx.beginPath(); ctx.arc(M.son.x - cam.x, M.son.y - cam.y, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = M.son.mega ? 'rgba(255,255,255,' + (0.5 * a) + ')' : 'rgba(150,240,255,' + (0.3 * a) + ')'; ctx.beginPath(); ctx.arc(M.son.x - cam.x, M.son.y - cam.y, r * 0.8, 0, TAU); ctx.stroke();
      if (M.son.mega) { ctx.fillStyle = 'rgba(255,240,180,' + (0.16 * a) + ')'; ctx.fillRect(0, 0, VW, VH); }
    }
    if (M.sch > MIN && o) {   // charge ring around the otter
      const f = clamp((M.sch - MIN) / (FULL - MIN), 0, 1), full = f >= 1, rd = M.megaReady(), px = o.x - cam.x, py = o.y - cam.y;
      ctx.strokeStyle = 'rgba(0,20,40,0.45)'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(px, py, 13, 0, TAU); ctx.stroke();
      ctx.strokeStyle = full ? (rd ? 'rgba(255,' + (200 + 40 * Math.sin(t * 20)) + ',90,1)' : '#7fe0ff') : '#7fe0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 13, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
      if (full && rd) { ctx.strokeStyle = 'rgba(255,230,140,' + (0.4 + 0.3 * Math.sin(t * 14)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, 16 + Math.sin(t * 14), 0, TAU); ctx.stroke(); }
    }
    for (const m of M.marks) {
      if (m.life <= 0) continue;
      if (M.son && Math.hypot(m.x - M.son.x, m.y - M.son.y) > (M.son.t / (M.son.dur || 0.9)) * (M.son.mega ? megaR() : M.son.R || sonarR())) continue;
      const sx = m.x - cam.x, sy = m.y - cam.y, a = Math.min(1, m.life / 1.2), pr = (t * 2.2 + m.x) % 1;
      ctx.strokeStyle = m.c; ctx.globalAlpha = a * (1 - pr); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(sx, sy, 2 + pr * (m.big ? 9 : 6), 0, TAU); ctx.stroke();
      ctx.globalAlpha = a; ctx.fillStyle = m.c; ctx.beginPath(); ctx.arc(sx, sy, m.big ? 2 : 1.3, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // rings
    for (const r of rings) {
      const sx = r.x - cam.x; if (sx < -20 || sx > VW + 20) continue;
      const sy = r.y - cam.y, k = 0.5 + 0.5 * Math.sin(t * 3 + r.x);
      ctx.save(); ctx.globalAlpha = r.hit ? 0.25 : 1;
      ctx.strokeStyle = 'rgba(255,225,112,' + (0.55 + 0.35 * k) + ')'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(sx, sy, 5, 11, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#fff6c0'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(sx, sy, 5, 11, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    // bubble shield
    if (M.shieldT > 0) {
      const sx = o.x - cam.x, sy = o.y - cam.y, a = Math.min(1, M.shieldT / 0.8);
      ctx.fillStyle = 'rgba(190,240,255,' + (0.16 * a) + ')'; ctx.strokeStyle = 'rgba(230,252,255,' + (0.7 * a) + ')'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(sx, sy, 19, 13, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.6 * a) + ')'; ctx.beginPath(); ctx.arc(sx - 8, sy - 6, 2, 0, TAU); ctx.fill();
    }
    // pump meter
    if (M.pump > 0.3 && !G.air) {
      const sx = o.x - cam.x, sy = o.y - cam.y - 16, w = 24, f = M.pump / 10;
      ctx.fillStyle = 'rgba(0,20,40,0.55)'; ctx.beginPath(); ctx.roundRect(sx - w / 2, sy, w, 3.4, 1.6); ctx.fill();
      ctx.fillStyle = f < 0.4 ? '#7fe0ff' : f < 0.75 ? '#ffe070' : '#ff9a6a'; ctx.beginPath(); ctx.roundRect(sx - w / 2 + 0.4, sy + 0.4, Math.max(1.6, (w - 0.8) * f), 2.6, 1.3); ctx.fill();
    }
    // streamers trail the dash
    if (M.dashT > 0) { ctx.strokeStyle = 'rgba(210,245,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(o.x - cam.x, o.y - cam.y); ctx.lineTo(o.x - cam.x - M.dvx * 0.08, o.y - cam.y - M.dvy * 0.08); ctx.stroke(); }
  };

  // world decor: bubble launchpad and the lodge banner
  M.drawWorld = function (ctx, cam, t, G) {
    const L = OG.lodge;
    if (M.has('jets')) {
      const sx = PADX - cam.x; if (sx > -30 && sx < VW + 30) {
        const fy = OG.floorY(PADX) - cam.y;
        ctx.fillStyle = '#8c8a7c'; ctx.strokeStyle = '#4a483e'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(sx - 9, fy - 3, 18, 4, 1.5); ctx.fill(); ctx.stroke();
        for (let k = 0; k < 9; k++) { const u = ((t * 0.9 + k / 9) % 1), by = fy - 3 - u * (fy - (SURF - cam.y)), bx = sx + Math.sin(t * 3 + k * 2) * 3; ctx.strokeStyle = 'rgba(220,250,255,' + (0.7 * (1 - u * 0.6)) + ')'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(bx, by, 1.4 + (k % 3) * 0.7, 0, TAU); ctx.stroke(); }
      }
    }
    if (M.has('banner') || M.has('party')) {
      const sx = L.LX - cam.x; if (sx > -40 && sx < VW + 40) {
        const by = L.BASE - cam.y - 40;
        if (M.has('banner')) { ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(sx - 18, by); ctx.lineTo(sx - 18, by - 14); ctx.stroke(); const w = Math.sin(t * 2.4) * 2; ctx.fillStyle = '#e2503d'; ctx.beginPath(); ctx.moveTo(sx - 18, by - 14); ctx.quadraticCurveTo(sx - 10, by - 16 + w, sx - 3, by - 13); ctx.lineTo(sx - 5 + w * 0.3, by - 7); ctx.lineTo(sx - 18, by - 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.arc(sx - 11, by - 11, 1.8, 0, TAU); ctx.fill(); }
        if (M.has('party')) for (let k = 0; k < 6; k++) { ctx.fillStyle = 'hsl(' + ((k * 60 + t * 40) % 360) + ',85%,65%)'; ctx.beginPath(); ctx.arc(sx - 22 + k * 8.5, by + 6 + Math.abs(Math.sin(k * 1.7)) * 3, 1.4, 0, TAU); ctx.fill(); }
      }
    }
  };

  // lodge interior decor (called by rooms.js from the back wall, in room coordinates)
  M.drawRoom = function (ctx, cam, t, G, w) {
    const ox = -cam.x;
    if (M.has('streamers')) for (let k = 0; k < 6; k++) { const x0 = 40 + k * (w - 80) / 5; ctx.strokeStyle = 'hsl(' + (k * 55) + ',75%,62%)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ox + x0, 0); ctx.quadraticCurveTo(ox + x0 + Math.sin(t * 1.6 + k) * 5, 22, ox + x0 + Math.sin(t * 1.3 + k * 2) * 7, 42 + (k % 2) * 8); ctx.stroke(); }
    if (M.has('banner')) { const x = ox + w * 0.5 - 16; ctx.fillStyle = '#e2503d'; ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x + 32, 10); ctx.lineTo(x + 32, 62); ctx.lineTo(x + 16, 52); ctx.lineTo(x, 62); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#7a1f14'; ctx.lineWidth = 0.6; ctx.stroke(); ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.arc(x + 16, 30, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a5a36'; ctx.beginPath(); ctx.arc(x + 16, 30, 3.6, 0, TAU); ctx.fill(); }
    if (M.has('chandelier')) { const x = ox + w * 0.33, y = 26; ctx.strokeStyle = '#d8d2c0'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y); ctx.stroke(); for (let k = -2; k <= 2; k++) { const a = 0.6 + 0.3 * Math.sin(t * 2 + k); ctx.fillStyle = 'rgba(255,250,235,' + a + ')'; ctx.beginPath(); ctx.arc(x + k * 6, y + Math.abs(k) * 3, 2.6, 0, TAU); ctx.fill(); } ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, 40); g.addColorStop(0, 'rgba(255,245,210,0.28)'); g.addColorStop(1, 'rgba(255,245,210,0)'); ctx.fillStyle = g; ctx.fillRect(x - 40, y - 40, 80, 80); ctx.restore(); }
    if (M.has('trophy')) {
      const x = ox + w * 0.66, y = 92;
      ctx.fillStyle = '#6e4a26'; ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(x, y, 48, 34, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(150,220,245,0.35)'; ctx.fillRect(x + 2, y + 2, 44, 30);
      for (let k = 0; k < 3; k++) { const cx = x + 10 + k * 14; ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(cx - 4, y + 8); ctx.lineTo(cx + 4, y + 8); ctx.lineTo(cx + 2, y + 16); ctx.lineTo(cx - 2, y + 16); ctx.closePath(); ctx.fill(); ctx.fillRect(cx - 3, y + 16, 6, 2); ctx.fillRect(cx - 1, y + 14, 2, 3); }
      OG.hud._h.text(ctx, 'Best air ' + M.best + 'm', x + 24, y + 28, 4.2, '#fff4cf', 'center');
    }
    if (M.has('party')) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) { const x = ox + w * (0.15 + k * 0.23), a = t * 1.3 + k * 1.7, g = ctx.createLinearGradient(x, 0, x + Math.sin(a) * 60, 150); g.addColorStop(0, 'hsla(' + ((k * 80 + t * 50) % 360) + ',90%,60%,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 3, 0); ctx.lineTo(x + 3, 0); ctx.lineTo(x + Math.sin(a) * 60 + 22, 150); ctx.lineTo(x + Math.sin(a) * 60 - 22, 150); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
  };

  M.icon = function (ctx, id, x, y) {
    ctx.save(); ctx.translate(x, y);
    const c = { banner: '#e2503d', streamers: '#ff8fd0', chandelier: '#fff1c0', trophy: '#ffd24a', jets: '#bdf1ff', party: '#b58cff' }[id] || '#fff';
    ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 0.5;
    if (id === 'trophy') { ctx.beginPath(); ctx.moveTo(-3.4, -3.6); ctx.lineTo(3.4, -3.6); ctx.lineTo(1.8, 1.4); ctx.lineTo(-1.8, 1.4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(-2.2, 1.4, 4.4, 2); }
    else if (id === 'jets') { for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc((k - 1) * 2.4, 2 - k % 2 * 3.6, 1.6, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, -3); ctx.stroke(); }
    else if (id === 'banner') { ctx.beginPath(); ctx.moveTo(-3.4, -4); ctx.lineTo(3.4, -4); ctx.lineTo(3.4, 4); ctx.lineTo(0, 2); ctx.lineTo(-3.4, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (id === 'chandelier') { for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(k * 2.8, Math.abs(k) * 1.6, 1.6, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.moveTo(0, -4.4); ctx.lineTo(0, -0.4); ctx.stroke(); }
    else if (id === 'streamers') { for (let k = 0; k < 3; k++) { ctx.strokeStyle = ['#ff8fd0', '#ffe070', '#7fe0ff'][k]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-3.6 + k * 3.6, -4); ctx.quadraticCurveTo(-1 + k * 3.6, 0, -3.6 + k * 3.6, 4); ctx.stroke(); } }
    else { ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1, -1, 1, 0, TAU); ctx.fill(); }
    ctx.restore();
  };

  // ---------- HUD ----------
  M.hud = function (ctx, G, t) {
    const h = OG.hud._h;
    if (M.style > 0 || M.nTricks > 0) {
      h.text(ctx, '\u2605', 11, 56, 6.4, '#ffe070', 'center'); h.text(ctx, String(M.style) + ' Style', 17, 56, 5.6, '#ffe9a0', 'left');
    }
    // cooldown pips (new buttons)
    if (G.state === 'play' && !G.room && !G.air) {
      const cds = [['sonar', 5, '#7fe0ff'], ['dash', 2.4, '#ffe070'], ['shield', 9, '#b58cff'], ['mega', 1, '#ffd24a']];
      cds.forEach((c, i) => {
        const x = 12 + i * 9, y = 62, r = M.cd[c[0]], full = c[0] === 'dash' ? dashCD() : c[0] === 'sonar' ? sonarCD() : 9, f = c[0] === 'mega' ? M.megaFrac() : r > 0 ? 1 - r / full : 1;
        ctx.fillStyle = 'rgba(0,20,40,0.5)'; ctx.beginPath(); ctx.arc(x, y, 3.3, 0, TAU); ctx.fill();
        ctx.strokeStyle = f >= 1 ? c[2] : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(x, y, 2.6, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
      });
    }
    if (G.air) {
      const n = M.done.length, label = M.tr ? TRICKS[M.tr.k].name + '...' : n ? n + ' tricks' : 'Air!';
      h.panel(ctx, VW / 2 - 40, 17, 80, 17);
      h.text(ctx, label, VW / 2, 24.6, 6.2, '#fff4cf', 'center');
      h.text(ctx, 'Style +' + M.bank, VW / 2, 31, 4.8, '#ffe070', 'center');
    }
  };
})();
