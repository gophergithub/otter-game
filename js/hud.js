// Screen-space UI drawn on the canvas: meters, pouch, shell count, prompts, crack ring, overlays.
(function () {
  'use strict';
  const OG = window.OG;
  const { VW, VH } = OG.C;
  const TAU = Math.PI * 2;
  const FONT = '"Trebuchet MS","Segoe UI",system-ui,sans-serif';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(ctx, str, x, y, size, fill, align) {
    ctx.font = 'bold ' + size + 'px ' + FONT; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.24; ctx.strokeStyle = 'rgba(5,25,50,0.8)';
    ctx.strokeText(str, x, y); ctx.fillStyle = fill || '#fff'; ctx.fillText(str, x, y);
  }
  function panel(ctx, x, y, w, h) {
    rr(ctx, x, y, w, h, 4); ctx.fillStyle = 'rgba(6,28,56,0.5)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 0.5; ctx.stroke();
  }

  const hud = (OG.hud = {});

  hud.draw = function (ctx, G, t) {
    const m = 5;
    panel(ctx, m, m, 76, 44);
    // belly
    const by = m + 9;
    ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(m + 9, by, 3.8, 2.3, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(m + 5.6, by); ctx.lineTo(m + 2.6, by - 2.2); ctx.lineTo(m + 2.6, by + 2.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2114'; ctx.beginPath(); ctx.arc(m + 11, by - 0.6, 0.5, 0, TAU); ctx.fill();
    const bx = m + 17, bw = 53, bh = 4.4;
    rr(ctx, bx, by - bh / 2, bw, bh, bh / 2); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
    const fw = Math.max(bh, bw * G.belly);
    const low = G.belly < 0.2, full = G.belly >= 0.8;
    const bgr = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    if (low) { bgr.addColorStop(0, '#7fb7ff'); bgr.addColorStop(1, '#9bd0ff'); }
    else { bgr.addColorStop(0, '#78dc7a'); bgr.addColorStop(1, '#ffd84a'); }
    rr(ctx, bx, by - bh / 2, fw, bh, bh / 2); ctx.fillStyle = bgr; ctx.globalAlpha = low ? 0.7 + 0.3 * Math.sin(t * 6) : 1; ctx.fill(); ctx.globalAlpha = 1;
    if (full) { rr(ctx, bx, by - bh / 2, fw, bh, bh / 2); ctx.fillStyle = 'rgba(255,255,255,' + (0.18 + 0.15 * Math.sin(t * 5)) + ')'; ctx.fill(); }
    // breath bubbles
    const ry = m + 20;
    for (let i = 0; i < 10; i++) {
      const fill = Math.max(0, Math.min(1, G.breath * 10 - i));
      const x = bx + 2.2 + i * 5.2;
      const warn = G.breath < 0.25 && Math.floor(t * 4) % 2 === 0;
      ctx.strokeStyle = warn ? 'rgba(255,150,150,0.9)' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.arc(x, ry, 1.9, 0, TAU); ctx.stroke();
      if (fill > 0) { ctx.fillStyle = warn ? 'rgba(255,170,170,0.95)' : 'rgba(190,240,255,' + (0.35 + 0.6 * fill) + ')'; ctx.beginPath(); ctx.arc(x, ry, 1.9 * (0.55 + 0.45 * fill), 0, TAU); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(190,240,255,0.9)'; ctx.beginPath(); ctx.arc(m + 9, ry, 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(m + 8.3, ry - 0.7, 0.6, 0, TAU); ctx.fill();
    // pouch
    const py = m + 35;
    for (let i = 0; i < G.cap; i++) {
      const x = m + 10 + i * Math.min(12, 62 / G.cap);
      ctx.beginPath(); ctx.arc(x, py, 4.6, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill();
      const blink = G.fullFlash > 0 && Math.floor(t * 10) % 2 === 0;
      ctx.strokeStyle = blink ? '#ff8a8a' : 'rgba(255,255,255,0.32)'; ctx.lineWidth = 0.6; ctx.stroke();
      if (G.pouch[i]) OG.drawItem(ctx, G.pouch[i], x, py + 2.8, G.pouch[i] === 'crab' || G.pouch[i] === 'lobster' ? 0.55 : 0.62, t);
    }
    // shells
    const sw = Math.max(36, 20 + 6.6 * String(G.shells).length);
    panel(ctx, VW - m - sw, m, sw, 16);
    OG.drawClam(ctx, VW - m - sw + 10, m + 11.5, 0.8, undefined, true);
    text(ctx, String(G.shells), VW - m - 4, m + 8.6, 8.5, '#ffe28a', 'right');

    // baby otters: filled = safe at the raft, half = following you
    for (let i = 0; i < G.pups.length; i++) {
      const px = VW - m - 4 - (G.pups.length - 1 - i) * 7.2, py = m + 24.5, st = G.pups[i].st;
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU);
      ctx.fillStyle = st === 2 ? '#ffb86b' : st === 1 ? 'rgba(255,184,107,0.5)' : 'rgba(255,255,255,0.14)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.4; ctx.stroke();
      if (st) { ctx.fillStyle = '#5a3620'; ctx.beginPath(); ctx.arc(px - 0.9, py - 0.3, 0.4, 0, TAU); ctx.arc(px + 0.9, py - 0.3, 0.4, 0, TAU); ctx.fill(); }
    }
    if (OG.extras && G.state !== 'title') OG.extras.hud(ctx, G, t);
    if (OG.lodge && G.state === 'play') OG.lodge.hud(ctx, G, t);
    if (OG.danger && G.state === 'play') OG.danger.hud(ctx, G, t);
    if (OG.eggs && G.state === 'play') OG.eggs.hud(ctx, G, t);
    if (OG.moves && G.state === 'play') OG.moves.hud(ctx, G, t);
    if (G.state === 'play') hud.nose(ctx, G, t);
    if (G.state === 'play') hud.strip(ctx, G, t);
    if (G.state === 'play' && !G.room) hud.minimap(ctx, G, t);
    // biome banner
    if (G.bannerT > 0 && G.banner && !G.room) {
      const a = Math.max(0, Math.min(1, G.bannerT / 0.8, (3.4 - G.bannerT) / 0.5));
      ctx.globalAlpha = a;
      text(ctx, G.banner.name, VW / 2, 36 - (1 - a) * 3, 12, '#fff4cf', 'center');
      if (G.banner.sub) text(ctx, G.banner.sub, VW / 2, 48, 5.6, '#bfe8ff', 'center');
      ctx.globalAlpha = 1;
    }
    if (G.toastT > 0) {
      ctx.globalAlpha = Math.min(1, G.toastT);
      ctx.font = 'bold 5.6px ' + FONT;
      const w = ctx.measureText(G.toast).width + 14; panel(ctx, VW / 2 - w / 2, 8, w, 12);
      text(ctx, G.toast, VW / 2, 14.3, 5.6, '#fff', 'center');
      ctx.globalAlpha = 1;
    }
  };

  // a thin map of the whole sea: biomes, caves, rafts and you
  hud.minimap = function (ctx, G, t) {
    const W = OG.C.W, w = 100, h = 5, x0 = VW - 5 - w, y0 = VH - 9;
    const X = (x) => x0 + (x / W) * w;
    ctx.globalAlpha = 0.85; panel(ctx, x0 - 3, y0 - 3.5, w + 6, h + 7);
    const cols = ['#8fdcf0', '#2f9a62', '#e0708f', '#8a7a4a', '#2a3a8a', '#c9a64a', '#cfe8f6'];
    OG.BIOMES.forEach((bm, i) => { ctx.fillStyle = cols[i]; ctx.fillRect(X(i ? bm.x0 : 0), y0, X(bm.x1) - X(i ? bm.x0 : 0) + 0.3, h); });
    ctx.fillStyle = 'rgba(10,12,30,0.85)'; OG.caves.forEach((c) => ctx.fillRect(X(c.x0), y0 + 1.2, X(c.x1) - X(c.x0), h - 2.4));
    ctx.fillStyle = 'rgba(0,10,40,0.6)'; OG.TRENCHES.forEach((tr) => ctx.fillRect(X(tr.c) - 1.6, y0 + h - 1.6, 3.2, 1.6));
    ctx.fillStyle = '#fff'; OG.RAFTS.forEach((rx) => ctx.fillRect(X(rx) - 0.5, y0 - 2.2, 1, 2.4));
    const px = X(G.ox || 0);
    ctx.fillStyle = '#ffb347'; ctx.strokeStyle = '#3a2114'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.arc(px, y0 + h / 2, 2.3, 0, TAU); ctx.fill(); ctx.stroke();
    if (OG.lodge) OG.lodge.map(ctx, X, y0, h, G);
    if (OG.danger) OG.danger.map(ctx, X, y0);
    if (OG.shore) OG.shore.map(ctx, X, y0);
    if (OG.family) OG.family.map(ctx, X, y0, G);
    ctx.globalAlpha = 1;
  };

  // small always-on controls reminder in the bottom-left corner (changes with the input device)
  hud.strip = function (ctx, G, t) {
    if (G.device === 'touch') return;
    const rows = [['movec', 'Swim'], ['boost', 'Boost'], ['action', G.actLabel || 'Crack shell'], ['throw', G.throwLabel || 'Throw snack'], ['help', 'Controls']];
    const rh = 9.6, h = rows.length * rh + 3.4, w = 68, x0 = 5, y0 = VH - 5 - h;
    ctx.globalAlpha = 0.85; panel(ctx, x0, y0, w, h);
    rows.forEach((r, i) => {
      const cy = y0 + 2.4 + rh * i + rh / 2;
      ctx.globalAlpha = r[0] === 'action' && G.actDim ? 0.4 : 0.95;
      OG.drawGlyph(ctx, x0 + 17, cy, G.device, r[0], 0.88);
      text(ctx, r[1], x0 + 31, cy + 0.3, 5.2, '#fff', 'left');
    });
    ctx.globalAlpha = 1;
  };

  // "press A to crack" bubble above the otter
  hud.prompt = function (ctx, x, y, G, t, type) {
    const by = y - 20 + Math.sin(t * 3) * 1;
    const shop = type === 'shop', hw = shop ? 26 : 13;
    rr(ctx, x - hw, by - 6.5, hw * 2, 13, 4); ctx.fillStyle = 'rgba(6,28,56,0.62)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5; ctx.stroke();
    OG.drawGlyph(ctx, x - (shop ? 19 : 5.5), by, G.device, 'action', 1);
    if (shop) {
      OG.drawClam(ctx, x - 8, by + 3, 0.75, undefined, true);
      OG.drawGlyph(ctx, x + 6.5, by, G.device, 'throw', 1);
      text(ctx, 'Zz', x + 16, by + 0.4, 6.4, '#dff3ff', 'left');
    }
    if (!shop) OG.drawItem(ctx, type, x + 6.5, by + 3.4, type === 'crab' || type === 'lobster' ? 0.55 : 0.62, t);
  };

  // timing ring for cracking: shrinking ring should meet the fixed target ring
  hud.ring = function (ctx, cx, cy, c, RT, R0, P) {
    if (c.ringT < 0) return;
    const p = Math.min(1, c.ringT / P.dur), r = R0 * (1 - p);
    const err = Math.abs(r - RT);
    const hot = err <= P.pw ? 2 : err <= P.gw ? 1 : 0;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(cx, cy, RT, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = hot === 2 ? '#8dff8a' : hot === 1 ? '#ffe070' : 'rgba(170,225,255,0.95)';
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(0.5, r), 0, TAU); ctx.stroke();
    ctx.restore();
  };
  hud.pips = function (ctx, x, y, need, hits) {
    for (let i = 0; i < need; i++) {
      const px = x + (i - (need - 1) / 2) * 5;
      ctx.beginPath(); ctx.arc(px, y, 1.7, 0, TAU);
      ctx.fillStyle = i < hits ? '#ffd84a' : 'rgba(255,255,255,0.25)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.35; ctx.stroke();
    }
  };

  hud.floaters = function (ctx, list) {
    for (const f of list) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.6));
      text(ctx, f.text, f.x, f.y, f.size || 6.4, f.color || '#fff', 'center');
    }
    ctx.globalAlpha = 1;
  };

  function tw(ctx, str, size) { ctx.font = 'bold ' + size + 'px ' + FONT; return ctx.measureText(str).width; }
  // a glyph followed by a label, left-aligned at x; returns the width used
  function hint(ctx, G, action, label, x, y, size) {
    const gw = OG.glyphW(G.device, action, 1);
    if (!gw) return 0;
    OG.drawGlyph(ctx, x + gw / 2, y, G.device, action, 1);
    text(ctx, label, x + gw + 3, y + 0.3, size || 5, 'rgba(255,255,255,0.9)', 'left');
    return gw + 3 + tw(ctx, label, size || 5);
  }

  hud.title = function (ctx, G, t) {
    ctx.fillStyle = 'rgba(3,18,40,0.38)'; ctx.fillRect(0, 0, VW, VH);
    const y = 40 + Math.sin(t * 1.5) * 1.2;
    text(ctx, 'Otter Adventure', VW / 2, y, 22, '#fff4cf', 'center');
    const blink = 0.65 + 0.35 * Math.sin(t * 3);
    ctx.globalAlpha = blink;
    OG.drawGlyph(ctx, VW / 2 - 40, 146, G.device, 'action', 1.2);
    text(ctx, G.device === 'pad' ? 'Press A to start' : G.device === 'touch' ? 'Tap to start' : 'Press E, Space or click', VW / 2 - 32, 146.4, 8, '#fff', 'left');
    ctx.globalAlpha = 1;
    hint(ctx, G, 'help', 'Controls', 8, VH - 9, 5);
    const fw = OG.glyphW(G.device, 'fs', 1);
    if (fw) hint(ctx, G, 'fs', 'Fullscreen', VW - 8 - (fw + 3 + tw(ctx, 'Fullscreen', 5)), VH - 9, 5);
  };

  hud.pause = function (ctx, G, t) {
    ctx.fillStyle = 'rgba(3,18,40,0.55)'; ctx.fillRect(0, 0, VW, VH);
    text(ctx, 'Paused', VW / 2, 66, 20, '#fff', 'center');
    const gw = OG.glyphW(G.device, 'pause', 1);
    if (gw) {
      const lbl = 'keep swimming', w = gw + 3 + tw(ctx, lbl, 7.5), x = VW / 2 - w / 2;
      hint(ctx, G, 'pause', lbl, x, 94, 7.5);
    } else text(ctx, 'Tap to keep swimming', VW / 2, 94, 7.5, '#dff3ff', 'center');
    const w2 = OG.glyphW(G.device, 'help', 1);
    if (w2) hint(ctx, G, 'help', 'Controls', VW / 2 - (w2 + 3 + tw(ctx, 'Controls', 6.4)) / 2, 112, 6.4);
    if (G.device !== 'pad') text(ctx, 'Press M to turn the music on or off', VW / 2, 130, 5.6, '#cfeaff', 'center');
  };

  // ---------- controls page ----------
  hud.help = function (ctx, G, t) {
    ctx.fillStyle = 'rgba(3,18,40,0.72)'; ctx.fillRect(0, 0, VW, VH);
    panel(ctx, 26, 8, 268, 164);
    text(ctx, 'Controls', VW / 2, 20, 10, '#fff4cf', 'center');
    const d = G.device;
    const rows = d === 'pad'
      ? [['move', 'Swim'], ['look', 'Look around'], ['boost', 'Boost (RT or B)'], ['action', 'Crack a shell / open / pump'], ['throw', 'Throw a snack (nap on a raft)'], ['dash', 'Dash (swim) / Backflip (air)'], ['shield', 'Bubble shield / Frontflip (air)'], ['sonar', 'Tap: sonar. Hold: charge it. Full charge = Mega Ping (scares predators)'], ['pause', 'Pause'], ['help', 'This page'], ['fs', 'Fullscreen']]
      : d === 'touch'
        ? [['move', 'Swim: drag on the left'], ['boost', 'Boost: yellow button'], ['action', 'Crack a shell: shell button']]
        : [['move', 'Swim'], ['mouseswim', 'Hold to swim toward the mouse'], ['boost', 'Boost'], ['action', 'Crack a shell / open the shop'], ['mouseact', 'Same, with the mouse'], ['throw', 'Throw a snack (nap on a raft)'], ['dash', 'Dash / Backflip'], ['shield', 'Bubble shield / Frontflip'], ['sonar', 'Tap: sonar. Hold: charge (full = Mega Ping)'], ['pause', 'Pause'], ['help', 'This page'], ['fs', 'Fullscreen']];
    const y0 = 31, rh = d === 'touch' ? 13 : rows.length > 9 ? 8.5 : 10.3;
    rows.forEach((r, i) => {
      const y = y0 + i * rh;
      OG.drawGlyph(ctx, 68, y, d, r[0], 1.25);
      text(ctx, r[1], 102, y + 0.4, 6.2, '#fff', 'left');
    });
    const ty = y0 + rows.length * rh + 6;
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(40, ty - 5, 240, 0.5);
    const tips = [
      'Boost up near the surface and tap A fast to pump a super launch!',
      'In the air: A roll, X double spin, LB back, RB front, LT superman. Land for Style!',
      'Sonar shows food, veins and eggs. L (or D-pad up) shows where to find materials.',
    ];
    tips.forEach((tp, i) => text(ctx, tp, VW / 2, ty + 3 + i * 8, 5.2, '#cfeaff', 'center'));
    const gw = OG.glyphW(d, 'help', 1) || OG.glyphW(d, 'pause', 1);
    const act = OG.glyphW(d, 'help', 1) ? 'help' : 'pause';
    if (gw) hint(ctx, G, act, 'Close', VW / 2 - (gw + 3 + tw(ctx, 'Close', 5.4)) / 2, 164, 5.4);
    else text(ctx, 'Tap to close', VW / 2, 164, 5.4, '#dff3ff', 'center');
  };

  // ---------- materials legend (L / D-pad up) ----------
  hud.legend = function (ctx, G, t) {
    const Lg = OG.lodge, B = OG.BIOMES, Wd = OG.C.W || 16000, o = OG.otterRef;
    ctx.fillStyle = 'rgba(3,18,40,0.78)'; ctx.fillRect(0, 0, VW, VH);
    panel(ctx, 8, 5, 304, 170);
    text(ctx, 'Where to find materials', VW / 2, 16, 8.4, '#fff4cf', 'center');
    const SX = 140, SW = 148, y0 = 30, rh = 16.2, COL = { wood: '#e0b070', kelp: '#5fd08a', coral: '#ff6f9a', plank: '#d9a35e', pearl: '#bfe9ff', stone: '#e6dcae', ice: '#a8e6ff', void: '#c98cff' };
    text(ctx, 'Bright dots = ready. Dim = taken. The arrow is you.', SX + SW / 2, 24, 4.2, '#a9d4f5', 'center');
    Lg.MATS.slice(0, 8).forEach((m, i) => {
      const y = y0 + i * rh, ns = Lg.nodes.filter((q) => q.mat === m.id), ready = ns.filter((q) => !q.taken).length, veins = ns.filter((q) => q.vein).length;
      const place = i === 7 ? 'The Abyss' : B[i].name;
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(14, y - 6.5, 292, rh - 1.6);
      Lg.icon(ctx, m.id, 22, y + 0.5, 1);
      text(ctx, m.name + '  ' + Lg.mats[m.id] + '/24', 31, y - 2, 5.2, '#fff', 'left');
      text(ctx, place + ' (' + (veins === ns.length ? 'chisel' : veins ? 'pick up + chisel' : 'pick up') + ')', 31, y + 3.6, 3.9, '#a9d4f5', 'left');
      // the whole world in one strip, biomes tinted
      B.forEach((bm) => { ctx.fillStyle = 'rgba(' + bm.sand[0] + ',' + bm.sand[1] + ',' + bm.sand[2] + ',0.28)'; ctx.fillRect(SX + (bm.x0 / Wd) * SW, y - 3.4, ((bm.x1 - bm.x0) / Wd) * SW, 6.6); });
      ns.forEach((q) => { ctx.fillStyle = q.taken ? 'rgba(255,255,255,0.28)' : COL[m.id] || '#fff'; const r = q.taken ? 0.7 : 1.3; ctx.beginPath(); ctx.arc(SX + (q.x / Wd) * SW, y - 0.2, r, 0, TAU); ctx.fill(); });
      if (o) { const px = SX + (o.x / Wd) * SW; ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.moveTo(px, y - 3.6); ctx.lineTo(px - 1.6, y - 6.2); ctx.lineTo(px + 1.6, y - 6.2); ctx.fill(); }
      text(ctx, ready + '/' + ns.length, 304, y - 0.2, 4.6, ready ? '#dfffe0' : '#ffb0a0', 'right');
    });
    text(ctx, 'Sonar (LT / C) shows veins. Islands give Timber, Amber and Moss: climb onto a shore islet and press A at the sign.', VW / 2, 162, 4.4, '#cfeaff', 'center');
    const d = G.device, gw = OG.glyphW(d, 'help', 1) || OG.glyphW(d, 'pause', 1), act = OG.glyphW(d, 'help', 1) ? 'help' : 'pause';
    if (gw) hint(ctx, G, act, 'Close', VW / 2 - (gw + 3 + tw(ctx, 'Close', 5)) / 2, 169, 5); else text(ctx, 'Tap to close', VW / 2, 169, 5, '#dff3ff', 'center');
  };

  // ---------- raft shop ----------
  const SHOP = { x: 58, y0: 43, rh: 13.2, w: 204, h: 11.8 };
  hud.shopRow = (i) => { const rh = hud._n > 5 ? 11.2 : SHOP.rh; return { x: SHOP.x, y: SHOP.y0 + i * rh, w: SHOP.w, h: rh - 1.4 }; };
  function upIcon(ctx, id, x, y) {
    ctx.save(); ctx.translate(x, y);
    if (id === 'breath') {
      ctx.fillStyle = 'rgba(190,240,255,0.35)'; ctx.strokeStyle = 'rgba(235,252,255,0.95)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(-1.5, -1.6, 1.1, 0, TAU); ctx.fill();
    } else if (id === 'speed') {
      ctx.strokeStyle = '#ffe070'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const dx of [-2.6, 1.6]) { ctx.beginPath(); ctx.moveTo(dx - 2, -3.6); ctx.lineTo(dx + 2, 0); ctx.lineTo(dx - 2, 3.6); ctx.stroke(); }
    } else if (id === 'pouch') {
      ctx.fillStyle = '#c28a4f'; ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(-2.4, -3.8); ctx.quadraticCurveTo(-5.4, 0.5, -3.8, 3.8); ctx.lineTo(3.8, 3.8); ctx.quadraticCurveTo(5.4, 0.5, 2.4, -3.8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2b677'; ctx.fillRect(-2.8, -4.4, 5.6, 1.6);
    } else if (id === 'feed') {
      OG.drawClam(ctx, -1.6, 1.4, 0.8, undefined, true); ctx.fillStyle = '#ff8fb0'; ctx.font = 'bold 6px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('\u2665', 3.4, -3.2);
    } else if (id === 'bed') {
      ctx.fillStyle = '#8fb8ff'; ctx.strokeStyle = '#3c5f9a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.roundRect(-5, -1, 10, 5.4, 1.6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-4.4, -3.6, 5, 3.4, 1.4); ctx.fill(); ctx.stroke();
    } else if (id === 'care') {
      ctx.fillStyle = '#ff7fa6'; ctx.strokeStyle = '#a8345a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, 4.2); ctx.bezierCurveTo(-7, -1, -3.6, -5.6, 0, -2); ctx.bezierCurveTo(3.6, -5.6, 7, -1, 0, 4.2); ctx.fill(); ctx.stroke();
    } else if (id === 'raft') {
      for (let i = 0; i < 3; i++) { ctx.fillStyle = '#c99a62'; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.roundRect(-5.4 + i * 3.7, 0, 3.8, 4.4, 1.2); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#d96b4a'; ctx.beginPath(); ctx.moveTo(-3.4, -0.4); ctx.lineTo(0.8, -4.6); ctx.lineTo(5, -0.4); ctx.closePath(); ctx.fill();
    } else if (id === 'lungs') {
      ctx.strokeStyle = '#bfe9ff'; ctx.fillStyle = 'rgba(160,220,255,0.4)'; ctx.lineWidth = 0.7;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 0.8, -3.6); ctx.quadraticCurveTo(sx * 6.4, -2.4, sx * 5.2, 3.6); ctx.quadraticCurveTo(sx * 1.4, 4.4, sx * 0.8, 0.4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, -1); ctx.stroke();
    } else if (id === 'fur') {
      ctx.fillStyle = '#a36c41'; ctx.strokeStyle = '#4a2a1a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(0, 0.4, 4.4, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f0dcb4'; ctx.beginPath(); ctx.ellipse(0.8, 1.8, 2.6, 2, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7a4e2e'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-3.4, -3.4); ctx.lineTo(-4.6, -5.2); ctx.moveTo(-0.6, -4.4); ctx.lineTo(-0.8, -6.4); ctx.moveTo(2.4, -3.6); ctx.lineTo(3.4, -5.4); ctx.stroke();
    } else if (id === 'nose') {
      ctx.fillStyle = '#2b1a12'; ctx.beginPath(); ctx.ellipse(0, 1, 3.4, 2.5, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(0, 1, 5.4, -2.4, -0.7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 1, 7, -2.2, -0.9); ctx.stroke();
    } else if (id === 'toss') {
      OG.drawClam(ctx, 1.8, -0.4, 0.66, undefined, true);
      ctx.strokeStyle = '#ffe070'; ctx.lineWidth = 0.9; ctx.lineCap = 'round'; for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.moveTo(-6.4, -2.6 + k * 2.6); ctx.lineTo(-3.4, -2.6 + k * 2.6); ctx.stroke(); }
    } else if (id === 'go') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(-4.6, -3); ctx.lineTo(1.4, -3); ctx.lineTo(1.4, -5); ctx.lineTo(5.4, 0); ctx.lineTo(1.4, 5); ctx.lineTo(1.4, 3); ctx.lineTo(-4.6, 3); ctx.closePath(); ctx.fill();
    } else if (id === 'net') {
      ctx.strokeStyle = '#d9c79a'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-4.6, 4.4); ctx.lineTo(-1, -0.4); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(1.6, -1.8, 3.6, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(-1.5, -4); ctx.lineTo(4.6, 0.6); ctx.moveTo(1.6, -5.4); ctx.lineTo(1.6, 1.8); ctx.moveTo(-1.9, -1.8); ctx.lineTo(5.1, -1.8); ctx.stroke();
    } else {
      OG.drawStone(ctx, 0, 1.6, 0.85);
      OG.drawClam(ctx, 0, -1.6, 0.6, undefined, true);
    }
    ctx.restore();
  }
  hud.shop = function (ctx, G, t) {
    ctx.fillStyle = 'rgba(3,18,40,0.5)'; ctx.fillRect(0, 0, VW, VH);
    panel(ctx, 50, 10, 220, 150);
    const home = G.raftIdx === 0;
    text(ctx, G.lodgeMenu ? 'Otter Lodge' : home ? 'Home Raft' : 'Otter Raft Shop', VW / 2, 22, 9, '#fff4cf', 'center');
    if (G.pages[G.page] === 'style') { text(ctx, '\u2605', 236, 22.6, 8.5, '#ffe070', 'center'); text(ctx, String(OG.moves.style), 262, 22.4, 8.5, '#ffe9a0', 'right'); }
    else { OG.drawClam(ctx, 236, 23, 0.85, undefined, true);
    text(ctx, String(G.shells), 262, 22.4, 8.5, '#ffe28a', 'right'); }
    if (G.pages.length > 1) G.pages.forEach((pg, i) => {   // page tabs: switch with left / right (or click)
      const q = hud.tabRect(G, i), on = G.page === i;
      rr(ctx, q.x, q.y, q.w, q.h, q.h / 2); ctx.fillStyle = on ? 'rgba(255,240,170,0.3)' : 'rgba(255,255,255,0.07)'; ctx.fill();
      if (on) { ctx.strokeStyle = 'rgba(255,240,170,0.85)'; ctx.lineWidth = 0.7; ctx.stroke(); }
      text(ctx, OG.TABS[pg], q.x + q.w / 2, q.y + 4.9, 5.6, on ? '#fff4cf' : '#a9c9e6', 'center');
    });
    text(ctx, '\u25C0', 56, 34.4, 5.6, '#a9c9e6', 'center'); text(ctx, '\u25B6', 264, 34.4, 5.6, '#a9c9e6', 'center');
    hud._n = G.rows.length;
    G.rows.forEach((u, i) => {
      const r = hud.shopRow(i), has = u.lvl !== undefined, max = has && u.lvl >= u.max;
      const sel = G.sel === i, can = has ? !max && (u.style ? OG.moves.style >= u.cost : G.shells >= u.cost) : true;
      const flash = G.shopFlash > 0 && G.shopRow === i ? G.shopFlash : 0, cy = r.y + r.h / 2;
      rr(ctx, r.x, r.y, r.w, r.h, 3.2);
      ctx.fillStyle = sel ? 'rgba(255,240,170,' + (0.2 + flash * 0.4) + ')' : 'rgba(255,255,255,0.06)'; ctx.fill();
      if (sel) { ctx.strokeStyle = 'rgba(255,240,170,0.85)'; ctx.lineWidth = 0.8; ctx.stroke(); }
      if (u.style) OG.moves.icon(ctx, u.id, r.x + 10, cy); else if (u.build) { ctx.save(); ctx.translate(r.x + 10, cy); OG.lodge.buildIcon(ctx, u.id); ctx.restore(); } else upIcon(ctx, u.id, r.x + 10, cy);
      if (u.id === 'go') {
        ctx.beginPath(); ctx.arc(r.x + 10, cy, 4.6, 0, TAU); ctx.fillStyle = u.known ? BCOL[u.biome] : 'rgba(255,255,255,0.14)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.5; ctx.stroke();
        if (u.known) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.moveTo(r.x + 8.4, cy - 2.4); ctx.lineTo(r.x + 12.4, cy); ctx.lineTo(r.x + 8.4, cy + 2.4); ctx.closePath(); ctx.fill(); }
        else text(ctx, '?', r.x + 10, cy + 0.6, 6, 'rgba(255,255,255,0.8)', 'center');
        text(ctx, u.name, r.x + 21, cy + 0.3, 5.9, u.known ? '#fff' : '#8fb0cc', 'left');
        text(ctx, u.known ? 'Go!' : 'not found yet', r.x + r.w - 8, cy + 0.3, u.known ? 6.4 : 5, u.known ? '#9fe8a0' : '#8fb0cc', 'right');
        return;
      }
      text(ctx, u.name, r.x + 21, cy + 0.3, 5.9, u.locked ? '#9fb7cc' : '#fff', 'left');
      if (has) for (let k = 0; k < u.max; k++) {
        const px = r.x + (u.build ? 71 : 90) + k * 6.2;
        ctx.beginPath(); ctx.arc(px, cy, 2.1, 0, TAU);
        ctx.fillStyle = k < u.lvl ? '#ffd84a' : 'rgba(255,255,255,0.15)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.4; ctx.stroke();
      }
      if (!has) text(ctx, u.n ? u.n + ' at home' : 'none yet', r.x + 90, cy + 0.3, 5.4, '#cfeaff', 'left');
      if (!has) text(ctx, 'uses a snack', r.x + r.w - 8, cy + 0.3, 5.4, '#ffe28a', 'right');
      else if (max) text(ctx, 'MAX', r.x + r.w - 8, cy + 0.3, 5.8, '#9fe8a0', 'right');
      else if (u.locked) text(ctx, 'locked', r.x + r.w - 8, cy + 0.3, 5, '#ffcf8a', 'right');
      else {
        if (u.build) OG.lodge.drawReq(ctx, u, r.x + 96, cy, hud._h); else if (u.mats && u.mats.length) OG.lodge.drawReq(ctx, u, r.x + 122, cy, hud._h);
        text(ctx, String(u.cost), r.x + r.w - 8, cy + 0.3, 6.4, can ? '#ffe28a' : '#ff9d8a', 'right');
        if (u.style) text(ctx, '\u2605', r.x + r.w - 13 - tw(ctx, String(u.cost), 6.4), cy + 0.4, 6.4, '#ffe070', 'center'); else OG.drawClam(ctx, r.x + r.w - 14 - tw(ctx, String(u.cost), 6.4), cy + 2.4, 0.66, undefined, true);
      }
    });
    const su = G.rows[G.sel] || G.rows[0];
    text(ctx, G.shopMsgT > 0 ? G.shopMsg : su ? su.desc : '', VW / 2, 129, 5.8, G.shopMsgT > 0 ? '#ffb7a3' : '#dff3ff', 'center');
    const items = [['movec', 'Choose'], ['action', 'Buy'], ['pause', 'Close']];
    let total = -6; items.forEach((it) => { total += OG.glyphW(G.device, it[0], 1) + 3 + tw(ctx, it[1], 5) + 6; });
    let x = VW / 2 - total / 2;
    items.forEach((it) => { x += hint(ctx, G, it[0], it[1], x, 141, 5) + 6; });
    if (G.pages.length > 1) text(ctx, 'Left / right: switch pages', VW / 2, 151, 4.6, '#9fc3e3', 'center');
  };
  const BCOL = ['#8fdcf0', '#2f9a62', '#e0708f', '#8a7a4a', '#2a3a8a', '#c9a64a', '#cfe8f6'];
  hud.tabRect = (G, i) => { const n = G.pages.length, w = Math.min(38, Math.floor((212 - (n - 1) * 3) / n)), gap = 3, tot = n * w + (n - 1) * gap, x0 = VW / 2 - tot / 2; return { x: x0 + i * (w + gap), y: 29.5, w, h: 9.4 }; };
  hud.tabAt = (G, x, y) => { for (let i = 0; i < G.pages.length; i++) { const q = hud.tabRect(G, i); if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) return i; } return -1; };
  // Sharp Nose: little arrows at the screen edge pointing to food just out of sight
  hud.nose = function (ctx, G, t) {
    const RC = ['#f4c6d2', '#b58cd6', '#ff8a5a', '#e6e0ff', '#ff5a3a'];
    for (const n of G.nose || []) {
      const x = n.side < 0 ? 5 : VW - 5, a = 0.55 + 0.3 * Math.sin(t * 4 + n.y);
      ctx.save(); ctx.translate(x + n.side * Math.sin(t * 5) * 0.8, n.y); ctx.scale(-n.side, 1); ctx.globalAlpha = a;
      ctx.fillStyle = RC[n.rank] || '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(-3, -3.2); ctx.lineTo(2.6, 0); ctx.lineTo(-3, 3.2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  };
  hud._h = { text, panel, rr };
})();
