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
      const x = m + 10 + i * 12;
      ctx.beginPath(); ctx.arc(x, py, 4.6, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill();
      const blink = G.fullFlash > 0 && Math.floor(t * 10) % 2 === 0;
      ctx.strokeStyle = blink ? '#ff8a8a' : 'rgba(255,255,255,0.32)'; ctx.lineWidth = 0.6; ctx.stroke();
      if (G.pouch[i]) OG.drawItem(ctx, G.pouch[i], x, py + 2.8, G.pouch[i] === 'crab' ? 0.55 : 0.62, t);
    }
    // shells
    panel(ctx, VW - m - 36, m, 36, 16);
    OG.drawClam(ctx, VW - m - 26, m + 11.5, 0.8, undefined, true);
    text(ctx, String(G.shells), VW - m - 4, m + 8.6, 8.5, '#ffe28a', 'right');

    // first-seconds control hint
    if (G.hintT > 0) {
      const a = Math.min(1, G.hintT / 1.5);
      ctx.globalAlpha = a;
      const line = G.device === 'pad' ? 'Swim: left stick    Boost: RT    Crack a shell: A    Pause: Start'
        : G.device === 'touch' ? 'Swim: drag left    Boost: yellow button    Crack: shell button'
        : 'Swim: WASD / arrows or hold mouse    Boost: Space    Crack a shell: E    Pause: Esc';
      text(ctx, line, VW / 2, VH - 9, 5.4, '#fff', 'center');
      ctx.globalAlpha = 1;
    }
    if (G.toastT > 0) {
      ctx.globalAlpha = Math.min(1, G.toastT);
      const w = 70; panel(ctx, VW / 2 - w / 2, 8, w, 12);
      text(ctx, G.toast, VW / 2, 14.3, 5.6, '#fff', 'center');
      ctx.globalAlpha = 1;
    }
  };

  // "press A to crack" bubble above the otter
  hud.prompt = function (ctx, x, y, G, t, type) {
    const by = y - 20 + Math.sin(t * 3) * 1;
    rr(ctx, x - 13, by - 6.5, 26, 13, 4); ctx.fillStyle = 'rgba(6,28,56,0.62)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5; ctx.stroke();
    OG.drawGlyph(ctx, x - 5.5, by, G.device, 'A', 1);
    OG.drawItem(ctx, type, x + 6.5, by + 3.4, type === 'crab' ? 0.55 : 0.62, t);
  };

  // timing ring for cracking: shrinking ring should meet the fixed target ring
  hud.ring = function (ctx, cx, cy, c, RT, R0, good) {
    if (c.ringT < 0) return;
    const p = Math.min(1, c.ringT / 1.25), r = R0 * (1 - p);
    const err = Math.abs(r - RT);
    const hot = err <= 2.2 ? 2 : err <= 5.5 ? 1 : 0;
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

  hud.title = function (ctx, G, t) {
    ctx.fillStyle = 'rgba(3,18,40,0.38)'; ctx.fillRect(0, 0, VW, VH);
    const y = 40 + Math.sin(t * 1.5) * 1.2;
    text(ctx, 'Otter Adventure', VW / 2, y, 22, '#fff4cf', 'center');
    const blink = 0.65 + 0.35 * Math.sin(t * 3);
    ctx.globalAlpha = blink;
    OG.drawGlyph(ctx, VW / 2 - 40, 150, G.device, 'A', 1.2);
    text(ctx, G.device === 'pad' ? 'Press A to start' : G.device === 'touch' ? 'Tap to start' : 'Press E, Space or click', VW / 2 - 32, 150.4, 8, '#fff', 'left');
    ctx.globalAlpha = 1;
    text(ctx, 'F: fullscreen', VW - 6, VH - 6, 4.6, 'rgba(255,255,255,0.7)', 'right');
  };

  hud.pause = function (ctx, G, t) {
    ctx.fillStyle = 'rgba(3,18,40,0.55)'; ctx.fillRect(0, 0, VW, VH);
    text(ctx, 'Paused', VW / 2, 70, 20, '#fff', 'center');
    text(ctx, G.device === 'pad' ? 'Press Start to keep swimming' : 'Press Esc to keep swimming', VW / 2, 98, 7.5, '#dff3ff', 'center');
  };
})();
