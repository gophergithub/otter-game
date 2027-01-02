// Wild lands (v0.25): two special land areas sit on top of cave areas. Slide Mountain is a quasi-3D ramp slide
// (Mario 64 style): stay on the ramp, grab coins, hop over bumpers and gaps. Deep Forest (forest.js) is a top-down
// sword adventure. Both are entered through the land system (room ids 'l:slide' and 'l:forest').
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const TAU = Math.PI * 2;
  const { VW, VH } = OG.C;
  const Wd = (OG.wilds = {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rngS = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const H = () => OG.hud._h;
  Wd.games = {};
  Wd.S = null;
  Wd.st = { slide: {}, forest: {} };
  Wd.dump = () => Wd.st;
  Wd.load = (d) => { if (!d) return; for (const k of ['slide', 'forest']) { const o = {}; for (const i in (d[k] || {})) { const v = d[k][i]; if (typeof v === 'number' || typeof v === 'boolean') o[i] = v; } Wd.st[k] = o; } };
  Wd.begin = (id) => { const g = Wd.games[id]; Wd.S = g ? g.make() : null; if (Wd.S) Wd.S.g = id; };
  Wd.update = (dt, inp, G, api) => { const S = Wd.S; if (S) Wd.games[S.g].update(S, dt, inp, G, api); };
  Wd.room = (ctx, t, G) => { const S = Wd.S; if (S) Wd.games[S.g].room(S, ctx, t, G); };
  Wd.add = (id, n) => { const L = OG.lodge, a = Math.min(n, 24 - L.mats[id]); if (a > 0) L.mats[id] += a; return a; };
  Wd.matName = (id) => OG.lodge.MATS.find((m) => m.id === id).name;
  const CD = 15 * 60000;   // prize cooldown, minutes of play
  Wd.prizeIn = (st) => (st.l === undefined ? 0 : Math.max(0, CD - (OG.playMs - st.l)));
  Wd.bar = (ctx, G, title, right) => {
    const h = H(); h.panel(ctx, 6, 5, 200, 14); h.text(ctx, title, 14, 12.4, 5.6, '#fff4cf', 'left');
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(110, 9, 90, 6); ctx.fillStyle = G.belly < 0.2 ? '#ff8a6a' : '#7fe0a0'; ctx.fillRect(110, 9, 90 * clamp(G.belly, 0, 1), 6);
    h.text(ctx, 'Belly', 105, 12.4, 4.4, '#bfe8ff', 'right'); h.text(ctx, right || 'Shells ' + G.shells, VW - 10, 12.4, 5.2, '#fff', 'right');
  };
  Wd.strip = (ctx, G, items) => {   // items: [glyphName, label, x]
    const h = H(); h.panel(ctx, 6, 163, VW - 12, 14);
    for (const [g, label, x] of items) { const w = OG.glyphW(G.device, g, 0.9); OG.drawGlyph(ctx, x + w / 2, 170, G.device, g, 0.9); h.text(ctx, label, x + 2 + w, 170.4, 4.8, '#fff', 'left'); }
  };
  const mmss = (ms) => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); };
  Wd.mmss = mmss;

  // =====================================================================================================
  // SLIDE MOUNTAIN
  // =====================================================================================================
  const N = 340, HY = 62, K = 216, WPX = 170, DP = 2;
  const track = () => {
    const r = rngS(4242), curve = new Array(N + 80).fill(0), gap = new Array(N + 80).fill(0), items = [];
    let i = 24, zs = 0;
    const coin = (z, lat, v) => { items.push({ t: v > 1 ? 'star' : 'coin', z, lat, v, got: false }); };
    while (i < N - 26) {
      const len = 16 + Math.floor(r() * 16), q = r(), prog = i / N;
      let lane = (j) => Math.sin((i + j) * 0.09) * 0.55;
      if (q < 0.4) {   // a bend: stronger later on
        const a = (r() < 0.5 ? -1 : 1) * (0.22 + r() * 0.2 + prog * 0.25);
        for (let j = 0; j < len; j++) curve[i + j] = a * Math.sin(Math.PI * j / len);
        lane = (j) => clamp(Math.sin(Math.PI * j / len) * a * -1.1 + Math.sin(j * 0.3) * 0.25, -0.8, 0.8);
      } else if (q < 0.62) {   // half of the ramp is missing
        const side = r() < 0.5 ? -1 : 1;
        for (let j = 2; j < len - 2; j++) gap[i + j] = side;
        lane = () => -side * 0.5;
      } else if (q < 0.84) {   // bumpers to hop or dodge
        for (let j = 3; j < len - 2; j += 5 + Math.floor(r() * 3)) items.push({ t: 'bump', z: i + j, lat: (r() * 1.4 - 0.7), got: false });
      } else {   // a speed pad
        items.push({ t: 'pad', z: i + 3, lat: r() * 0.8 - 0.4, got: false });
      }
      for (let j = 2; j < len - 1; j += 2) if (!items.some((it) => it.t === 'bump' && Math.abs(it.z - (i + j)) < 2 && Math.abs(it.lat - lane(j)) < 0.4)) coin(i + j, lane(j), 1);
      if (r() < 0.55) coin(i + Math.floor(len / 2) + 1, lane(Math.floor(len / 2) + 1), 5);
      i += len + 5;
    }
    // a rest of straight ramp at the very end, then the finish
    let total = 0; items.forEach((it) => { if (it.t === 'coin' || it.t === 'star') total += it.v; });
    return { curve, gap, items, total };
  };
  const SL = (Wd.games.slide = {});
  SL.make = () => ({ mode: 'lobby', tk: track(), pz: 0, lat: 0, vlat: 0, cam: 0, v: 0, air: 0, stun: 0, padT: 0, fall: 0, coin: 0, cnt: 0, t: 0, cd: 0, res: null, bg: 0, fl: [], leaving: false, edge: 0 });
  const SLRANKS = [0, 0.3, 0.55, 0.78];   // fractions of all coin value
  const rankOf = (S) => { const f = S.coin / S.tk.total; return f >= SLRANKS[3] ? 3 : f >= SLRANKS[2] ? 2 : f >= SLRANKS[1] ? 1 : 0; };
  const MEDAL = ['No medal', 'Bronze', 'Silver', 'Gold'], MCOL = ['#8a98a8', '#d59a5a', '#dfe6ee', '#ffd24a'];
  const span = (S, z) => { const g = S.tk.gap[clamp(Math.floor(z), 0, N + 79)]; return g === 0 ? [-1, 1] : g < 0 ? [0.06, 1] : [-1, -0.06]; };
  const flt = (S, s, c) => S.fl.push({ s, c, t: 1 });
  function start(S) { const tk = track(); Object.assign(S, { mode: 'intro', tk, pz: 0, lat: 0, vlat: 0, cam: 0, v: 0, air: 0, stun: 0, padT: 0, fall: 0, coin: 0, cnt: 0, t: 0, cd: 2.4, res: null, fl: [], edge: 0 }); }
  function finish(S, G, api, fell) {
    const st = Wd.st.slide; let rk = rankOf(S); if (fell) rk = Math.min(rk, 1);
    const r = { fell, rank: rk, coin: S.coin, pct: Math.min(100, Math.round(S.pz / (N - 2) * 100)), prize: null };
    st.n = (st.n || 0) + 1; if (S.coin > (st.b || 0)) st.b = S.coin; if (rk > (st.r || 0)) st.r = rk;
    if (rk >= 1 && Wd.prizeIn(st) === 0) {
      st.l = OG.playMs; const sh = [0, 12, 26, 48][rk]; G.shells += sh; const got = ['+' + sh + ' shells'];
      const mats = [[], ['timber'], ['amber', 'moss'], ['amber', 'amber', 'pearl']][rk];
      mats.forEach((m) => { if (Wd.add(m, 1)) got.push('+1 ' + Wd.matName(m)); });
      r.prize = got.join(', '); api.sfx('chest');
    }
    if (rk === 3 && !fell) { api.sfx('perfect'); OG.input.rumble(0.3, 0.6, 200); }
    S.res = r; S.mode = 'result'; api.save();
  }
  SL.update = (S, dt, inp, G, api) => {
    S.t += dt; G.rnear = null; G.actDim = false; G.throwLabel = 'Leave'; G.actLabel = S.mode === 'run' ? 'Hop' : 'Go';
    S.fl.forEach((f) => { f.t -= dt; }); S.fl = S.fl.filter((f) => f.t > 0);
    const wantLeave = inp.throwPressed; inp.throwPressed = false;
    if (S.mode === 'lobby' || S.mode === 'result') {
      if (wantLeave && !S.leaving) { S.leaving = true; OG.rooms.leave(); return; }
      if (inp.actionPressed) { inp.actionPressed = false; api.sfx('ui'); start(S); }
      S.bg += dt * 2; return;
    }
    if (S.mode === 'intro') { S.cd -= dt; S.bg += dt * 2; if (wantLeave) { S.mode = 'lobby'; return; } if (S.cd <= 0) { S.mode = 'run'; api.sfx('whoosh'); } return; }
    // ----- run -----
    if (wantLeave) { finish(S, G, api, true); return; }
    inp.actionPressed && (inp.actionPressed = false, S.air <= 0 && S.fall <= 0 && (S.air = 0.62, api.sfx('air')));
    if (S.air > 0) S.air -= dt; if (S.stun > 0) S.stun -= dt; if (S.padT > 0) S.padT -= dt;
    const seg = clamp(Math.floor(S.pz), 0, N + 79), prog = S.pz / N;
    let v = 6.2 + 2.2 * prog; if (inp.boost) v *= 1.32; if (S.padT > 0) v *= 1.5; if (S.stun > 0) v *= 0.55;
    if (S.fall > 0) { S.fall += dt; S.lat += S.vlat * dt; S.v *= 0.98; S.pz += S.v * dt * 0.5; if (S.fall > 1.3) finish(S, G, api, true); return; }
    S.v = v; S.pz += v * dt;
    const steer = clamp(inp.x, -1, 1); S.vlat += (steer * 1.9 - S.vlat) * Math.min(1, dt * 7);
    S.lat += (S.vlat - S.tk.curve[seg] * v * 0.22) * dt;
    S.cam += (S.lat * 0.55 - S.cam) * Math.min(1, dt * 5); S.bg -= S.tk.curve[seg] * v * dt * 0.6;
    // off the ramp? (a little grace, and a hop clears gaps)
    const [a, b] = span(S, S.pz);
    if (S.air <= 0 && (S.lat < a - 0.06 || S.lat > b + 0.06)) { S.edge += dt; if (S.edge > 0.14) { S.fall = 0.001; S.vlat = S.lat < 0 ? -1.4 : 1.4; api.sfx('hurt'); OG.input.rumble(0.3, 0.5, 160); } } else S.edge = Math.max(0, S.edge - dt * 2);
    for (const it of S.tk.items) {
      if (it.got || Math.abs(it.z - S.pz) > 0.5 || Math.abs(it.lat - S.lat) > (it.t === 'bump' ? 0.2 : 0.26)) continue;
      if (it.t === 'coin' || it.t === 'star') { it.got = true; S.coin += it.v; S.cnt++; flt(S, '+' + it.v, it.t === 'star' ? '#9ae0ff' : '#ffe070'); api.sfx(it.t === 'star' ? 'sparkle' : 'clink'); }
      else if (it.t === 'pad') { it.got = true; S.padT = 1.6; api.sfx('whoosh'); flt(S, 'Boost!', '#ffe9a0'); }
      else if (it.t === 'bump' && S.air <= 0) { it.got = true; S.stun = 0.8; S.vlat += (S.lat > it.lat ? 1 : -1) * 1.6; api.sfx('thunk'); OG.input.rumble(0.25, 0.4, 120); flt(S, 'Oof!', '#ffb0a0'); }
    }
    if (S.pz >= N - 2) finish(S, G, api, false);
  };
  // ---- drawing ----
  const sOf = (d) => 1 / (d + 0.45), yOf = (d) => HY + K * sOf(d);
  SL.room = (S, ctx, t, G) => {
    const h = H();
    const g = ctx.createLinearGradient(0, 0, 0, HY + 2); g.addColorStop(0, '#4aa8ff'); g.addColorStop(1, '#cfeaff'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    // far peaks (they drift sideways as the ramp bends)
    const sh = S.bg * 14;
    ctx.fillStyle = '#b4cde4'; ctx.beginPath(); ctx.moveTo(0, HY + 1); for (let x = 0; x <= VW + 8; x += 8) ctx.lineTo(x, HY - 20 - Math.abs(Math.sin((x + sh) * 0.02)) * 22 - Math.sin((x + sh) * 0.07) * 4); ctx.lineTo(VW, HY + 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eaf4ff'; ctx.beginPath(); ctx.moveTo(0, HY + 1); for (let x = 0; x <= VW + 8; x += 8) ctx.lineTo(x, HY - 8 - Math.abs(Math.sin((x + sh * 1.7) * 0.03 + 1)) * 12); ctx.lineTo(VW, HY + 1); ctx.closePath(); ctx.fill();
    // a sea of cloud below the ramp, streaks rush toward us
    const cg = ctx.createLinearGradient(0, HY, 0, VH); cg.addColorStop(0, '#dff0ff'); cg.addColorStop(1, '#7fb4e8'); ctx.fillStyle = cg; ctx.fillRect(0, HY, VW, VH - HY);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 16; i++) { const d = ((i * 3.7 - S.pz * 0.9 - t * 1.5) % 56 + 56) % 56, y = yOf(d), sx = ((i * 97) % 340) - 10 + sh * 0.2; if (y < HY + 1) continue; const w = 140 * sOf(d); ctx.beginPath(); ctx.ellipse(((sx % (VW + 120)) + VW + 120) % (VW + 120) - 60, y, w, w * 0.22, 0, 0, TAU); ctx.fill(); }
    // the ramp, built from the near end outward so each strip can be drawn far-to-near
    const run = S.mode === 'run' || S.mode === 'result' || S.mode === 'intro', camz = S.pz - DP, ds = [], xs = [];
    let x = 0, ddx = 0, d = 0.05;
    while (d < 58) { const sg = clamp(Math.floor(camz + d), 0, N + 79); const st = Math.max(0.18, d * 0.06); ddx += S.tk.curve[sg] * 0.006 * st; x += ddx * st; ds.push(d); xs.push(x); d += st; }
    const cxAt = (i) => 160 + (xs[i] - S.cam) * WPX * sOf(ds[i]);
    for (let i = ds.length - 2; i >= 0; i--) {
      const z = camz + ds[i]; if (z < 0 || z > N) continue;
      const sg = Math.floor(z), [a, b] = span(S, z), y0 = yOf(ds[i + 1]), y1 = yOf(ds[i]), s0 = sOf(ds[i + 1]), s1 = sOf(ds[i]);
      const c0 = cxAt(i + 1), c1 = cxAt(i), stripe = sg % 2 === 0, fin = sg >= N - 7;
      const q = (l, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(c0 + l * WPX * s0, y0); ctx.lineTo(c0 + r * WPX * s0, y0); ctx.lineTo(c1 + r * WPX * s1, y1 + 0.6); ctx.lineTo(c1 + l * WPX * s1, y1 + 0.6); ctx.closePath(); ctx.fill(); };
      q(a, b, fin ? (stripe ? '#ffffff' : '#222') : stripe ? '#58c8ff' : '#7bd9ff');
      if (!fin) { q(a, a + 0.07, stripe ? '#ff5a6a' : '#fff'); q(b - 0.07, b, stripe ? '#ff5a6a' : '#fff'); if (sg % 6 < 2 && a < -0.9 && b > 0.9) q(-0.02, 0.02, 'rgba(255,255,255,0.7)'); }
      if (a > -0.9) q(a - 0.05, a, '#2a6aa0'); if (b < 0.9) q(b, b + 0.05, '#2a6aa0');
    }
    // items, far to near
    const vis = S.tk.items.filter((it) => !it.got && it.z - camz > 0.6 && it.z - camz < 56).sort((p, q) => q.z - p.z);
    const cAt = (dd) => { let i = 0; while (i < ds.length - 2 && ds[i + 1] < dd) i++; const u = clamp((dd - ds[i]) / (ds[i + 1] - ds[i] || 1), 0, 1); return 160 + ((xs[i] + (xs[i + 1] - xs[i]) * u) - S.cam) * WPX * sOf(dd); };
    for (const it of vis) {
      const dd = it.z - camz, s = sOf(dd), y = yOf(dd), px = cAt(dd) + it.lat * WPX * s, r = Math.max(1.2, 0.09 * WPX * s);
      if (it.t === 'coin' || it.t === 'star') {
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(px, y, r, r * 0.35, 0, 0, TAU); ctx.fill();
        const sq = Math.abs(Math.cos(t * 4 + it.z)); ctx.fillStyle = it.t === 'star' ? '#9ae0ff' : '#ffd24a'; ctx.strokeStyle = it.t === 'star' ? '#3a8ad0' : '#b07a10'; ctx.lineWidth = Math.max(0.4, r * 0.18);
        if (it.t === 'star') { ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = (k % 2 ? 0.55 : 1.25) * r * 1.3, an = -Math.PI / 2 + k * TAU / 10; ctx.lineTo(px + Math.cos(an) * rr, y - r * 1.4 + Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
        else { ctx.beginPath(); ctx.ellipse(px, y - r * 1.3, Math.max(0.5, r * sq), r, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      } else if (it.t === 'bump') {
        ctx.fillStyle = '#6a5a6a'; ctx.strokeStyle = '#3a2f3a'; ctx.lineWidth = Math.max(0.4, r * 0.15); ctx.beginPath(); ctx.ellipse(px, y - r * 0.9, r * 1.5, r * 1.2, 0, Math.PI, 0); ctx.lineTo(px + r * 1.5, y); ctx.lineTo(px - r * 1.5, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff7a6a'; ctx.beginPath(); ctx.arc(px, y - r * 1.2, r * 0.35, 0, TAU); ctx.fill();
      } else if (it.t === 'pad') {
        ctx.fillStyle = '#ffd24a'; for (let k = 0; k < 3; k++) { const yy = y - k * r * 0.7; ctx.beginPath(); ctx.moveTo(px - r * 1.6, yy); ctx.lineTo(px, yy - r * 0.9); ctx.lineTo(px + r * 1.6, yy); ctx.lineTo(px + r * 1.6, yy + r * 0.3); ctx.lineTo(px, yy - r * 0.6); ctx.lineTo(px - r * 1.6, yy + r * 0.3); ctx.closePath(); ctx.fill(); }
      }
    }
    // the otter, seen from behind, sliding on its belly
    if (S.mode !== 'lobby') {
      const s = sOf(DP), fall = S.fall > 0 ? S.fall : 0, px = cAt(DP) + S.lat * WPX * s + (S.fall > 0 ? S.vlat * 6 * fall : 0), hop = S.air > 0 ? Math.sin(Math.PI * (1 - S.air / 0.62)) * 24 : 0;
      const py = yOf(DP) - 6 + fall * fall * 70 - hop, sc = 0.95 * (1 - Math.min(0.5, fall * 0.35)), lean = clamp(S.vlat * 0.18, -0.35, 0.35) + fall * 1.2 * (S.vlat < 0 ? -1 : 1);
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(px, yOf(DP) - 1 + fall * 8, 13 * sc * (1 - hop / 60), 3.6, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(px, py); ctx.rotate(lean); ctx.scale(sc, sc);
      if (S.stun > 0 && Math.floor(t * 14) % 2) ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#5a3c22'; ctx.beginPath(); ctx.moveTo(-3, 6); ctx.quadraticCurveTo(0, 20, 3, 6); ctx.lineTo(1.6, 6); ctx.lineTo(0, 16 + Math.sin(t * 9) * 2); ctx.lineTo(-1.6, 6); ctx.closePath(); ctx.fill();   // tail trailing behind
      ctx.fillStyle = '#7a5232'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 8.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c79a6a'; ctx.beginPath(); ctx.ellipse(0, -1, 7, 5.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a5232'; ctx.beginPath(); ctx.arc(0, -8, 6.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(-4.6, -12.4, 2, 0, TAU); ctx.arc(4.6, -12.4, 2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(0, -10, 1.6, 0, TAU); ctx.fill();   // tiny flying scarf knot
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-5 - Math.sin(t * 12) * 2, -7); ctx.moveTo(0, -10); ctx.lineTo(5 + Math.sin(t * 12 + 1) * 2, -6); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1;
    }
    if (S.padT > 0) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.6; for (let i = 0; i < 12; i++) { const a = (i * 53 + t * 260) % 320, b2 = (i * 37 + t * 200) % 120; ctx.beginPath(); ctx.moveTo(a, 60 + b2); ctx.lineTo(a + (a < 160 ? -8 : 8), 60 + b2 + 4); ctx.stroke(); } }
    S.fl.forEach((f, i) => h.text(ctx, f.s, 160, 80 - (1 - f.t) * 16 - i * 4, 6.2, f.c, 'center'));
    // top bar and bottom strip
    Wd.bar(ctx, G, 'Slide Mountain', S.mode === 'run' || S.mode === 'intro' ? 'Coins ' + S.coin : 'Shells ' + G.shells); OG.lodge.hud(ctx, G, t);
    if (S.mode === 'run') { const pr = clamp(S.pz / (N - 2), 0, 1); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(250, 22, 60, 4); ctx.fillStyle = '#7fe0a0'; ctx.fillRect(250, 22, 60 * pr, 4); }
    if (S.mode === 'intro') { const n = Math.ceil(S.cd); h.text(ctx, n > 1 ? String(n - 1) : 'GO!', 160, 100, 22, '#fff', 'center'); h.text(ctx, 'Steer with the stick. Hop with A!', 160, 120, 6, '#dff3ff', 'center'); }
    const st = Wd.st.slide;
    if (S.mode === 'lobby' || S.mode === 'result') {
      ctx.fillStyle = 'rgba(3,18,40,0.5)'; ctx.fillRect(0, 0, VW, VH);
      const rs = S.res, ph = rs ? 112 : 104; h.panel(ctx, 60, 26, 200, ph);
      h.text(ctx, rs ? (rs.fell ? 'Tumbled off at ' + rs.pct + '%' : 'You made it down!') : 'Slide Mountain', 160, 38, 9, '#fff4cf', 'center');
      if (!rs) {
        ['Slide down the long ramp and stay on it!', 'Stick: steer. A: hop over bumpers and gaps. Boost: go faster.', 'Grab coins and blue stars. Bends push you outward.'].forEach((s, i) => h.text(ctx, s, 160, 52 + i * 9, 5, '#cfeaff', 'center'));
        h.text(ctx, 'Best: ' + (st.b || 0) + ' coins   Medal: ' + MEDAL[st.r || 0], 160, 86, 5.6, MCOL[st.r || 0], 'center');
      } else {
        h.text(ctx, 'Coins ' + rs.coin + ' of ' + S.tk.total, 160, 54, 7, '#ffe070', 'center');
        h.text(ctx, MEDAL[rs.rank], 160, 70, 10, MCOL[rs.rank], 'center');
        if (rs.fell && rs.rank > 0) h.text(ctx, 'Finish the slide for Silver or Gold', 160, 83, 4.6, '#cfeaff', 'center');
        h.text(ctx, rs.prize ? 'Prize: ' + rs.prize : rs.rank ? 'Prize already collected, try again later' : 'Collect more coins for a medal', 160, 96, 5.2, rs.prize ? '#dfffe0' : '#cfeaff', 'center');
      }
      const pin = Wd.prizeIn(st);
      h.text(ctx, pin ? 'Next prize in ' + mmss(pin) + ' (practice is free)' : 'Prize chest ready!', 160, rs ? 112 : 102, 5, pin ? '#a9d4f5' : '#dfffe0', 'center');
      h.text(ctx, 'Medals: Bronze 30%, Silver 55%, Gold 78% of the coins', 160, rs ? 124 : 114, 4.4, '#a9d4f5', 'center');
    }
    Wd.strip(ctx, G, S.mode === 'run' ? [['action', 'Hop', 14], ['throw', 'Give up', 120]] : [['action', S.mode === 'result' ? 'Slide again' : 'Start', 14], ['throw', 'Back to the beach', 120]]);
  };
})();
