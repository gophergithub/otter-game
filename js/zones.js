// Biome zones (v0.19): five little enterable places in the biomes, each with a minigame, a prize chest and a permanent perk for a Gold medal.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const { VW, VH } = OG.C;
  const Z = (OG.zones = {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const H = () => OG.hud._h;
  const CD = 20 * 60000;   // prizes come back after 20 minutes of play; practice is always allowed
  const DEFS = [
    { id: 'kelp', name: 'Kelp Mill', bi: 1, x: 2900, game: 'Kelp Harvest', ranks: [8, 14, 20], perk: 'Weaver\u2019s Touch: +1 kelp salve', how: 'Cut the GOLDEN kelp when it glows. Young kelp stays green, and urchins sting!',
      rew: [null, { m: { kelp: 2, wood: 1 }, s: 3, st: 8 }, { m: { kelp: 4, wood: 2 }, s: 6, st: 20 }, { m: { kelp: 6, wood: 3 }, s: 12, st: 40 }], a: 'Cut', pal: ['#2a6a44', '#0f3a30'] },
    { id: 'reef', name: 'Reef Stage', bi: 2, x: 4700, game: 'Reef Rhythm', ranks: [0.45, 0.7, 0.88], perk: 'Showtime: +25% Style from tricks', how: 'Swim the same way as each pearl when it lands in the glowing ring!',
      rew: [null, { m: { coral: 2 }, s: 3, st: 12 }, { m: { coral: 3, pearl: 1 }, s: 6, st: 28 }, { m: { coral: 4, pearl: 3 }, s: 12, st: 55 }], a: '', pal: ['#5a2a6a', '#2a1240'] },
    { id: 'wreck', name: 'Captain\u2019s Vault', bi: 3, x: 6600, game: 'Safecracker', ranks: [5, 9, 13], perk: 'Lucky Locks: chests give +25% shells', how: 'Press the button when the needle is on the green bit. Three slips and the alarm rings!',
      rew: [null, { m: { plank: 2 }, s: 4, st: 8 }, { m: { plank: 3, stone: 1 }, s: 8, st: 20 }, { m: { plank: 4, stone: 2, pearl: 2 }, s: 16, st: 40 }], a: 'Lock', pal: ['#4a3a28', '#1e160e'] },
    { id: 'ruins', name: 'Glyph Chamber', bi: 5, x: 10800, game: 'Glyph Echo', ranks: [4, 6, 8], perk: 'Echo Sense: sonar reaches farther', how: 'Watch the glyphs light up, then swim to them in the same order. It gets longer each time!',
      rew: [null, { m: { stone: 2 }, s: 5, st: 10 }, { m: { stone: 3, pearl: 1 }, s: 10, st: 24 }, { m: { stone: 4, void: 1, pearl: 2 }, s: 20, st: 50 }], a: '', pal: ['#5a4a22', '#241c0a'] },
    { id: 'glacier', name: 'Ice Hut', bi: 6, x: 14000, game: 'Snowball Gallery', ranks: [10, 18, 26], perk: 'Frost Coat: belly drains 12% slower', how: 'Aim with the stick and throw at the penguins. Golden ones are worth 3! Do not hit the pup.',
      rew: [null, { m: { ice: 2 }, s: 5, st: 10 }, { m: { ice: 3, pearl: 1 }, s: 10, st: 24 }, { m: { ice: 4, pearl: 2 }, s: 20, st: 50 }], a: 'Throw', pal: ['#3a7aa6', '#143a5a'] },
  ];
  // v0.22: each zone has a keeper with three quests; the last one hands you a tool that changes how the game plays
  const QUESTS = {
    kelp: { keeper: 'Old Weaver', tool: { id: 'shears', name: 'Kelp Shears', d: 'Plain materials give +1 each' }, q: [
      { t: 'Win any medal at Kelp Harvest', k: 'medal', n: 1, rew: { m: { kelp: 4 }, s: 10 } },
      { t: 'Bring 5 Driftwood and 4 Kelp Rope to rebuild the wheel', k: 'deliver', m: { wood: 5, kelp: 4 }, rew: { s: 25, st: 20 } },
      { t: 'Win a Gold medal at Kelp Harvest', k: 'medal', n: 3, rew: { tool: 'shears', s: 30 } }] },
    reef: { keeper: 'Captain Clam', tool: { id: 'fins', name: 'Rhythm Fins', d: 'Dash recharges 25% faster' }, q: [
      { t: 'Win a Silver medal at Reef Rhythm', k: 'medal', n: 2, rew: { m: { coral: 3 }, s: 15 } },
      { t: 'Bring 4 Coral and 2 Glow Pearl for the stage lights', k: 'deliver', m: { coral: 4, pearl: 2 }, rew: { s: 35, st: 30 } },
      { t: 'Win a Gold medal at Reef Rhythm', k: 'medal', n: 3, rew: { tool: 'fins', s: 40 } }] },
    wreck: { keeper: 'Salty Sam', tool: { id: 'spyglass', name: 'Captain\u2019s Spyglass', d: 'Sonar finds treasure chests twice as far' }, q: [
      { t: 'Win a Bronze medal at Safecracker', k: 'medal', n: 1, rew: { m: { plank: 3 }, s: 15 } },
      { t: 'Bring 5 Ship Planks and 2 Temple Stone to fix the door', k: 'deliver', m: { plank: 5, stone: 2 }, rew: { s: 40, st: 30 } },
      { t: 'Win a Gold medal at Safecracker', k: 'medal', n: 3, rew: { tool: 'spyglass', s: 50 } }] },
    ruins: { keeper: 'Stone Sage', tool: { id: 'runelamp', name: 'Rune Lantern', d: 'Your glow reaches much farther' }, q: [
      { t: 'Win a Silver medal at Glyph Echo', k: 'medal', n: 2, rew: { m: { stone: 3 }, s: 20 } },
      { t: 'Bring 4 Temple Stone and 2 Glow Pearl to relight the runes', k: 'deliver', m: { stone: 4, pearl: 2 }, rew: { s: 45, st: 40 } },
      { t: 'Win a Gold medal at Glyph Echo', k: 'medal', n: 3, rew: { tool: 'runelamp', s: 60 } }] },
    glacier: { keeper: 'Frosty Fin', tool: { id: 'icepick', name: 'Ice Pick', d: 'Chiselled veins give +1 material' }, q: [
      { t: 'Win a Silver medal at Snowball Gallery', k: 'medal', n: 2, rew: { m: { ice: 3 }, s: 20 } },
      { t: 'Bring 5 Ice Crystal to mend the hut', k: 'deliver', m: { ice: 5 }, rew: { s: 50, st: 40 } },
      { t: 'Win a Gold medal at Snowball Gallery', k: 'medal', n: 3, rew: { tool: 'icepick', s: 70 } }] },
  };
  Z.QUESTS = QUESTS; Z.tools = {};
  Z.tool = (id) => !!Z.tools[id];
  const byId = {}; DEFS.forEach((d) => { byId[d.id] = d; });
  Z.DEFS = DEFS;
  Z.st = {};   // id -> { b: best score, r: best rank, l: playMs of last prize, n: plays, g: gold earned }
  Z.S = null;
  const st = (id) => Z.st[id] || (Z.st[id] = { b: 0, r: 0, l: -1e12, n: 0, g: 0, q: 0 });
  Z.perk = (id) => !!(Z.st[id] && Z.st[id].g);
  Z.bellyMul = () => (Z.perk('glacier') ? 1 / 0.88 : 1);   // main divides the drain time by this
  const ready = (id) => OG.playMs - st(id).l >= CD;
  Z.dump = () => ({ z: Z.st, tl: Object.keys(Z.tools) });
  Z.load = (d) => { if (d && Array.isArray(d.tl)) d.tl.forEach((k) => { Z.tools[k] = 1; }); if (!d || !d.z) return; for (const k in d.z) if (byId[k]) { const s = d.z[k]; Z.st[k] = { b: +s.b || 0, r: clamp(+s.r || 0, 0, 3), l: +s.l || -1e12, n: +s.n || 0, g: s.g ? 1 : 0, q: clamp(Math.round(+s.q || 0), 0, 3) }; } };
  Z.active = (G) => !!(G.room && G.room.indexOf('z:') === 0);
  Z.exitX = (id) => byId[id.slice(2)].x;
  Z.placeOK = () => DEFS.map((d) => ({ id: d.id, ok: !OG.nearCave(d.x) && !OG.nearTrench(d.x, 30) }));

  // ---------- the doors in the world ----------
  Z.nearest = function (o) {
    for (const d of DEFS) {
      if (Math.abs(o.x - d.x) > 26) continue; const fy = OG.floorY(d.x);
      if (o.y > fy - 56 && o.y < fy + 6) return { kind: 'lodge', what: 'enter-zone', zone: d.id, x: d.x, y: fy - 40 };
    }
    return null;
  };
  Z.draw = function (ctx, cam, t, G) {
    for (const d of DEFS) {
      const sx = d.x - cam.x; if (sx < -70 || sx > VW + 70) continue;
      const fy = OG.floorY(d.x) - cam.y, rd = ready(d.id);
      ctx.save(); ctx.translate(sx, fy + 2);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 1, 30, 4, 0, 0, TAU); ctx.fill();
      ART[d.id](ctx, t, rd);
      if (rd) { const b = Math.sin(t * 3) * 1.6; ctx.fillStyle = 'rgba(255,245,170,0.95)'; ctx.beginPath(); ctx.arc(0, -64 + b, 5, 0, TAU); ctx.fill(); H().text(ctx, '!', 0, -63.6 + b, 7, '#a06a10', 'center'); }
      ctx.restore();
    }
  };
  const door = (ctx, w, h, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w, -h + w); ctx.arc(0, -h + w, w, Math.PI, 0); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill(); };
  const ART = {
    kelp(ctx, t, rd) {
      ctx.fillStyle = '#7a5a36'; ctx.strokeStyle = '#3a2610'; ctx.lineWidth = 0.7; ctx.fillRect(-22, -26, 44, 26); ctx.strokeRect(-22, -26, 44, 26);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; for (let i = -18; i < 22; i += 7) { ctx.beginPath(); ctx.moveTo(i, -26); ctx.lineTo(i, 0); ctx.stroke(); }
      ctx.fillStyle = '#2f8a4e'; ctx.beginPath(); ctx.moveTo(-28, -24); ctx.lineTo(0, -48); ctx.lineTo(28, -24); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1a5a32'; ctx.lineWidth = 1.2; for (let i = -24; i <= 24; i += 6) { ctx.beginPath(); ctx.moveTo(i, -24); ctx.quadraticCurveTo(i + Math.sin(t * 2 + i) * 2, -19, i, -15); ctx.stroke(); }
      door(ctx, 7, 18, rd ? '#ffe9a0' : '#2a1a0a');
      ctx.save(); ctx.translate(22, -14); ctx.rotate(t * (rd ? 1.6 : 0.5)); ctx.strokeStyle = '#c9a45a'; ctx.lineWidth = 1.3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7 * Math.cos(i * Math.PI / 2), 7 * Math.sin(i * Math.PI / 2)); ctx.stroke(); } ctx.restore();
    },
    reef(ctx, t, rd) {
      const g = ctx.createLinearGradient(0, -40, 0, 0); g.addColorStop(0, '#ff9ac0'); g.addColorStop(1, '#c0507a'); ctx.fillStyle = g; ctx.strokeStyle = '#8a2a50'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-28, 0); ctx.quadraticCurveTo(-34, -34, 0, -46); ctx.quadraticCurveTo(34, -34, 28, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 3, -2); ctx.lineTo(i * 9.4, -40 + Math.abs(i) * 3); ctx.stroke(); }
      ctx.fillStyle = rd ? '#fff4b0' : '#5a2a44'; ctx.beginPath(); ctx.ellipse(0, -9, 12, 9, 0, Math.PI, TAU); ctx.fill();
      if (rd) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 3; i++) { const a = t * 1.4 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 16, -20 + Math.sin(a * 1.3) * 8, 1.3, 0, TAU); ctx.fill(); } }
    },
    wreck(ctx, t, rd) {
      ctx.fillStyle = '#6a6458'; ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-24, -30); ctx.lineTo(24, -32); ctx.lineTo(32, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a5a30'; ctx.strokeStyle = '#3a2610'; ctx.lineWidth = 0.7; for (let i = 0; i < 3; i++) { ctx.fillRect(-26, -10 - i * 6, 52, 5.4); ctx.strokeRect(-26, -10 - i * 6, 52, 5.4); }
      ctx.fillStyle = '#9a8a5a'; ctx.strokeStyle = '#4a3a18'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, -14, 13, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = rd ? '#ffe070' : '#5a4a20'; ctx.lineWidth = 1.5; ctx.save(); ctx.translate(0, -14); ctx.rotate(t * (rd ? 0.6 : 0)); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.rotate(Math.PI / 3); ctx.stroke(); } ctx.restore();
    },
    ruins(ctx, t, rd) {
      ctx.fillStyle = '#a89a6a'; ctx.strokeStyle = '#4a3e1c'; ctx.lineWidth = 0.8;
      ctx.fillRect(-26, -40, 10, 40); ctx.strokeRect(-26, -40, 10, 40); ctx.fillRect(16, -40, 10, 40); ctx.strokeRect(16, -40, 10, 40); ctx.fillRect(-30, -48, 60, 9); ctx.strokeRect(-30, -48, 60, 9);
      ctx.fillStyle = '#18130a'; ctx.fillRect(-16, -38, 32, 38);
      ctx.fillStyle = rd ? '#ffe070' : '#7a6a3a'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 10, -43.5, 2 + (rd ? Math.sin(t * 3 + i) * 0.5 : 0), 0, TAU); ctx.fill(); }
      if (rd) { ctx.fillStyle = 'rgba(255,224,112,0.12)'; ctx.fillRect(-16, -38, 32, 38); }
    },
    glacier(ctx, t, rd) {
      ctx.fillStyle = '#d6efff'; ctx.strokeStyle = '#7ab0d4'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0, 0, 30, 30, 0, Math.PI, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); for (let r = 1; r <= 3; r++) { ctx.moveTo(-30 + r * 5, -r * 8.5); ctx.lineTo(30 - r * 5, -r * 8.5); } ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -8); ctx.moveTo(-14, -26); ctx.lineTo(-14, -8); ctx.moveTo(14, -26); ctx.lineTo(14, -8); ctx.stroke();
      door(ctx, 7, 16, rd ? '#ffd870' : '#35608a');
    },
  };

  // ---------- running a zone ----------
  const prevDir = { L: false, R: false, U: false, D: false };
  function dirEdges(inp) {
    const now = { L: inp.x < -0.6, R: inp.x > 0.6, U: inp.y < -0.6, D: inp.y > 0.6 }, out = [];
    for (const k in now) { if (now[k] && !prevDir[k]) out.push(k); prevDir[k] = now[k]; }
    return out;
  }
  Z.begin = function (id) {
    Z.S = { id, def: byId[id], mode: 'lobby', t: 0, mt: 0, score: 0, g: null, res: null };
    Z.S.def.__g = GAMES[id];
  };
  function start(S) { S.mode = 'intro'; S.mt = 0; S.score = 0; S.res = null; S.g = S.def.__g.init(); }
  function finish(S, G, api) {
    const d = S.def, z = st(d.id), g = S.def.__g; let rank, shown;
    rank = g.rank(S);
    shown = g.text(S);
    const res = { rank, shown, lines: [], prize: false, newBest: false, perk: false };
    z.n++;
    if (S.score > z.b || (g.frac && g.val(S) > z.b)) { z.b = g.frac ? g.val(S) : S.score; res.newBest = true; }
    if (rank > z.r) z.r = rank;
    if (rank > 0) {
      if (ready(d.id)) {
        const rw = d.rew[rank]; res.prize = true; z.l = OG.playMs;
        for (const k in rw.m) { const add = Math.min(rw.m[k], 24 - OG.lodge.mats[k]); if (add > 0) OG.lodge.mats[k] += add; res.lines.push({ mat: k, n: rw.m[k] }); }
        G.shells += rw.s; res.lines.push({ shells: rw.s }); OG.moves.style = Math.min(99999, OG.moves.style + rw.st); res.lines.push({ style: rw.st });
        if (rank === 3 && !z.g) { z.g = 1; res.perk = true; }
      }
    }
    res.quest = questCheck(d, z, rank, G, api);
    S.res = res; S.mode = 'result'; S.mt = 0;
    api.sfx(rank >= 3 ? 'perfect' : rank > 0 ? 'chest' : 'ui'); api.save();
  }
  function giveQuest(d, z, Q, G, api) {
    const rw = Q.q[z.q].rew, parts = [];
    if (rw.s) { G.shells += rw.s; parts.push(rw.s + ' shells'); }
    if (rw.st) { OG.moves.style = Math.min(99999, OG.moves.style + rw.st); parts.push(rw.st + ' Style'); }
    for (const k in (rw.m || {})) { const a = Math.min(rw.m[k], 24 - OG.lodge.mats[k]); if (a > 0) OG.lodge.mats[k] += a; parts.push(rw.m[k] + ' ' + nameOfMat(k)); }
    if (rw.tool) { Z.tools[rw.tool] = 1; parts.push('the ' + Q.tool.name + '!'); }
    z.q++; api.sfx('perfect'); api.save();
    return 'Quest done! ' + parts.join(', ');
  }
  const nameOfMat = (k) => OG.lodge.MATS.find((m) => m.id === k).name;
  function questCheck(d, z, rank, G, api) {
    const Q = QUESTS[d.id]; if (z.q >= Q.q.length) return null; const q = Q.q[z.q];
    if (q.k === 'medal' && rank >= q.n) return giveQuest(d, z, Q, G, api);
    return null;
  }
  const canHand = (d) => { const z = st(d.id), Q = QUESTS[d.id]; if (z.q >= Q.q.length) return false; const q = Q.q[z.q]; return q.k === 'deliver' && Object.keys(q.m).every((k) => OG.lodge.mats[k] >= q.m[k]); };
  Z.update = function (dt, inp, G, api) {
    const S = Z.S; if (!S) return;
    S.t += dt; S.mt += dt; const de = dirEdges(inp);
    G.rnear = null; G.actDim = false; G.throwLabel = 'Leave';
    if (S.mode === 'lobby') {
      G.actLabel = 'Play'; S.hand = canHand(S.def);
      if (de.indexOf('R') >= 0 || de.indexOf('L') >= 0) { S.page = S.page ? 0 : 1; api.sfx('ui'); }
      if (inp.boostPressed && S.hand) { const d = S.def, z = st(d.id), Q = QUESTS[d.id], q = Q.q[z.q]; for (const k in q.m) OG.lodge.mats[k] -= q.m[k]; api.toast(giveQuest(d, z, Q, G, api)); inp.boostPressed = false; S.page = 1; }
      if (inp.actionPressed) { inp.actionPressed = false; start(S); api.sfx('ui'); }
      else if (inp.throwPressed) { OG.rooms.leave(); }
    } else if (S.mode === 'intro') {
      G.actLabel = S.def.a; G.throwLabel = 'Quit';
      if (S.mt > 2.2) { S.mode = 'play'; S.mt = 0; api.sfx('whoosh'); }
      if (inp.throwPressed) { S.mode = 'lobby'; S.mt = 0; }
    } else if (S.mode === 'play') {
      G.actLabel = S.def.a; G.throwLabel = 'Quit';
      S.def.__g.update(dt, inp, de, S, api, G);
      if (S.g.done) finish(S, G, api);
      else if (inp.throwPressed) { S.mode = 'lobby'; S.mt = 0; api.toast('Practice over - no prize'); }
      if (S.mode !== 'play') inp.actionPressed = false;
    } else {
      G.actLabel = 'Again';
      if (S.mt > 0.9) {
        if (inp.actionPressed) { inp.actionPressed = false; start(S); api.sfx('ui'); }
        else if (inp.throwPressed) S.mode = 'lobby';
      }
    }
    if (S.mode === 'play') { inp.actionPressed = false; }
    inp.throwPressed = false;
  };

  // ---------- drawing the room ----------
  const bg = (ctx, S, t) => {
    const p = S.def.pal, g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, p[0]); g.addColorStop(1, p[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  };
  const ground = (ctx, col, y) => { ctx.fillStyle = col; ctx.fillRect(0, y, VW, VH - y); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, y, VW, 1.2); };
  const glyph = (ctx, G, a, x, y, s) => { const w = OG.glyphW(G.device, a, s || 1); if (w) OG.drawGlyph(ctx, x + w / 2, y, G.device, a, s || 1); return w; };
  const strip = (ctx, G, S) => {
    const h = H(); h.panel(ctx, 6, 163, VW - 12, 14);
    let x = 14;
    if (G.actLabel) { const a = glyph(ctx, G, 'action', x, 170, 0.9); x += a + 2; h.text(ctx, G.actLabel, x, 170.4, 4.8, '#fff', 'left'); x += 40; }
    else { h.text(ctx, 'Swim with the stick or arrow keys', x, 170.4, 4.8, '#bfe8ff', 'left'); x += 128; }
    const b = glyph(ctx, G, 'throw', x, 170, 0.9); x += b + 2; h.text(ctx, G.throwLabel || '', x, 170.4, 4.8, '#fff', 'left');
    if (S.mode === 'lobby') { x += 46; h.text(ctx, '< > ' + (S.page ? 'Play' : 'Quests'), x, 170.4, 4.6, '#bfe8ff', 'left'); if (S.hand) { x += 50; const c = glyph(ctx, G, 'boost', x, 170, 0.9); h.text(ctx, 'Hand in', x + c + 2, 170.4, 4.6, '#8dff8a', 'left'); } }
    h.text(ctx, 'Shells ' + G.shells, VW - 14, 170.4, 4.8, '#ffe9a0', 'right');
  };
  const MED = ['', '#c98a4a', '#cfd6de', '#ffd24a'], MEDN = ['No medal', 'Bronze', 'Silver', 'Gold'];
  const medal = (ctx, x, y, r, rank, t) => {
    if (!rank) { ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); return; }
    ctx.fillStyle = MED[rank]; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU); ctx.fill();
    if (rank === 3) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 4; i++) { const a = t * 2 + i * 1.57; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), 1.2, 0, TAU); ctx.fill(); } }
  };
  const drawLobby = (ctx, G, S, t) => {
    const h = H(), d = S.def, z = st(d.id);
    if (S.page) return drawQuest(ctx, G, S, t);
    h.panel(ctx, 40, 20, 240, 134); h.text(ctx, d.name, VW / 2, 33, 10, '#fff4cf', 'center'); h.text(ctx, d.game, VW / 2, 45, 6.4, '#bfe8ff', 'center');
    wrap(ctx, d.how, VW / 2, 60, 214, 5.6, '#fff', 3);
    medal(ctx, 66, 92, 10, z.r, t); h.text(ctx, MEDN[z.r] + (z.n ? '  -  best ' + GAMES[d.id].best(z.b) : ''), 82, 92.4, 5.6, '#fff', 'left');
    const ok = ready(d.id), mins = Math.ceil((CD - (OG.playMs - z.l)) / 60000);
    h.text(ctx, ok ? 'Prize chest: READY!' : 'Prize chest refills in ' + mins + ' min', 58, 110, 5.2, ok ? '#ffe9a0' : '#9ac0d8', 'left');
    h.text(ctx, 'Perk: ' + d.perk, 58, 123, 4.8, z.g ? '#8dff8a' : '#9ac0d8', 'left'); h.text(ctx, z.g ? 'Active!' : 'Win Gold to unlock', 58, 132, 4.4, z.g ? '#8dff8a' : 'rgba(255,255,255,0.6)', 'left');
    h.text(ctx, 'Gold prize: ' + prizeText(d.rew[3]), 58, 143, 4.4, 'rgba(255,255,255,0.75)', 'left');
  };
  Z.toolIcon = (ctx, id, x, y, sc) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 1.4;
    if (id === 'shears') { ctx.strokeStyle = '#c0c8d0'; ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(4, 4); ctx.moveTo(5, -5); ctx.lineTo(-4, 4); ctx.stroke(); ctx.strokeStyle = '#4fa86a'; ctx.beginPath(); ctx.arc(-5, 5, 2, 0, TAU); ctx.arc(5, 5, 2, 0, TAU); ctx.stroke(); }
    else if (id === 'fins') { ctx.fillStyle = '#ff8fb0'; ctx.strokeStyle = '#a03a60'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-5, 4); ctx.quadraticCurveTo(-6, -5, 1, -6); ctx.quadraticCurveTo(7, -4, 6, 5); ctx.quadraticCurveTo(0, 2, -5, 4); ctx.fill(); ctx.stroke(); }
    else if (id === 'spyglass') { ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-5, 4); ctx.lineTo(5, -4); ctx.stroke(); ctx.strokeStyle = '#d4b24a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1, 1); ctx.lineTo(5.6, -3.4); ctx.stroke(); ctx.fillStyle = '#9ae0ff'; ctx.beginPath(); ctx.arc(6, -4, 1.6, 0, TAU); ctx.fill(); }
    else if (id === 'runelamp') { ctx.fillStyle = '#ffe070'; ctx.strokeStyle = '#8a6a1a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.roundRect(-3.6, -3, 7.2, 8, 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -3, 2.4, Math.PI, 0); ctx.stroke(); ctx.fillStyle = 'rgba(255,240,160,0.4)'; ctx.beginPath(); ctx.arc(0, 1, 8, 0, TAU); ctx.fill(); }
    else { ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(3, -3); ctx.stroke(); ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(6, -1); ctx.stroke(); }
    ctx.restore();
  };
  const drawQuest = (ctx, G, S, t) => {
    const h = H(), d = S.def, z = st(d.id), Q = QUESTS[d.id], T = Q.tool, own = Z.tool(T.id);
    h.panel(ctx, 40, 20, 240, 134); h.text(ctx, Q.keeper + '\u2019s quests', VW / 2, 32, 8.4, '#fff4cf', 'center');
    for (let i = 0; i < Q.q.length; i++) { ctx.fillStyle = i < z.q ? '#7fe0a0' : i === z.q ? '#ffe070' : 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(VW / 2 - 12 + i * 12, 42, 3, 0, TAU); ctx.fill(); }
    if (z.q < Q.q.length) {
      const q = Q.q[z.q]; h.text(ctx, 'Quest ' + (z.q + 1) + ' of ' + Q.q.length, VW / 2, 52, 5, '#bfe8ff', 'center'); wrap(ctx, q.t, VW / 2, 63, 210, 5.8, '#fff', 3);
      if (q.k === 'deliver') { const ks = Object.keys(q.m); ks.forEach((k, i) => { const cx = VW / 2 - (ks.length - 1) * 22 + i * 44, ok = OG.lodge.mats[k] >= q.m[k]; OG.lodge.icon(ctx, k, cx - 9, 94, 1.2); h.text(ctx, OG.lodge.mats[k] + '/' + q.m[k], cx + 4, 94.4, 5.4, ok ? '#8dff8a' : '#ff9a8a', 'left'); }); h.text(ctx, S.hand ? 'Ready! Hand it in' : 'Gather these and come back', VW / 2, 106, 5, S.hand ? '#8dff8a' : '#9ac0d8', 'center'); }
      else h.text(ctx, 'Finish a run to complete it', VW / 2, 100, 5, '#9ac0d8', 'center');
      const rw = q.rew, rp = []; if (rw.tool) rp.push('the ' + T.name); if (rw.s) rp.push(rw.s + ' shells'); if (rw.st) rp.push(rw.st + ' Style'); for (const k in (rw.m || {})) rp.push(rw.m[k] + ' ' + nameOfMat(k));
      h.text(ctx, 'Reward: ' + rp.join(', '), VW / 2, 118, 4.6, '#ffe9a0', 'center');
    } else h.text(ctx, 'All quests done. Thank you!', VW / 2, 76, 6.4, '#8dff8a', 'center');
    Z.toolIcon(ctx, T.id, 62, 140, 1.5); h.text(ctx, T.name + (own ? ' (yours!)' : ''), 76, 137.4, 5.2, own ? '#8dff8a' : '#fff', 'left'); h.text(ctx, T.d, 76, 146, 4.4, 'rgba(255,255,255,0.8)', 'left');
  };
  const prizeText = (r) => Object.keys(r.m).map((k) => r.m[k] + ' ' + OG.lodge.MATS.find((m) => m.id === k).name).join(', ') + ', ' + r.s + ' shells';
  function wrap(ctx, str, x, y, w, size, col, maxL) {
    const words = str.split(' '), lines = []; let cur = '';
    for (const wd of words) { const tst = cur ? cur + ' ' + wd : wd; if (tst.length * size * 0.56 > w && cur) { lines.push(cur); cur = wd; } else cur = tst; }
    lines.push(cur); lines.slice(0, maxL || 4).forEach((l, i) => H().text(ctx, l, x, y + i * (size + 3.4), size, col, 'center'));
  }
  const drawResult = (ctx, G, S, t) => {
    const h = H(), r = S.res, d = S.def; h.panel(ctx, 50, 26, 220, 134);
    h.text(ctx, r.rank ? (r.rank === 3 ? 'GOLD!' : r.rank === 2 ? 'Silver!' : 'Bronze!') : 'Nice try!', VW / 2, 42, 12, r.rank ? MED[r.rank] : '#fff4cf', 'center');
    medal(ctx, VW / 2, 68, 12, r.rank, t); h.text(ctx, r.shown, VW / 2, 90, 6.4, '#fff', 'center');
    if (r.newBest) h.text(ctx, 'New best!', VW / 2, 99, 5, '#8dff8a', 'center');
    if (r.prize) {
      h.text(ctx, 'Prize chest:', VW / 2, 110, 5, '#ffe9a0', 'center'); let x = 70;
      const items = r.lines; const wdt = 34 * items.length; x = VW / 2 - wdt / 2 + 17;
      items.forEach((it, i) => {
        const cx = x + i * 34, cy = 124;
        if (it.mat) { OG.lodge.icon(ctx, it.mat, cx, cy, 1.1); h.text(ctx, 'x' + it.n, cx, cy + 10, 4.6, '#fff', 'center'); }
        else if (it.shells) { ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.ellipse(cx, cy, 6, 5, 0, 0, TAU); ctx.fill(); h.text(ctx, 'x' + it.shells, cx, cy + 10, 4.6, '#fff', 'center'); }
        else { ctx.fillStyle = '#ff9ad0'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, TAU); ctx.fill(); h.text(ctx, '+' + it.style, cx, cy + 10, 4.6, '#fff', 'center'); h.text(ctx, 'Style', cx, cy + 16, 3.4, '#ffc0e0', 'center'); }
      });
      if (r.perk) h.text(ctx, 'PERK UNLOCKED: ' + d.perk, VW / 2, 144, 4.8, '#8dff8a', 'center');
    } else h.text(ctx, r.rank ? 'Prize chest is refilling - this was practice.' : 'Get a medal to win a prize!', VW / 2, 118, 5, '#bfe8ff', 'center');
    if (r.quest) { wrap(ctx, r.quest, VW / 2, 150, 206, 4.4, '#ffe070', 1); }
  };
  Z.room = function (ctx, t, G) {
    const S = Z.S; if (!S) return;
    GAMES[S.id].bg(ctx, S, t);
    if (S.g && S.mode !== 'lobby') GAMES[S.id].draw(ctx, t, S, G);
    else GAMES[S.id].idle(ctx, t, S, G);
    if (S.mode === 'lobby' || S.mode === 'result') { ctx.fillStyle = 'rgba(0,10,20,0.5)'; ctx.fillRect(0, 0, VW, VH); }
    if (S.mode === 'lobby') drawLobby(ctx, G, S, t);
    else if (S.mode === 'intro') { const n = Math.ceil(2.2 - S.mt); H().text(ctx, n > 0 ? '' + clamp(n, 1, 3) : 'Go!', VW / 2, 90, 26, '#fff4cf', 'center'); }
    else if (S.mode === 'result') drawResult(ctx, G, S, t);
    strip(ctx, G, S);
  };

  // ---------- the games ----------
  const otter = (ctx, x, y, face, t, tilt, moving, ph) => OG.drawOtter(ctx, { x, y, face, tilt: tilt || 0, phase: ph === undefined ? t * 3 : ph, flip: 0, moving: !!moving, shiver: false, t });
  const rank3 = (v, r) => (v >= r[2] ? 3 : v >= r[1] ? 2 : v >= r[0] ? 1 : 0);
  const simpleRank = (S) => rank3(S.score, S.def.ranks);
  const GAMES = {};

  // --- Kelp Harvest
  GAMES.kelp = {
    best: (b) => b + ' cut', text: (S) => S.score + ' kelp cut', rank: simpleRank,
    init() {
      return { time: 45, done: false, ot: { x: 160, y: 100, vx: 0, vy: 0, face: 1, ph: 0, stun: 0, mv: false },
        stalks: [0, 1, 2, 3, 4, 5].map((i) => ({ x: 40 + i * 48, s: 'grow', p: rnd(0, 0.5), gt: rnd(3, 5), tm: 0 })),
        ur: [{ x: 60, y: 80, vx: 26 }, { x: 250, y: 118, vx: -32 }, { x: 150, y: 60, vx: 22 }], fl: [] };
    },
    update(dt, inp, de, S, api) {
      const g = S.g, o = g.ot; g.time -= dt; if (g.time <= 0) { g.done = true; return; }
      const sp = o.stun > 0 ? 0 : 74; o.stun = Math.max(0, o.stun - dt);
      o.vx += (inp.x * sp - o.vx) * Math.min(1, dt * 8); o.vy += (inp.y * sp - o.vy) * Math.min(1, dt * 8);
      o.x = clamp(o.x + o.vx * dt, 14, 306); o.y = clamp(o.y + o.vy * dt, 32, 146); if (Math.abs(inp.x) > 0.2) o.face = inp.x > 0 ? 1 : -1; o.mv = Math.hypot(o.vx, o.vy) > 8; o.ph += dt * (o.mv ? 6 : 2);
      for (const k of g.stalks) {
        if (k.s === 'grow') { k.p += dt / k.gt; if (k.p >= 1) { k.s = 'ripe'; k.tm = 3.2; } }
        else if (k.s === 'ripe') { k.tm -= dt; if (k.tm <= 0) { k.s = 'rest'; k.p = 0; k.tm = 1.2; } }
        else { k.tm -= dt; if (k.tm <= 0) { k.s = 'grow'; k.p = 0; k.gt = rnd(3, 5); } }
      }
      for (const u of g.ur) { u.x += u.vx * dt; if (u.x < 24 || u.x > 296) u.vx *= -1; if (o.stun <= 0 && Math.hypot(u.x - o.x, u.y - o.y) < 12) { o.stun = 0.9; o.vx = Math.sign(o.x - u.x || 1) * 90; o.vy = 0; api.sfx('hurt'); api.rumble && api.rumble(0.3, 0.3, 120); g.fl.push({ t: 0.8, x: o.x, y: o.y - 12, s: 'Ouch!', c: '#ff9a9a' }); } }
      g.fl.forEach((f) => { f.t -= dt; f.y -= 14 * dt; }); g.fl = g.fl.filter((f) => f.t > 0);
      if (inp.actionPressed && o.stun <= 0) {
        let b = null, bd = 24; for (const k of g.stalks) { const d = Math.hypot(k.x - o.x, 146 - o.y * 0.3 - 20 - (o.y - 100) * 0.0); const dx = Math.abs(k.x - o.x); if (dx < bd && o.y > 70) { bd = dx; b = k; } }
        if (b) {
          if (b.s === 'ripe') { S.score++; b.s = 'rest'; b.p = 0; b.tm = 1.5; api.sfx('collect'); api.spark && api.spark(b.x, 120, 8, '#ffe070', 22); g.fl.push({ t: 0.8, x: b.x, y: 100, s: '+1', c: '#ffe070' }); }
          else if (b.s === 'grow') { S.score = Math.max(0, S.score - 1); api.sfx('ui'); g.fl.push({ t: 0.8, x: b.x, y: 100, s: 'Too young!', c: '#ffb0b0' }); }
        }
      }
    },
    bg(ctx, S, t) {
      bg(ctx, S, t); ctx.globalAlpha = 0.14; ctx.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { const rx = 30 + k * 70 + Math.sin(t * 0.4 + k) * 8; ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx + 26, 0); ctx.lineTo(rx + 70, 150); ctx.lineTo(rx + 30, 150); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(20,90,50,0.5)'; ctx.lineWidth = 4; for (let k = 0; k < 9; k++) { const x = 16 + k * 38; ctx.beginPath(); ctx.moveTo(x, 152); for (let y = 0; y < 5; y++) ctx.lineTo(x + Math.sin(t * 1.2 + k + y) * 6, 152 - (y + 1) * 26); ctx.stroke(); }
      ground(ctx, '#b9b07a', 152);
    },
    idle(ctx, t) { otter(ctx, 40, 140, 1, t, 0, false); },
    draw(ctx, t, S, G) {
      const g = S.g, o = g.ot;
      for (const k of g.stalks) {
        const hgt = k.s === 'rest' ? 6 : 10 + Math.min(1, k.p) * 46, ripe = k.s === 'ripe';
        ctx.strokeStyle = ripe ? '#d8b43a' : '#2f9a52'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(k.x, 152);
        for (let i = 1; i <= 5; i++) ctx.lineTo(k.x + Math.sin(t * 2 + k.x * 0.1 + i) * i * 1.2, 152 - hgt * i / 5); ctx.stroke(); ctx.lineCap = 'butt';
        if (ripe) { const a = 0.5 + 0.4 * Math.sin(t * 8); ctx.fillStyle = 'rgba(255,230,120,' + a + ')'; ctx.beginPath(); ctx.arc(k.x, 152 - hgt - 4, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.arc(k.x, 152 - hgt - 4, 3.6, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(k.x - 7, 154, 14, 1.6); ctx.fillStyle = '#ffe070'; ctx.fillRect(k.x - 7, 154, 14 * clamp(k.tm / 3.2, 0, 1), 1.6); }
      }
      for (const u of g.ur) { ctx.fillStyle = '#4a2a5a'; ctx.strokeStyle = '#2a1238'; ctx.lineWidth = 0.8; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(u.x + Math.cos(a) * 6, u.y + Math.sin(a) * 6); ctx.lineTo(u.x + Math.cos(a) * 10, u.y + Math.sin(a) * 10); ctx.stroke(); } ctx.beginPath(); ctx.arc(u.x, u.y, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff9ad0'; ctx.fillRect(u.x - 2, u.y - 1, 1.6, 1.6); ctx.fillRect(u.x + 1, u.y - 1, 1.6, 1.6); }
      ctx.globalAlpha = o.stun > 0 && Math.sin(t * 40) > 0 ? 0.4 : 1; otter(ctx, o.x, o.y, o.face, t, clamp(o.vy / 80, -1, 1) * 0.6, o.mv, o.ph); ctx.globalAlpha = 1;
      g.fl.forEach((f) => H().text(ctx, f.s, f.x, f.y, 6, f.c, 'center'));
      hudBar(ctx, S, 'Kelp cut: ' + S.score, g.time, 45);
    },
  };
  function hudBar(ctx, S, left, time, total) {
    const h = H(); h.panel(ctx, 6, 5, 308, 14); h.text(ctx, S.def.game, 14, 12.4, 5.4, '#fff4cf', 'left'); h.text(ctx, left, 160, 12.4, 5.6, '#fff', 'center');
    if (time !== undefined) { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(226, 9, 80, 6); ctx.fillStyle = time < 8 ? '#ff8a6a' : '#7fe0a0'; ctx.fillRect(226, 9, 80 * clamp(time / total, 0, 1), 6); }
  }

  // --- Reef Rhythm
  const LANES = [{ k: 'L', x: 112, c: '#ff7fa6', a: Math.PI }, { k: 'D', x: 152, c: '#ffc14a', a: Math.PI / 2 }, { k: 'U', x: 192, c: '#5fe0c0', a: -Math.PI / 2 }, { k: 'R', x: 232, c: '#c48aff', a: 0 }];
  const RING = 136, FALL = 1.6, WIN = 0.22;
  GAMES.reef = {
    best: (b) => Math.round(b * 100) + '%', frac: true, val: (S) => GAMES.reef.pct(S), pct: (S) => S.g.max ? S.g.pts / S.g.max : 0,
    text: (S) => S.g.pts + ' points (' + Math.round(GAMES.reef.pct(S) * 100) + '%)', rank: (S) => rank3(GAMES.reef.pct(S), S.def.ranks),
    init() {
      const notes = []; let tm = 2.4, last = -1;
      for (let i = 0; i < 64; i++) { let l = Math.floor(Math.random() * 4); if (l === last && Math.random() < 0.6) l = (l + 1 + Math.floor(Math.random() * 3)) % 4; last = l; notes.push({ t: tm, l, hit: 0 }); tm += Math.random() < 0.28 ? 0.25 : 0.5; }
      return { clock: 0, notes, pts: 0, max: notes.length * 2, combo: 0, best: 0, pulse: [0, 0, 0, 0], fb: [], end: tm + 1.2, done: false };
    },
    update(dt, inp, de, S, api) {
      const g = S.g; g.clock += dt; for (let i = 0; i < 4; i++) g.pulse[i] = Math.max(0, g.pulse[i] - dt * 3);
      for (const n of g.notes) if (!n.hit && g.clock - n.t > WIN) { n.hit = -1; g.combo = 0; g.fb.push({ t: 0.5, x: LANES[n.l].x, s: 'Miss', c: '#9ab' }); }
      for (const d of de) {
        const li = LANES.findIndex((q) => q.k === d); let b = null, bd = WIN;
        for (const n of g.notes) if (!n.hit && n.l === li && Math.abs(n.t - g.clock) < bd) { bd = Math.abs(n.t - g.clock); b = n; }
        g.pulse[li] = 1;
        if (b) { b.hit = bd < 0.09 ? 2 : 1; g.pts += b.hit; g.combo++; g.best = Math.max(g.best, g.combo); g.fb.push({ t: 0.5, x: LANES[li].x, s: b.hit === 2 ? 'Perfect!' : 'Good', c: b.hit === 2 ? '#ffe070' : '#bfe8ff' }); api.sfx(b.hit === 2 ? 'sparkle' : 'collect'); }
        else g.combo = 0;
      }
      g.fb.forEach((f) => { f.t -= dt; }); g.fb = g.fb.filter((f) => f.t > 0);
      if (g.clock > g.end) g.done = true;
    },
    bg(ctx, S, t) {
      bg(ctx, S, t); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const cols = ['#ff5fa0', '#5fe0ff', '#ffd24a', '#a070ff'];
      for (let i = 0; i < 4; i++) { const a = Math.sin(t * 1.3 + i * 1.7) * 0.5; ctx.fillStyle = cols[i]; ctx.globalAlpha = 0.09; ctx.beginPath(); ctx.moveTo(40 + i * 80, 0); ctx.lineTo(56 + i * 80, 0); ctx.lineTo(60 + i * 60 + a * 90, 160); ctx.lineTo(10 + i * 60 + a * 90, 160); ctx.fill(); }
      ctx.restore(); ground(ctx, '#3a1a50', 156);
    },
    idle(ctx, t) { otter(ctx, 40, 140, 1, t, 0, false); },
    draw(ctx, t, S, G) {
      const g = S.g;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(96, 12, 152, 150);
      LANES.forEach((l, i) => {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(l.x, 22); ctx.lineTo(l.x, 160); ctx.stroke();
        const p = g.pulse[i]; ctx.strokeStyle = l.c; ctx.globalAlpha = 0.5 + 0.5 * p; ctx.lineWidth = 1.4 + p * 1.6; ctx.beginPath(); ctx.arc(l.x, RING, 11 + p * 3, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; arrow(ctx, l.x, RING, l.a, 5, l.c, 0.5 + 0.5 * p);
      });
      for (const n of g.notes) { if (n.hit > 0) continue; const y = RING - (n.t - g.clock) / FALL * (RING - 22); if (y < 10 || y > 170) continue; const l = LANES[n.l], fade = n.hit < 0 ? 0.3 : 1; ctx.globalAlpha = fade; ctx.fillStyle = l.c; ctx.beginPath(); ctx.arc(l.x, y, 8, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(l.x - 2.4, y - 2.4, 2.6, 0, TAU); ctx.fill(); arrow(ctx, l.x, y, l.a, 4.2, '#fff', 0.9); ctx.globalAlpha = 1; }
      g.fb.forEach((f) => H().text(ctx, f.s, f.x, RING - 20 - (0.5 - f.t) * 24, 5.4, f.c, 'center'));
      const bob = Math.sin(g.clock * Math.PI * 2) * 3; otter(ctx, 50, 128 + bob, 1, t, Math.sin(g.clock * 6) * 0.3, true, g.clock * 9);
      hudBar(ctx, S, 'Combo ' + g.combo + '   Score ' + g.pts, undefined);
    },
  };
  function arrow(ctx, x, y, a, s, col, al) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalAlpha *= al; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, -s * 0.9); ctx.lineTo(-s * 0.3, 0); ctx.lineTo(-s * 0.7, s * 0.9); ctx.closePath(); ctx.fill(); ctx.restore(); }

  // --- Safecracker
  GAMES.wreck = {
    best: (b) => b + ' pts', text: (S) => S.score + ' points', rank: simpleRank,
    init() { const g = { round: 0, cur: 0, dir: 1, zc: 0.5, zw: 0.2, strikes: 0, lamps: [0, 0, 0, 0, 0], fb: [], shake: 0, done: false, wait: 0 }; GAMES.wreck.newZone(g); return g; },
    newZone(g) { g.zw = 0.2 - 0.028 * g.round; g.zc = rnd(g.zw / 2 + 0.06, 1 - g.zw / 2 - 0.06); },
    update(dt, inp, de, S, api) {
      const g = S.g; g.shake = Math.max(0, g.shake - dt); if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0) g.done = true; return; }
      g.cur += g.dir * (0.6 + 0.16 * g.round) * dt; if (g.cur > 1) { g.cur = 1; g.dir = -1; } if (g.cur < 0) { g.cur = 0; g.dir = 1; }
      g.fb.forEach((f) => { f.t -= dt; }); g.fb = g.fb.filter((f) => f.t > 0);
      if (inp.actionPressed) {
        const d = Math.abs(g.cur - g.zc);
        if (d <= g.zw / 2) { const pf = d <= g.zw * 0.18; S.score += pf ? 3 : 2; g.lamps[g.round] = pf ? 2 : 1; g.fb.push({ t: 0.9, s: pf ? 'PERFECT!' : 'Click!', c: pf ? '#ffe070' : '#bfe8ff' }); api.sfx(pf ? 'perfect' : 'collect'); g.round++; if (g.round >= 5) { g.wait = 0.8; } else GAMES.wreck.newZone(g); }
        else { g.strikes++; g.shake = 0.4; g.fb.push({ t: 0.9, s: 'Slipped!', c: '#ff8a8a' }); api.sfx('hurt'); if (g.strikes >= 3) { g.wait = 0.9; g.fb.push({ t: 0.9, s: 'ALARM!', c: '#ff5a5a' }); } }
      }
    },
    bg(ctx, S, t) { bg(ctx, S, t); ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 8; i++) ctx.fillRect(i * 42 - 6, 0, 5, 156); ground(ctx, '#3a2a18', 156); },
    idle(ctx, t) { otter(ctx, 40, 140, 1, t, 0, false); },
    draw(ctx, t, S, G) {
      const g = S.g, sh = g.shake > 0 ? Math.sin(t * 90) * 2 : 0; ctx.save(); ctx.translate(sh, 0);
      ctx.fillStyle = '#7a7466'; ctx.strokeStyle = '#2a261c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(160, 78, 52, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8f8a78'; ctx.beginPath(); ctx.arc(160, 78, 44, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(160, 78); ctx.rotate(g.cur * 6); ctx.strokeStyle = '#d4b24a'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -28); ctx.stroke(); ctx.fillStyle = '#d4b24a'; ctx.beginPath(); ctx.arc(0, -30, 3, 0, TAU); ctx.fill(); ctx.rotate(Math.PI / 3); } ctx.restore();
      ctx.fillStyle = '#c9a45a'; ctx.beginPath(); ctx.arc(160, 78, 8, 0, TAU); ctx.fill();
      for (let i = 0; i < 5; i++) { ctx.fillStyle = g.lamps[i] === 2 ? '#ffe070' : g.lamps[i] === 1 ? '#7fe0a0' : '#3a3228'; ctx.beginPath(); ctx.arc(118 + i * 21, 30, 4.6, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1a160e'; ctx.lineWidth = 0.8; ctx.stroke(); }
      ctx.restore();
      const x0 = 70, w = 180, y = 150; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 - 3, y - 8, w + 6, 16);
      ctx.fillStyle = '#3a8a52'; ctx.fillRect(x0 + (g.zc - g.zw / 2) * w, y - 6, g.zw * w, 12); ctx.fillStyle = '#6ad38a'; ctx.fillRect(x0 + (g.zc - g.zw * 0.18) * w, y - 6, g.zw * 0.36 * w, 12);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x0 + g.cur * w, y - 9); ctx.lineTo(x0 + g.cur * w - 4, y - 16); ctx.lineTo(x0 + g.cur * w + 4, y - 16); ctx.fill(); ctx.fillRect(x0 + g.cur * w - 1, y - 8, 2, 16);
      for (let i = 0; i < 3; i++) H().text(ctx, 'X', 270 + i * 10, 12.4, 6, i < g.strikes ? '#ff5a5a' : 'rgba(255,255,255,0.25)', 'center');
      g.fb.forEach((f) => H().text(ctx, f.s, 160, 78 - (0.9 - f.t) * 12, 8, f.c, 'center'));
      hudBar(ctx, S, 'Points ' + S.score, undefined);
      for (let i = 0; i < 3; i++) H().text(ctx, 'X', 270 + i * 10, 12.4, 6, i < g.strikes ? '#ff5a5a' : 'rgba(255,255,255,0.25)', 'center');
    },
  };
  
  // --- Glyph Echo
  const PLATES = { U: { x: 160, y: 52 }, L: { x: 104, y: 92 }, R: { x: 216, y: 92 }, D: { x: 160, y: 132 } };
  const GL = { U: '#ffd24a', L: '#5fc8ff', R: '#ff7fa6', D: '#8dff8a' };
  GAMES.ruins = {
    best: (b) => 'length ' + b, text: (S) => 'Remembered ' + S.score + ' glyphs', rank: simpleRank,
    init() { const g = { seq: [], ph: 'lead', tm: 0.9, idx: 0, lit: null, litT: 0, ox: 160, oy: 92, ot: 0, done: false, fb: null }; GAMES.ruins.grow(g); GAMES.ruins.grow(g); return g; },
    grow(g) { g.seq.push('LRUD'[Math.floor(Math.random() * 4)]); },
    update(dt, inp, de, S, api) {
      const g = S.g; g.litT = Math.max(0, g.litT - dt); if (g.litT <= 0) g.lit = null;
      const tx = g.tgt ? PLATES[g.tgt].x * 0.5 + 80 : 160, ty = g.tgt ? PLATES[g.tgt].y * 0.5 + 46 : 92; g.ox += (tx - g.ox) * Math.min(1, dt * 9); g.oy += (ty - g.oy) * Math.min(1, dt * 9); g.ot = Math.max(0, g.ot - dt); if (g.ot <= 0) g.tgt = null;
      if (g.ph === 'lead' || g.ph === 'gap' || g.ph === 'ok') { g.tm -= dt; if (g.tm <= 0) { if (g.ph === 'ok') { GAMES.ruins.grow(g); g.idx = 0; g.ph = 'lead'; g.tm = 0.8; } else if (g.idx < g.seq.length) { g.ph = 'show'; g.tm = 0.5; g.lit = g.seq[g.idx]; g.litT = 0.5; api.sfx('ui'); } else { g.ph = 'input'; g.idx = 0; } } }
      else if (g.ph === 'lead2') { g.tm -= dt; if (g.tm <= 0) g.ph = 'input'; }
      else if (g.ph === 'show') { g.tm -= dt; if (g.tm <= 0) { g.idx++; g.ph = 'gap'; g.tm = 0.22; } }
      else if (g.ph === 'input') {
        for (const d of de) {
          g.lit = d; g.litT = 0.3; g.tgt = d; g.ot = 0.3;
          if (d === g.seq[g.idx]) { g.idx++; api.sfx('collect'); if (g.idx >= g.seq.length) { S.score = g.seq.length; g.fb = 'Yes!'; if (g.seq.length >= 10) { g.ph = 'end'; g.tm = 0.8; } else { g.ph = 'ok'; g.tm = 0.8; g.idx = 99; } } }
          else { g.ph = 'end'; g.tm = 0.8; g.fb = 'Oops!'; api.sfx('hurt'); }
          break;
        }
      } else if (g.ph === 'end') { g.tm -= dt; if (g.tm <= 0) g.done = true; }
    },
    bg(ctx, S, t) { bg(ctx, S, t); ctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) ctx.fillRect(i * 34 + (j % 2) * 17 - 8, j * 32 + 2, 32, 30); ground(ctx, '#3a2c10', 160); },
    idle(ctx, t) { otter(ctx, 160, 92, 1, t, 0, false); },
    draw(ctx, t, S, G) {
      const g = S.g;
      for (const k in PLATES) {
        const p = PLATES[k], on = g.lit === k; ctx.fillStyle = on ? GL[k] : 'rgba(40,30,10,0.85)'; ctx.strokeStyle = on ? '#fff' : GL[k]; ctx.lineWidth = on ? 2 : 1; ctx.beginPath(); ctx.arc(p.x, p.y, 19, 0, TAU); ctx.fill(); ctx.stroke();
        if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = GL[k]; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, TAU); ctx.fill(); ctx.restore(); }
        ctx.strokeStyle = on ? '#3a2a08' : GL[k]; ctx.lineWidth = 1.6; ctx.beginPath();
        if (k === 'U') { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.moveTo(p.x + Math.cos(a) * 5, p.y + Math.sin(a) * 5); ctx.lineTo(p.x + Math.cos(a) * 11, p.y + Math.sin(a) * 11); } ctx.moveTo(p.x + 4, p.y); ctx.arc(p.x, p.y, 4, 0, TAU); }
        else if (k === 'L') { ctx.arc(p.x, p.y, 9, 0.6, TAU - 0.6); ctx.moveTo(p.x + 3, p.y); ctx.arc(p.x + 3, p.y, 5, 0.4, TAU - 0.4); }
        else if (k === 'R') { for (let r = 0; r < 2; r++) { ctx.moveTo(p.x - 11, p.y - 3 + r * 7); for (let i = 0; i <= 4; i++) ctx.lineTo(p.x - 11 + i * 5.5, p.y - 3 + r * 7 + (i % 2 ? -3 : 3)); } }
        else { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU * 2 / 5; ctx.lineTo(p.x + Math.cos(a) * 11, p.y + Math.sin(a) * 11); } ctx.closePath(); }
        ctx.stroke();
      }
      otter(ctx, g.ox, g.oy, g.tgt === 'L' ? -1 : 1, t, 0, g.ot > 0, t * 8);
      const msg = g.ph === 'input' ? 'Your turn! Swim to the glyphs' : g.ph === 'end' ? (g.fb || '') : g.ph === 'ok' ? 'Yes! Longer now...' : 'Watch the glyphs...';
      H().text(ctx, msg, 160, 27, 6, '#fff4cf', 'center');
      for (let i = 0; i < 10; i++) { ctx.fillStyle = i < g.seq.length - (g.ph === 'input' || g.ph === 'show' || g.ph === 'gap' || g.ph === 'lead' ? 1 : 0) ? '#ffd24a' : 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.arc(120 + i * 8.4, 155, 2.4, 0, TAU); ctx.fill(); }
      hudBar(ctx, S, 'Longest: ' + S.score, undefined);
    },
  };

  // --- Snowball Gallery
  const HOLES = [50, 105, 160, 215, 270];
  GAMES.glacier = {
    best: (b) => b + ' pts', text: (S) => S.score + ' points', rank: simpleRank,
    init() { return { time: 40, done: false, cx: 160, cy: 70, cd: 0, tg: [], sp: 0.8, fl: [], ball: null, splat: [], hold: 0 }; },
    update(dt, inp, de, S, api) {
      const g = S.g; g.time -= dt; if (g.time <= 0) { g.done = true; return; }
      g.cx = clamp(g.cx + inp.x * 125 * dt, 10, 310); g.cy = clamp(g.cy + inp.y * 125 * dt, 30, 128); g.cd -= dt;
      g.sp -= dt; if (g.sp <= 0 && g.tg.length < 3) { g.sp = rnd(0.6, 1.1); const free = HOLES.map((x, i) => i).filter((i) => !g.tg.some((q) => q.h === i)); if (free.length) { const r = Math.random(), h = free[Math.floor(Math.random() * free.length)]; g.tg.push({ h, ty: r < 0.15 ? 'gold' : r < 0.3 ? 'pup' : 'pen', t: 0, life: r < 0.15 ? 1.3 : 2.1, dead: 0 }); } }
      for (const q of g.tg) { q.t += dt; if (q.dead) q.dead += dt; } g.tg = g.tg.filter((q) => q.t < q.life + 0.5 && q.dead < 0.4);
      g.fl.forEach((f) => { f.t -= dt; f.y -= 16 * dt; }); g.fl = g.fl.filter((f) => f.t > 0); g.splat.forEach((s) => { s.t -= dt; }); g.splat = g.splat.filter((s) => s.t > 0); if (g.ball) { g.ball.t += dt / 0.13; if (g.ball.t >= 1) g.ball = null; }
      if (inp.actionPressed && g.cd <= 0) {
        g.cd = 0.32; g.ball = { t: 0, x: g.cx, y: g.cy }; api.sfx('whoosh'); let hit = null;
        for (const q of g.tg) { if (q.dead) continue; const rise = Math.min(1, q.t / 0.25) * (q.t > q.life ? Math.max(0, 1 - (q.t - q.life) / 0.5) : 1), ty = 128 - rise * 34; if (rise > 0.5 && Math.hypot(g.cx - HOLES[q.h], g.cy - (ty - 6)) < 14) hit = q; }
        g.splat.push({ t: 0.4, x: g.cx, y: g.cy });
        if (hit) { hit.dead = 0.001; const v = hit.ty === 'gold' ? 3 : hit.ty === 'pup' ? -2 : 1; S.score = Math.max(0, S.score + v); g.fl.push({ t: 0.9, x: HOLES[hit.h], y: 90, s: v > 0 ? '+' + v : '' + v, c: v > 0 ? '#ffe070' : '#ff9a9a' }); api.sfx(v > 0 ? 'collect' : 'hurt'); }
      }
    },
    bg(ctx, S, t) {
      bg(ctx, S, t); ctx.fillStyle = 'rgba(210,240,255,0.16)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(i * 54 - 20, 0); ctx.lineTo(i * 54 + 6, 0); ctx.lineTo(i * 54 - 8, 40 + (i % 3) * 14); ctx.fill(); }
    },
    idle(ctx, t) {},
    draw(ctx, t, S, G) {
      const g = S.g;
      for (const q of g.tg) {
        const rise = Math.min(1, q.t / 0.25) * (q.t > q.life ? Math.max(0, 1 - (q.t - q.life) / 0.5) : 1) * (q.dead ? clamp(1 - q.dead / 0.3, 0, 1) : 1), x = HOLES[q.h], y = 128 - rise * 34;
        ctx.save(); ctx.translate(x, y);
        if (q.ty === 'pup') { ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#d8b48a'; ctx.beginPath(); ctx.ellipse(0, 3, 6, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(-4, -3, 1.8, 1.8); ctx.fillRect(2, -3, 1.8, 1.8); ctx.fillStyle = '#3a2010'; ctx.beginPath(); ctx.ellipse(0, 0.5, 2, 1.4, 0, 0, TAU); ctx.fill(); }
        else { const gold = q.ty === 'gold'; ctx.fillStyle = gold ? '#d8a81c' : '#1c2a3a'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 13, 0, 0, TAU); ctx.fill(); ctx.fillStyle = gold ? '#fff0a0' : '#f4f8ff'; ctx.beginPath(); ctx.ellipse(0, 2, 6, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.moveTo(-2.4, -5); ctx.lineTo(2.4, -5); ctx.lineTo(0, -1.6); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(-4.6, -8, 1.8, 1.8); ctx.fillRect(2.8, -8, 1.8, 1.8); if (gold) { ctx.fillStyle = 'rgba(255,255,200,' + (0.5 + 0.4 * Math.sin(t * 10)) + ')'; ctx.beginPath(); ctx.arc(8, -10, 2, 0, TAU); ctx.fill(); } }
        ctx.restore();
      }
      ctx.fillStyle = '#eef6ff'; ctx.strokeStyle = '#9ac4e0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 162); ctx.lineTo(0, 130); HOLES.forEach((x, i) => { ctx.quadraticCurveTo(x - 27, 121, x - 20, 131); ctx.quadraticCurveTo(x, 138, x + 20, 131); }); ctx.quadraticCurveTo(320, 121, 320, 130); ctx.lineTo(320, 162); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dcecf8'; ctx.fillRect(0, 140, VW, 22);
      g.splat.forEach((s) => { ctx.fillStyle = 'rgba(255,255,255,' + s.t * 2 + ')'; for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * (6 - s.t * 8), s.y + Math.sin(a) * (6 - s.t * 8), 1.6, 0, TAU); ctx.fill(); } });
      if (g.ball) { const b = g.ball, bx = 160 + (b.x - 160) * b.t, by = 156 + (b.y - 156) * b.t - Math.sin(b.t * Math.PI) * 10; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 3 - b.t, 0, TAU); ctx.fill(); }
      otter(ctx, 160, 146, 1, t, -1.1, false, t * 2);
      ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(g.cx, g.cy, 7, 0, TAU); ctx.moveTo(g.cx - 11, g.cy); ctx.lineTo(g.cx - 4, g.cy); ctx.moveTo(g.cx + 4, g.cy); ctx.lineTo(g.cx + 11, g.cy); ctx.moveTo(g.cx, g.cy - 11); ctx.lineTo(g.cx, g.cy - 4); ctx.moveTo(g.cx, g.cy + 4); ctx.lineTo(g.cx, g.cy + 11); ctx.stroke();
      g.fl.forEach((f) => H().text(ctx, f.s, f.x, f.y, 7, f.c, 'center'));
      hudBar(ctx, S, 'Points ' + S.score, g.time, 40);
    },
  };
  Z.GAMES = GAMES;
  Z.GAMES.reef.rank = GAMES.reef.rank; Z.DEFS.forEach((d) => { d.__g = GAMES[d.id]; });
})();
