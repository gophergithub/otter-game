// Marina (v0.17): a shy girl otter who lives in the cave in Shipwreck Bay. Bring her snacks and a Glow Pearl necklace, marry her,
// and she moves into the lodge. Keep her happy; upgrade her garden, vanity and nook (for the kids).
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const { SURF, VW, VH } = OG.C;
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const F = (OG.family = {});
  const L = OG.lodge, fy = OG.floorY;
  F.NAME = 'Marina';
  const st = (F.st = { stage: 0, gifts: 0, happy: 0.7, gAcc: 0, nAcc: 0, pAcc: 0, cuddleCD: 0, saveT: 0, hintT: 0 });
  const cave = OG.caves[3], HX = Math.round((cave.x0 + cave.x1) / 2 + 60);
  F.home = { x: HX, y: fy(HX) - 7 };

  F.married = () => st.stage >= 3;
  F.kids = () => (F.married() ? L.lv.nook - 1 : 0);
  F.mood = () => (st.happy > 0.8 ? 'Overjoyed' : st.happy > 0.6 ? 'Happy' : st.happy > 0.4 ? 'Content' : st.happy > 0.25 ? 'Lonely' : 'Sad');
  F.digMul = () => (F.married() ? (st.happy >= 0.5 ? 0.92 : 1) : 1);
  const gInt = () => [0, 0, 16, 11, 7][L.lv.garden] * 60;   // seconds per harvest item
  const gCap = () => [0, 0, 3, 5, 8][L.lv.garden];
  const decay = () => 0.12 * (1 - 0.12 * (L.lv.vanity - 1)) * (1 - 0.12 * F.kids());   // happiness lost per real hour
  F.gardenStock = () => (F.married() && L.lv.garden >= 2 ? Math.min(gCap(), Math.floor(st.gAcc / gInt())) : 0);
  F.nookStock = () => (F.kids() ? Math.min(15 * F.kids(), Math.floor(st.nAcc / 120)) : 0);

  // time passes (also called with the time you were away)
  F.tick = function (dt, G, api) {
    if (!F.married()) return;
    st.happy = Math.max(0.15, st.happy - decay() * dt / 3600);
    if (st.happy >= 0.3 && L.lv.garden >= 2) st.gAcc = Math.min(gCap() * gInt() + 1, st.gAcc + dt);
    if (F.kids()) st.nAcc = Math.min(15 * F.kids() * 120 + 1, st.nAcc + dt * F.kids());
    if (st.cuddleCD > 0) st.cuddleCD -= dt;
    if (st.happy >= 0.75 && L.pantryCap() > L.pantry.length) {
      st.pAcc += dt; if (st.pAcc > 360) { st.pAcc = 0; L.pantry.push(['clam', 'urchin', 'crab'][Math.floor(Math.random() * (st.happy > 0.9 ? 3 : 2))]); if (api && G && G.state === 'play') api.toast(F.NAME + ' stocked the pantry'); }
    }
  };
  F.update = function (dt, o, G, api, playing) {
    if (!playing || F.married() || st.stage > 0) return;
    if (st.hintT <= 0 && Math.abs(o.x - F.home.x) < 140 && Math.abs(o.y - F.home.y) < 90) { st.hintT = 1; api.toast('Someone is humming in this cave...'); }
  };
  F.outPos = (t) => ({ x: L.LX + 78 + Math.sin(t * 0.25) * 52, y: L.BASE - 38 + Math.sin(t * 0.4) * 11, face: Math.cos(t * 0.25) >= 0 ? 1 : -1 });
  F.pos = (G) => (F.married() ? F.outPos(G.t) : F.home);

  F.nearest = function (o, G) {
    const p = F.pos(G);
    if (Math.abs(o.x - p.x) < 26 && Math.abs(o.y - p.y) < 24) return { kind: 'lodge', what: 'wife', x: p.x, y: p.y - 22 };
    return null;
  };
  F.act = (n, api, G) => F.talk(api, G);
  const heart = (ctx, x, y, s, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.2, x, y - s * 0.3); ctx.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.6, y - s * 0.2, x, y + s * 0.9); ctx.fill(); };
  F.heart = heart;

  F.talk = function (api, G) {
    if (st.stage === 0) { st.stage = 1; api.toast('Hi, I\'m ' + F.NAME + '! I love tasty snacks... urchin or better, please'); api.sfx('sparkle'); G.banner = { name: F.NAME, sub: 'A shy otter. Bring her 3 tasty snacks' }; G.bannerT = 3.4; G.bannerAt = G.t; api.save(); return; }
    if (st.stage === 1) {
      const i = G.pouch.findIndex((ty) => OG.TYPES[ty].rank >= 1);
      if (i < 0) { api.toast(F.NAME + ' would like a tasty snack (urchin or better). ' + st.gifts + '/3'); return; }
      G.pouch.splice(i, 1); st.gifts++; api.sfx('eat'); api.floater('\u2665', F.home.x, F.home.y - 18, '#ff8fb0', 8);
      if (st.gifts >= 3) { st.stage = 2; api.toast(F.NAME + ' smiles! She dreams of a necklace: 2 Glow Pearls'); } else api.toast('Yum! ' + st.gifts + '/3');
      api.save(); return;
    }
    if (st.stage === 2) {
      if (L.mats.pearl < 2) { api.toast(F.NAME + ' dreams of a necklace: bring 2 Glow Pearls (you have ' + L.mats.pearl + ')'); return; }
      if (L.lv.den < 2) { api.toast('She would love to live in a snug home. Build the Home Den first!'); return; }
      L.mats.pearl -= 2; st.stage = 3; st.happy = 0.85;
      api.sfx('perfect'); api.spark(F.home.x, F.home.y - 6, 40, '#ffd0e8', 50); api.spark(F.home.x, F.home.y - 6, 30, '#fff4a8', 40);
      G.banner = { name: 'Wedding!', sub: F.NAME + ' moved into your lodge' }; G.bannerT = 4; G.bannerAt = G.t; api.save(); return;
    }
    // married: gift a snack, or a cuddle
    if (G.pouch.length) {
      const rank = api.takeSnack(); if (rank >= 0) { st.happy = Math.min(1, st.happy + (0.1 + 0.06 * rank) * (1 + 0.15 * (L.lv.vanity - 1))); api.sfx('eat'); api.floater('\u2665', G.room ? OG.rooms.pos.x : F.pos(G).x, (G.room ? OG.rooms.pos.y : F.pos(G).y) - 18, '#ff8fb0', 8); api.toast(F.NAME + ' is ' + F.mood().toLowerCase() + '!'); api.save(); return; }
    }
    if (st.cuddleCD > 0) { api.toast(F.NAME + ' is ' + F.mood().toLowerCase() + '. Bring her snacks!'); return; }
    st.cuddleCD = 20; st.happy = Math.min(1, st.happy + 0.03); api.sfx('sparkle'); api.toast(F.NAME + ' is ' + F.mood().toLowerCase() + ' (' + Math.round(st.happy * 100) + '%)'); api.save();
  };
  F.harvest = function (api, G) {
    const n = F.gardenStock(); if (!n) { api.toast(L.lv.garden < 2 ? 'Build the Kelp Garden at the workbench' : 'Nothing ripe yet. ' + F.NAME + ' is tending it'); return; }
    const pool = [0, 1, 2, 3, 4, 5].slice(0, L.lv.garden === 2 ? 3 : L.lv.garden === 3 ? 5 : 6); let got = {};
    for (let k = 0; k < n; k++) { const m = OG.lodge.MATS[pool[Math.floor(Math.random() * pool.length)]].id; if (L.mats[m] < 24) { L.mats[m]++; got[m] = (got[m] || 0) + 1; } }
    st.gAcc = Math.max(0, st.gAcc - n * gInt()); api.sfx('collect'); api.toast('Harvested ' + Object.keys(got).map((k) => got[k] + ' ' + OG.lodge.MATS.find((q) => q.id === k).name).join(', ')); api.save();
  };
  F.collectNook = function (api, G) {
    const n = F.nookStock(); if (!F.kids()) { api.toast('Build the Family Nook for a child'); return; }
    if (!n) { api.toast('The kids are still playing'); return; }
    const v = Math.max(1, Math.round(n * (1 + 0.5 * (L.lv.nook - 2)))); G.shells += v; st.nAcc = Math.max(0, st.nAcc - n * 120); api.sfx('chest'); api.floater('+' + v, OG.rooms.pos.x, OG.rooms.pos.y - 20, '#ffe28a', 8); api.toast('The kids found ' + v + ' shells!'); api.save();
  };

  F.dump = () => ({ s: st.stage, g: st.gifts, h: Math.round(st.happy * 1000) / 1000, ga: Math.round(st.gAcc), na: Math.round(st.nAcc), t: Date.now() });
  F.load = (d) => {
    if (!d) return;
    st.stage = clamp(d.s | 0, 0, 3); st.gifts = clamp(d.g | 0, 0, 3); if (typeof d.h === 'number') st.happy = clamp(d.h, 0.15, 1); st.gAcc = Math.max(0, +d.ga || 0); st.nAcc = Math.max(0, +d.na || 0);
    if (st.stage > 0) st.hintT = 1;
    if (d.t && F.married()) F.tick(clamp((Date.now() - d.t) / 1000, 0, 6 * 3600), null, null);
  };

  // ---------- drawing ----------
  F.drawOtter = function (ctx, x, y, face, t, sc, wife) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    if (wife) ctx.filter = 'sepia(0.25) saturate(1.35) hue-rotate(-14deg) brightness(1.18)'; else ctx.filter = 'sepia(0.2) saturate(1.2) brightness(1.15)';
    OG.drawOtter(ctx, { x: 0, y: 0, face, tilt: Math.sin(t * 1.1) * 0.08, phase: t * 0.6, flip: 0, moving: false, t });
    ctx.filter = 'none';
    if (wife) { const fx = face * 9.5, fy2 = -7.5; ctx.fillStyle = '#ff7fae'; for (let k = 0; k < 5; k++) { const a = k * TAU / 5; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 1.7, fy2 + Math.sin(a) * 1.7, 1.3, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(fx, fy2, 1, 0, TAU); ctx.fill(); }
    ctx.restore();
  };
  F.draw = function (ctx, cam, t, G) {
    const p = F.pos(G); if (p.x < cam.x - 30 || p.x > cam.x + VW + 30) return;
    const sx = p.x - cam.x, sy = p.y - cam.y, face = F.married() ? p.face : -1;
    if (!F.married()) {   // she waits in her cave, with a soft glow and floating hearts
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 34); gg.addColorStop(0, 'rgba(255,170,210,0.35)'); gg.addColorStop(1, 'rgba(255,170,210,0)'); ctx.fillStyle = gg; ctx.fillRect(sx - 34, sy - 34, 68, 68); ctx.restore();
      if (st.stage >= 1) for (let k = 0; k < 2; k++) { const u = (t * 0.4 + k * 0.5) % 1; heart(ctx, sx + Math.sin(u * 7 + k) * 5, sy - 10 - u * 22, 2.2 * (1 - u * 0.5), 'rgba(255,120,170,' + (1 - u) + ')'); }
    }
    F.drawOtter(ctx, sx, sy + Math.sin(t * 1.3) * 1.2, face, t, 1, true);
    if (F.married()) for (let k = 0; k < F.kids(); k++) { const a = t * 0.9 + k * 2.1; F.drawOtter(ctx, sx - face * (22 + k * 12) + Math.sin(a) * 5, sy + 6 + Math.cos(a * 1.3) * 5, face, t + k, 0.55, false); }
  };
  F.map = function (ctx, X, y0, G) {
    if (F.married() || L.lv.table < 3) return;
    heart(ctx, X(F.home.x), y0 + 1.2, 1.1, '#ff7fae');
  };
  F.hud = function (ctx, G, t) {
    if (G.room !== 'lodge' || !F.married()) return;
    const h = OG.hud._h; h.panel(ctx, VW / 2 - 50, 22, 100, 16);
    h.text(ctx, F.NAME + ': ' + F.mood(), VW / 2 - 40, 30, 4.8, '#fff0f6', 'left');
    for (let k = 0; k < 5; k++) heart(ctx, VW / 2 + 8 + k * 7.5, 30, 2.3, st.happy * 5 > k + 0.5 ? '#ff6f9f' : 'rgba(255,255,255,0.25)');
  };
})();
