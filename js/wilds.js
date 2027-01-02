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
  const N = 440, HY0 = 62, K = 216, WPX = 170, DP = 2, GF = 1.45;
  const LOOPS = [118, 236, 352];
  const track = () => {
    const r = rngS(4242), L = N + 90, curve = new Array(L).fill(0), gap = new Array(L).fill(0), grade = new Array(L).fill(-0.012), loop = new Array(L).fill(-1), items = [], loops = [], LP = LOOPS.slice();
    let i = 22;
    const coin = (z, lat, v, extra) => { items.push(Object.assign({ t: v > 1 ? 'star' : 'coin', z, lat, v, got: false }, extra || {})); };
    while (i < N - 30) {
      let len = 16 + Math.floor(r() * 14), q = r(); const prog = i / N;
      let lane = (j) => Math.sin((i + j) * 0.09) * 0.55, kind = 'flat';
      if (LP.length && i >= LP[0]) {   // a full vertical loop: the view rolls a whole turn
        LP.shift(); len = 26; kind = 'loop'; loops.push(i);
        for (let j = 0; j < len; j++) { loop[i + j] = j / len; grade[i + j] = -0.02; }
        lane = (j) => Math.sin((j / len) * TAU) * 0.55;
        for (let j = 1; j < len; j++) coin(i + j, lane(j), j === Math.floor(len / 2) ? 5 : 1);
        i += len + 8; continue;
      }
      if (q < 0.2) {   // a bend, sharper later on
        const a = (r() < 0.5 ? -1 : 1) * (0.22 + r() * 0.2 + prog * 0.25);
        for (let j = 0; j < len; j++) curve[i + j] = a * Math.sin(Math.PI * j / len);
        lane = (j) => clamp(Math.sin(Math.PI * j / len) * a * -1.1 + Math.sin(j * 0.3) * 0.25, -0.8, 0.8);
      } else if (q < 0.32) {   // half of the ramp is missing
        const side = r() < 0.5 ? -1 : 1; for (let j = 2; j < len - 2; j++) gap[i + j] = side; lane = () => -side * 0.5;
      } else if (q < 0.44) {   // bumpers to hop or dodge
        for (let j = 3; j < len - 2; j += 5 + Math.floor(r() * 3)) items.push({ t: 'bump', z: i + j, lat: (r() * 1.4 - 0.7), got: false });
      } else if (q < 0.5) {   // a speed pad
        items.push({ t: 'pad', z: i + 3, lat: r() * 0.8 - 0.4, got: false });
      } else if (q < 0.66) {   // a steep drop: the slide tips over and you pick up a lot of speed
        len = 30; kind = 'drop';
        for (let j = 0; j < len; j++) { const u = j / len; grade[i + j] = -0.012 - 0.085 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.1)), 1.5); }
        for (let j = len; j < len + 8; j++) grade[i + j] = 0.028;   // it flattens out and you slow down again
        lane = (j) => Math.sin(j * 0.22) * 0.6;
      } else if (q < 0.8) {   // rolling hills: speed up, slow down
        len = 34; kind = 'hill';
        for (let j = 0; j < len; j++) grade[i + j] = -0.012 + 0.048 * Math.sin((j / len) * TAU * 1.5);
        lane = (j) => Math.sin(j * 0.2) * 0.6;
      } else if (q < 0.92 && prog > 0.12) {   // a launch ramp and a chasm in the ramp: jump it!
        len = 32; kind = 'jump';
        for (let j = 0; j < 14; j++) grade[i + j] = -0.03;
        items.push({ t: 'ramp', z: i + 14, lat: 0, got: false });
        for (let j = 16; j < 22; j++) gap[i + j] = 2;
        for (let j = 16; j < 22; j += 2) coin(i + j, 0, 1, { air: true, lift: 9 });
        lane = (j) => (j < 13 ? Math.sin(j * 0.3) * 0.4 : 0);
        for (let j = 2; j < 13; j += 2) coin(i + j, lane(j), 1);
        for (let j = 24; j < len; j += 2) coin(i + j, 0, 1);
        coin(i + 18, 0, 5, { air: true, lift: 12 });
        i += len + 5; continue;
      }
      for (let j = 2; j < len - 1; j += 2) if (!items.some((it) => it.t === 'bump' && Math.abs(it.z - (i + j)) < 2 && Math.abs(it.lat - lane(j)) < 0.4)) coin(i + j, lane(j), 1);
      if (r() < 0.55) coin(i + Math.floor(len / 2) + 1, lane(Math.floor(len / 2) + 1), 5);
      i += len + 5;
    }
    for (let j = N - 14; j < N + 10; j++) grade[j] = -0.01;
    const elev = new Array(L + 1).fill(0); for (let j = 0; j < L; j++) elev[j + 1] = elev[j] + grade[j];
    let total = 0; items.forEach((it) => { if (it.t === 'coin' || it.t === 'star') total += it.v; });
    return { curve, gap, grade, loop, elev, items, total, loops };
  };
  const SL = (Wd.games.slide = {});
  const fresh = (S, mode) => Object.assign(S, { mode, tk: track(), pz: 0, lat: 0, vlat: 0, cam: 0, v: 0, air: 0, airMax: 0.62, flip: 0, stun: 0, padT: 0, fall: 0, coin: 0, cnt: 0, t: 0, cd: 2.4, res: null, fl: [], edge: 0, pitch: 0, loopSeen: -1, shake: 0, top: 0 });
  SL.make = () => Object.assign(fresh({ bg: 0, leaving: false }, 'lobby'), { cd: 0 });
  const SLRANKS = [0, 0.3, 0.55, 0.78];
  const rankOf = (S) => { const f = S.coin / S.tk.total; return f >= SLRANKS[3] ? 3 : f >= SLRANKS[2] ? 2 : f >= SLRANKS[1] ? 1 : 0; };
  const MEDAL = ['No medal', 'Bronze', 'Silver', 'Gold'], MCOL = ['#8a98a8', '#d59a5a', '#dfe6ee', '#ffd24a'];
  const span = (S, z) => { const g = S.tk.gap[clamp(Math.floor(z), 0, N + 89)]; return g === 0 ? [-1, 1] : g === 2 ? [1, -1] : g < 0 ? [0.06, 1] : [-1, -0.06]; };
  const elevAt = (S, z) => { z = clamp(z, 0, N + 88); const f = Math.floor(z); return S.tk.elev[f] + S.tk.grade[f] * (z - f); };
  const flt = (S, s, c) => S.fl.push({ s, c, t: 1 });
  function start(S) { fresh(S, 'intro'); S.bg = 0; }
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
      S.bg += dt * 2; S.top += (0 - S.top) * Math.min(1, dt * 4); S.flip = 0; return;
    }
    if (S.mode === 'intro') { S.cd -= dt; S.bg += dt * 2; if (wantLeave) { S.mode = 'lobby'; return; } if (S.cd <= 0) { S.mode = 'run'; api.sfx('whoosh'); } return; }
    if (wantLeave) { finish(S, G, api, true); return; }
    if (inp.actionPressed) { inp.actionPressed = false; if (S.air <= 0 && S.fall <= 0) { S.air = S.airMax = 0.62; api.sfx('air'); } }
    if (S.air > 0) S.air -= dt; if (S.stun > 0) S.stun -= dt; if (S.padT > 0) S.padT -= dt; S.shake = Math.max(0, S.shake - dt);
    const seg = clamp(Math.floor(S.pz), 0, N + 89), prog = S.pz / N, gr = S.tk.grade[seg], lp = S.tk.loop[seg];
    // speed depends on the slope: steep drops are fast, climbs slow you down
    let v = (5.6 + 1.8 * prog) * clamp(1 - gr * 9.5, 0.55, 1.95); if (inp.boost) v *= 1.3; if (S.padT > 0) v *= 1.45; if (S.stun > 0) v *= 0.55; if (lp >= 0) v = Math.max(v, 9.2);
    if (S.fall > 0) { S.fall += dt; S.lat += S.vlat * dt; S.v *= 0.98; S.pz += S.v * dt * 0.5; if (S.fall > 1.3) finish(S, G, api, true); return; }
    S.v += (v - S.v) * Math.min(1, dt * 2.6); S.pz += S.v * dt;
    S.pitch += (gr - S.pitch) * Math.min(1, dt * 4);
    // loops: the whole view rolls a full turn
    if (lp >= 0) { S.flip = (lp + (S.pz - Math.floor(S.pz)) / 26) * TAU; if (S.loopSeen !== Math.floor(S.pz / 1000)) { } if (!S.inLoop) { S.inLoop = true; flt(S, 'LOOP!', '#fff4a0'); api.sfx('whoosh'); OG.input.rumble(0.2, 0.5, 400); } }
    else { if (S.inLoop) { S.inLoop = false; api.sfx('perfect'); } S.flip = S.air > 0 && S.airMax > 1 ? S.flip : 0; }
    if (S.air > 0 && S.airMax > 1) S.flip = (1 - S.air / S.airMax) * TAU;
    const steer = clamp(inp.x, -1, 1); S.vlat += (steer * 1.9 - S.vlat) * Math.min(1, dt * 7);
    S.lat += (S.vlat - S.tk.curve[seg] * S.v * 0.22) * dt; S.lat = clamp(S.lat, -1.6, 1.6);
    S.cam += (S.lat * 0.55 - S.cam) * Math.min(1, dt * 5); S.bg -= S.tk.curve[seg] * S.v * dt * 0.6;
    const [a, b] = span(S, S.pz);
    if (S.air <= 0 && (S.lat < a - 0.06 || S.lat > b + 0.06)) { S.edge += dt; if (S.edge > 0.14) { S.fall = 0.001; S.vlat = S.lat < 0 ? -1.4 : 1.4; api.sfx('hurt'); OG.input.rumble(0.3, 0.5, 160); } } else S.edge = Math.max(0, S.edge - dt * 2);
    for (const it of S.tk.items) {
      if (it.got || Math.abs(it.z - S.pz) > 0.55) continue;
      if (it.t === 'ramp') { if (Math.abs(S.lat) < 1.1) { it.got = true; S.air = S.airMax = 1.55; S.shake = 0.3; api.sfx('dash'); flt(S, 'Jump!', '#ffe9a0'); OG.input.rumble(0.3, 0.6, 200); } continue; }
      if (Math.abs(it.lat - S.lat) > (it.t === 'bump' ? 0.2 : 0.26)) continue;
      if ((it.t === 'coin' || it.t === 'star')) { if (it.air && S.air <= 0) continue; it.got = true; S.coin += it.v; S.cnt++; flt(S, '+' + it.v, it.t === 'star' ? '#9ae0ff' : '#ffe070'); api.sfx(it.t === 'star' ? 'sparkle' : 'clink'); }
      else if (it.t === 'pad') { it.got = true; S.padT = 1.6; api.sfx('whoosh'); flt(S, 'Boost!', '#ffe9a0'); }
      else if (it.t === 'bump' && S.air <= 0) { it.got = true; S.stun = 0.8; S.vlat += (S.lat > it.lat ? 1 : -1) * 1.6; api.sfx('thunk'); OG.input.rumble(0.25, 0.4, 120); flt(S, 'Oof!', '#ffb0a0'); }
    }
    if (S.pz >= N - 2) finish(S, G, api, false);
  };
  // ---- drawing ----
  const sOf = (d) => 1 / (d + 0.45);
  SL.room = (S, ctx, t, G) => {
    const h = H(), HY = HY0 + S.pitch * 230 - Math.min(0, 0), camz = S.pz - DP, camE = elevAt(S, camz);
    const yAt = (d) => HY + K * sOf(d) * (1 - (elevAt(S, camz + d) - camE) * GF);
    // the world rolls during loops (drawn rotated around the otter)
    const rot = S.mode === 'run' || S.mode === 'intro' ? S.flip : 0, shx = S.shake > 0 ? (Math.random() - 0.5) * 3 * S.shake * 3 : 0;
    ctx.save(); ctx.translate(160 + shx, 140); ctx.rotate(rot); ctx.scale(1 + (S.inLoop ? 0.06 : 0), 1 + (S.inLoop ? 0.06 : 0)); ctx.translate(-160, -140);
    const X0 = -240, X1 = VW + 240, Y0 = -240, Y1 = VH + 240;
    const g = ctx.createLinearGradient(0, 0, 0, HY + 2); g.addColorStop(0, '#4aa8ff'); g.addColorStop(1, '#cfeaff'); ctx.fillStyle = g; ctx.fillRect(X0, Y0, X1 - X0, HY + 2 - Y0);
    const sh = S.bg * 14;
    ctx.fillStyle = '#b4cde4'; ctx.beginPath(); ctx.moveTo(X0, HY + 1); for (let x = X0; x <= X1 + 8; x += 8) ctx.lineTo(x, HY - 20 - Math.abs(Math.sin((x + sh) * 0.02)) * 22 - Math.sin((x + sh) * 0.07) * 4); ctx.lineTo(X1, HY + 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eaf4ff'; ctx.beginPath(); ctx.moveTo(X0, HY + 1); for (let x = X0; x <= X1 + 8; x += 8) ctx.lineTo(x, HY - 8 - Math.abs(Math.sin((x + sh * 1.7) * 0.03 + 1)) * 12); ctx.lineTo(X1, HY + 1); ctx.closePath(); ctx.fill();
    const cg = ctx.createLinearGradient(0, HY, 0, VH); cg.addColorStop(0, '#dff0ff'); cg.addColorStop(1, '#7fb4e8'); ctx.fillStyle = cg; ctx.fillRect(X0, HY, X1 - X0, Y1 - HY);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 16; i++) { const d = ((i * 3.7 - S.pz * 0.9 - t * 1.5) % 56 + 56) % 56, y = HY + K * sOf(d), sx = ((i * 97) % 340) - 10 + sh * 0.2; if (y < HY + 1) continue; const w = 140 * sOf(d); ctx.beginPath(); ctx.ellipse(((sx % (VW + 120)) + VW + 120) % (VW + 120) - 60, y, w, w * 0.22, 0, 0, TAU); ctx.fill(); }
    // the ramp
    const ds = [], xs = [], ys = [];
    let x = 0, ddx = 0, d = 0.05;
    while (d < 58) { const sg = clamp(Math.floor(camz + d), 0, N + 89), st = Math.max(0.18, d * 0.06); ddx += S.tk.curve[sg] * 0.006 * st; x += ddx * st; ds.push(d); xs.push(x); ys.push(yAt(d)); d += st; }
    const cxAt = (i) => 160 + (xs[i] - S.cam) * WPX * sOf(ds[i]);
    for (let i = ds.length - 2; i >= 0; i--) {
      const z = camz + ds[i]; if (z < 0 || z > N) continue;
      const sg = Math.floor(z), [a, b] = span(S, z), y0 = ys[i + 1], y1 = ys[i], s0 = sOf(ds[i + 1]), s1 = sOf(ds[i]);
      if (y0 > y1 + 0.3) continue;   // hidden behind a crest
      const c0 = cxAt(i + 1), c1 = cxAt(i), stripe = sg % 2 === 0, fin = sg >= N - 7, inLoop = S.tk.loop[sg] >= 0, steep = S.tk.grade[sg] < -0.04;
      const q = (l, r2, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(c0 + l * WPX * s0, y0); ctx.lineTo(c0 + r2 * WPX * s0, y0); ctx.lineTo(c1 + r2 * WPX * s1, y1 + 0.6); ctx.lineTo(c1 + l * WPX * s1, y1 + 0.6); ctx.closePath(); ctx.fill(); };
      if (a >= b) continue;
      q(a, b, fin ? (stripe ? '#ffffff' : '#222') : inLoop ? (stripe ? '#ffb13a' : '#ffd066') : steep ? (stripe ? '#ff7a9a' : '#ff9ab4') : stripe ? '#58c8ff' : '#7bd9ff');
      if (!fin) { q(a, a + 0.07, stripe ? '#ff5a6a' : '#fff'); q(b - 0.07, b, stripe ? '#ff5a6a' : '#fff'); if (sg % 6 < 2 && a < -0.9 && b > 0.9) q(-0.02, 0.02, 'rgba(255,255,255,0.7)'); }
      if (a > -0.9) q(a - 0.05, a, '#2a6aa0'); if (b < 0.9) q(b, b + 0.05, '#2a6aa0');
    }
    const vis = S.tk.items.filter((it) => !it.got && it.z - camz > 0.6 && it.z - camz < 56).sort((p, q2) => q2.z - p.z);
    const lerpAt = (arr, dd) => { let i = 0; while (i < ds.length - 2 && ds[i + 1] < dd) i++; const u = clamp((dd - ds[i]) / (ds[i + 1] - ds[i] || 1), 0, 1); return arr[i] + (arr[i + 1] - arr[i]) * u; };
    const cAt = (dd) => 160 + (lerpAt(xs, dd) - S.cam) * WPX * sOf(dd);
    for (const it of vis) {
      const dd = it.z - camz, s = sOf(dd), y = lerpAt(ys, dd), px = cAt(dd) + it.lat * WPX * s, r = Math.max(1.2, 0.09 * WPX * s), lift = (it.lift || 0) * 0.6 * WPX * s * 0.16;
      if (it.t === 'ramp') { ctx.fillStyle = '#ffb13a'; ctx.strokeStyle = '#a05a10'; ctx.lineWidth = Math.max(0.4, r * 0.15); const w = WPX * s; ctx.beginPath(); ctx.moveTo(px - w, y); ctx.lineTo(px + w, y); ctx.lineTo(px + w * 0.95, y - r * 1.8); ctx.lineTo(px - w * 0.95, y - r * 1.8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; for (let k = -2; k <= 2; k += 2) { ctx.beginPath(); ctx.moveTo(px + k * w * 0.3 - r, y - 0.2); ctx.lineTo(px + k * w * 0.3, y - r * 1.5); ctx.lineTo(px + k * w * 0.3 + r, y - 0.2); ctx.fill(); } continue; }
      if (it.t === 'coin' || it.t === 'star') {
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(px, y, r, r * 0.35, 0, 0, TAU); ctx.fill();
        const sq = Math.abs(Math.cos(t * 4 + it.z)), yy = y - lift; ctx.fillStyle = it.t === 'star' ? '#9ae0ff' : '#ffd24a'; ctx.strokeStyle = it.t === 'star' ? '#3a8ad0' : '#b07a10'; ctx.lineWidth = Math.max(0.4, r * 0.18);
        if (it.t === 'star') { ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = (k % 2 ? 0.55 : 1.25) * r * 1.3, an = -Math.PI / 2 + k * TAU / 10; ctx.lineTo(px + Math.cos(an) * rr, yy - r * 1.4 + Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
        else { ctx.beginPath(); ctx.ellipse(px, yy - r * 1.3, Math.max(0.5, r * sq), r, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      } else if (it.t === 'bump') {
        ctx.fillStyle = '#6a5a6a'; ctx.strokeStyle = '#3a2f3a'; ctx.lineWidth = Math.max(0.4, r * 0.15); ctx.beginPath(); ctx.ellipse(px, y - r * 0.9, r * 1.5, r * 1.2, 0, Math.PI, 0); ctx.lineTo(px + r * 1.5, y); ctx.lineTo(px - r * 1.5, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff7a6a'; ctx.beginPath(); ctx.arc(px, y - r * 1.2, r * 0.35, 0, TAU); ctx.fill();
      } else if (it.t === 'pad') {
        ctx.fillStyle = '#ffd24a'; for (let k = 0; k < 3; k++) { const yy = y - k * r * 0.7; ctx.beginPath(); ctx.moveTo(px - r * 1.6, yy); ctx.lineTo(px, yy - r * 0.9); ctx.lineTo(px + r * 1.6, yy); ctx.lineTo(px + r * 1.6, yy + r * 0.3); ctx.lineTo(px, yy - r * 0.6); ctx.lineTo(px - r * 1.6, yy + r * 0.3); ctx.closePath(); ctx.fill(); }
      }
    }
    // the otter, seen from behind, sliding on its belly
    const fall = S.fall > 0 ? S.fall : 0;
    if (S.mode !== 'lobby') {
      const s = sOf(DP), px = cAt(DP) + S.lat * WPX * s + (S.fall > 0 ? S.vlat * 6 * fall : 0), ay = S.airMax > 1 ? 40 : 24, hop = S.air > 0 ? Math.sin(Math.PI * clamp(1 - S.air / S.airMax, 0, 1)) * ay : 0;
      const gy = yAt(DP), py = gy - 6 + fall * fall * 70 - hop, sc = 0.95 * (1 - Math.min(0.5, fall * 0.35)), lean = clamp(S.vlat * 0.18, -0.35, 0.35) + fall * 1.2 * (S.vlat < 0 ? -1 : 1);
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(px, gy - 1 + fall * 8, 13 * sc * (1 - hop / 90), 3.6, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(px, py); ctx.rotate(lean); ctx.scale(sc, sc * (1 - clamp(S.pitch * 3, -0.15, 0.15)));
      if (S.stun > 0 && Math.floor(t * 14) % 2) ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#5a3c22'; ctx.beginPath(); ctx.moveTo(-3, 6); ctx.quadraticCurveTo(0, 20, 3, 6); ctx.lineTo(1.6, 6); ctx.lineTo(0, 16 + Math.sin(t * 9) * 2); ctx.lineTo(-1.6, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a5232'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 8.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c79a6a'; ctx.beginPath(); ctx.ellipse(0, -1, 7, 5.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a5232'; ctx.beginPath(); ctx.arc(0, -8, 6.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(-4.6, -12.4, 2, 0, TAU); ctx.arc(4.6, -12.4, 2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(0, -10, 1.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-5 - Math.sin(t * 12) * 2, -7); ctx.moveTo(0, -10); ctx.lineTo(5 + Math.sin(t * 12 + 1) * 2, -6); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1;
    }
    ctx.restore();
    // speed lines: the faster you slide, the more streaks
    const sp = clamp((S.v - 6.5) / 6, 0, 1);
    if (S.mode === 'run' && (sp > 0.05 || S.padT > 0)) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.25 + 0.4 * Math.max(sp, S.padT > 0 ? 0.7 : 0)) + ')'; ctx.lineWidth = 0.6; const n = Math.floor(6 + 16 * Math.max(sp, S.padT > 0 ? 0.7 : 0)); for (let i = 0; i < n; i++) { const a = (i * 53 + t * 260) % 320, b2 = (i * 37 + t * 200) % 120, dir = a < 160 ? -1 : 1; ctx.beginPath(); ctx.moveTo(a, 56 + b2); ctx.lineTo(a + dir * (6 + 10 * sp), 56 + b2 + 3 + 5 * sp); ctx.stroke(); } }
    S.fl.forEach((f, i) => h.text(ctx, f.s, 160, 80 - (1 - f.t) * 16 - i * 4, 6.2, f.c, 'center'));
    Wd.bar(ctx, G, 'Slide Mountain', S.mode === 'run' || S.mode === 'intro' ? 'Coins ' + S.coin : 'Shells ' + G.shells); OG.lodge.hud(ctx, G, t);
    if (S.mode === 'run') {
      const pr = clamp(S.pz / (N - 2), 0, 1); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(250, 22, 60, 4); ctx.fillStyle = '#7fe0a0'; ctx.fillRect(250, 22, 60 * pr, 4);
      S.tk.loops.forEach((z) => { ctx.fillStyle = '#ffd066'; ctx.fillRect(250 + 60 * z / (N - 2) - 0.6, 21, 1.2, 6); });
      ctx.fillStyle = '#fff'; ctx.fillRect(250 + 60 * pr - 1, 20.5, 2, 7);
      h.text(ctx, 'Speed', 10, 28, 4.2, '#dff3ff', 'left'); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(28, 25.6, 50, 4); ctx.fillStyle = S.v > 10 ? '#ff9a5a' : '#7fd8ff'; ctx.fillRect(28, 25.6, 50 * clamp(S.v / 14, 0, 1), 4);
    }
    if (S.mode === 'intro') { const n = Math.ceil(S.cd); h.text(ctx, n > 1 ? String(n - 1) : 'GO!', 160, 100, 22, '#fff', 'center'); h.text(ctx, 'Steer with the stick. Hop with A!', 160, 120, 6, '#dff3ff', 'center'); }
    const st = Wd.st.slide;
    if (S.mode === 'lobby' || S.mode === 'result') {
      ctx.fillStyle = 'rgba(3,18,40,0.5)'; ctx.fillRect(0, 0, VW, VH);
      const rs = S.res, ph = rs ? 112 : 112; h.panel(ctx, 60, 26, 200, ph);
      h.text(ctx, rs ? (rs.fell ? 'Tumbled off at ' + rs.pct + '%' : 'You made it down!') : 'Slide Mountain', 160, 38, 9, '#fff4cf', 'center');
      if (!rs) {
        ['Slide down the long mountain and stay on the ramp!', 'Steep drops are fast, climbs slow you down. Loops spin the world!', 'Stick: steer. A: hop. Hit ramps to leap chasms. Boost: faster.'].forEach((s, i) => h.text(ctx, s, 160, 52 + i * 9, 4.7, '#cfeaff', 'center'));
        h.text(ctx, 'Best: ' + (st.b || 0) + ' coins   Medal: ' + MEDAL[st.r || 0], 160, 86, 5.6, MCOL[st.r || 0], 'center');
      } else {
        h.text(ctx, 'Coins ' + rs.coin + ' of ' + S.tk.total, 160, 54, 7, '#ffe070', 'center');
        h.text(ctx, MEDAL[rs.rank], 160, 70, 10, MCOL[rs.rank], 'center');
        if (rs.fell && rs.rank > 0) h.text(ctx, 'Finish the slide for Silver or Gold', 160, 83, 4.6, '#cfeaff', 'center');
        h.text(ctx, rs.prize ? 'Prize: ' + rs.prize : rs.rank ? 'Prize already collected, try again later' : 'Collect more coins for a medal', 160, 96, 5.2, rs.prize ? '#dfffe0' : '#cfeaff', 'center');
      }
      const pin = Wd.prizeIn(st);
      h.text(ctx, pin ? 'Next prize in ' + mmss(pin) + ' (practice is free)' : 'Prize chest ready!', 160, 112, 5, pin ? '#a9d4f5' : '#dfffe0', 'center');
      h.text(ctx, 'Medals: Bronze 30%, Silver 55%, Gold 78% of the coins', 160, 124, 4.4, '#a9d4f5', 'center');
    }
    Wd.strip(ctx, G, S.mode === 'run' ? [['action', 'Hop', 14], ['throw', 'Give up', 120]] : [['action', S.mode === 'result' ? 'Slide again' : 'Start', 14], ['throw', 'Back to the beach', 120]]);
  };
})();
