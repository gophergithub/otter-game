// Game loop: otter movement, camera, bubbles. Rendering of the world lives in art.js.
(function () {
  'use strict';
  const OG = window.OG;
  const { VW, VH, W, H, SURF, MAXCX, MAXCY } = OG.C;
  OG.VERSION = '0.1.0';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  function resize() {
    const s = Math.min(innerWidth / VW, innerHeight / VH);
    canvas.style.width = Math.floor(VW * s) + 'px';
    canvas.style.height = Math.floor(VH * s) + 'px';
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', resize);
  resize();

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const frames = OG.makeOtterFrames();

  const MAXV = 62, BOOST = 1.7;
  const otter = { x: 330, y: 80, vx: 0, vy: 0, face: 1, anim: 0, moving: false, boosting: false };
  const cam = { x: 0, y: 0, ix: 0, iy: 0 };
  const bubbles = [];
  const ventTimers = OG.vents.map(() => Math.random());
  let trailT = 0, breathT = 2;

  function addBubble(x, y, r, vy) {
    if (bubbles.length < 140) bubbles.push({ x, y, r, vy, ph: Math.random() * 6.28 });
  }

  function camTarget() {
    return {
      x: clamp(otter.x - VW / 2 + otter.face * 22, 0, MAXCX),
      y: clamp(otter.y - VH / 2 + 8, 0, MAXCY),
    };
  }
  (function initCam() {
    const c = camTarget();
    cam.x = c.x; cam.y = c.y;
    cam.ix = Math.round(cam.x); cam.iy = Math.round(cam.y);
  })();

  function update(dt, t) {
    const inp = OG.input;
    inp.update();
    const mag = Math.hypot(inp.x, inp.y);
    const o = otter;
    o.boosting = inp.boost;
    const sp = MAXV * (inp.boost ? BOOST : 1);
    const k = 1 - Math.exp(-(mag > 0 ? 6 : 2.5) * dt);
    o.vx += (inp.x * sp - o.vx) * k;
    o.vy += (inp.y * sp - o.vy) * k;
    if (mag === 0) o.vy -= 22 * dt; // gentle buoyancy: drift up when idle
    o.x = clamp(o.x + o.vx * dt, 72, W - 14);
    o.y = o.y + o.vy * dt;
    const floor = OG.floorY(o.x) - 8;
    if (o.y > floor) { o.y = floor; if (o.vy > 0) o.vy = 0; }
    if (o.y < SURF - 1) { o.y = SURF - 1; if (o.vy < 0) o.vy = 0; }
    if (Math.abs(inp.x) > 0.15) o.face = inp.x > 0 ? 1 : -1;

    const speed = Math.hypot(o.vx, o.vy);
    o.moving = speed > 6;
    o.anim += dt * (o.moving ? 3 + speed * 0.09 : 1.2);

    // bubbles: boost trail, occasional breath, seafloor vents
    trailT -= dt;
    if (o.boosting && speed > 30 && trailT <= 0) {
      trailT = 0.05;
      addBubble(o.x - o.face * 16, o.y + (Math.random() - 0.5) * 6, Math.random() < 0.5 ? 1 : 2, 16 + Math.random() * 10);
    }
    breathT -= dt;
    if (breathT <= 0) {
      breathT = 2 + Math.random() * 3;
      if (o.y > SURF + 8) addBubble(o.x + o.face * 14, o.y - 2, 1, 14 + Math.random() * 8);
    }
    OG.vents.forEach((v, i) => {
      ventTimers[i] -= dt;
      if (ventTimers[i] <= 0) {
        ventTimers[i] = 0.25 + Math.random() * 0.5;
        addBubble(v.x + (Math.random() - 0.5) * 4, v.y, Math.random() < 0.6 ? 1 : 2, 14 + Math.random() * 10);
      }
    });
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y -= b.vy * dt;
      b.x += Math.sin(t * 3 + b.ph) * 6 * dt;
      if (b.y < SURF + 1) bubbles.splice(i, 1);
    }

    // camera follows with a little smoothing
    const c = camTarget();
    const ck = 1 - Math.exp(-5 * dt);
    cam.x += (c.x - cam.x) * ck;
    cam.y += (c.y - cam.y) * ck;
    cam.ix = Math.round(cam.x);
    cam.iy = Math.round(cam.y);
  }

  function drawBubbles() {
    ctx.fillStyle = '#e9fbff';
    for (const b of bubbles) {
      const x = Math.round(b.x - cam.ix), y = Math.round(b.y - cam.iy);
      if (x < -4 || x > VW + 4 || y < -4 || y > VH + 4) continue;
      if (b.r === 1) ctx.fillRect(x, y, 1, 1);
      else { ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y + 1, 1, 1); ctx.fillRect(x + 2, y + 1, 1, 1); ctx.fillRect(x + 1, y + 2, 1, 1); }
    }
  }

  function drawOtter(t) {
    const o = otter;
    const bob = o.y < SURF + 6 && !o.moving ? Math.sin(t * 2.2) * 0.8 : 0;
    const sx = Math.round(o.x - cam.ix), sy = Math.round(o.y - cam.iy + bob);
    const tilt = Math.round(clamp(o.vy / MAXV, -1, 1) * 0.6 * 8) / 8;
    const img = frames[Math.floor(o.anim * 2) % 2];
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(o.face, 1);
    ctx.rotate(tilt);
    ctx.drawImage(img, -17, -9);
    ctx.restore();
  }

  function render(t) {
    OG.art.back(ctx, cam, t);
    OG.art.main(ctx, cam, t);
    drawBubbles();
    drawOtter(t);
    OG.art.surface(ctx, cam, t);
    OG.art.front(ctx, cam, t);
  }

  let last = performance.now(), time = 0;
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05); // rAF time can precede the first performance.now()
    last = now;
    time += dt;
    update(dt, time);
    render(time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Test hook for automated checks.
  OG._debug = { otter, cam, update, render, bubbles };
})();
