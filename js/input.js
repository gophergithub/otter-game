// Input: Xbox/standard gamepad, keyboard, mouse (hold to swim toward the cursor), and touch.
// Exposes OG.input. Call OG.input.update() once per frame, then read:
//   x, y            movement, -1..1 (already deadzoned)
//   lookX, lookY    right stick, for camera look-ahead
//   boost           held
//   *Pressed        one-frame edges: action, boost, click, pause, fs (fullscreen), any
//   device          'pad' | 'kb' | 'touch' (last used; decides which button glyphs to show)
//   source          which device is driving movement right now ('mouse' matters for crack mode)
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const inp = (OG.input = {
    x: 0, y: 0, lookX: 0, lookY: 0, moveStrength: 0, source: 'none',
    boost: false, action: false,
    actionPressed: false, boostPressed: false, clickPressed: false, throwPressed: false, mutePressed: false, dashPressed: false, shieldPressed: false, sonarPressed: false, sonarHeld: false,
    pausePressed: false, fsPressed: false, anyPressed: false, helpPressed: false, legendPressed: false, mouseMoved: false, mouse: null,
    device: 'kb', padConnected: false, padEvent: null,
  });

  const keys = {};
  const pq = { dash: false, shield: false, sonar: false, mute: false, throw: false, action: false, boost: false, click: false, pause: false, fs: false, any: false, help: false, legend: false };
  const mouse = { x: 0, y: 0, down: false };
  inp.mouse = mouse;
  let mouseMovedFlag = false;

  // ---------- keyboard ----------
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    inp.device = 'kb';
    if (!e.repeat) {
      pq.any = true;
      if (e.code === 'KeyE' || e.code === 'Enter') pq.action = true;
      if (e.code === 'Space') pq.boost = true;
      if (e.code === 'KeyQ' || e.code === 'KeyR') pq.throw = true;
      if (e.code === 'Escape' || e.code === 'KeyP') pq.pause = true;
      if (e.code === 'KeyZ') pq.dash = true;
      if (e.code === 'KeyX') pq.shield = true;
      if (e.code === 'KeyC') pq.sonar = true;
      if (e.code === 'KeyF') pq.fs = true;
      if (e.code === 'KeyM') pq.mute = true;
      if (e.code === 'KeyH' || e.code === 'F1') pq.help = true;
      if (e.code === 'KeyL') pq.legend = true;
    }
    keys[e.code] = true;
    if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'F1') e.preventDefault();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });

  // ---------- pointer (mouse + touch) ----------
  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  const boostBtn = document.getElementById('boost');
  const actBtn = document.getElementById('act');
  const TRAVEL = 46;
  let stickId = null, boostId = null, actId = null, ox = 0, oy = 0, tx = 0, ty = 0;

  const placeStick = (x, y) => { stick.style.left = x + 'px'; stick.style.top = y + 'px'; };
  const restStick = () => placeStick(Math.max(110, innerWidth * 0.12), innerHeight - 110);
  const setKnob = (dx, dy) => { knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
  function releaseStick() { stickId = null; tx = ty = 0; stick.classList.remove('active'); setKnob(0, 0); restStick(); }
  function releaseBoost() { boostId = null; boostBtn.classList.remove('down'); }
  function releaseAct() { actId = null; actBtn.classList.remove('down'); }
  restStick();
  addEventListener('resize', () => { if (stickId === null) restStick(); });

  document.addEventListener('pointerdown', (e) => {
    pq.any = true;
    if (e.pointerType === 'mouse') {
      inp.device = 'kb';
      mouse.x = e.clientX; mouse.y = e.clientY; mouseMovedFlag = true;
      if (e.button === 0) { mouse.down = true; pq.click = true; }
      if (e.button === 2) pq.action = true;
      return;
    }
    inp.device = 'touch';
    document.body.classList.add('touch');
    if (boostBtn.contains(e.target)) { boostId = e.pointerId; boostBtn.classList.add('down'); pq.boost = true; e.preventDefault(); return; }
    if (actBtn.contains(e.target)) { actId = e.pointerId; actBtn.classList.add('down'); pq.action = true; pq.click = true; e.preventDefault(); return; }
    if (stickId === null && e.clientX < innerWidth * 0.62) {
      stickId = e.pointerId; ox = e.clientX; oy = e.clientY;
      placeStick(ox, oy); stick.classList.add('active'); setKnob(0, 0); tx = ty = 0;
      try { document.documentElement.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouseMovedFlag = true; return; }
    if (e.pointerId !== stickId) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > TRAVEL) { dx = (dx / d) * TRAVEL; dy = (dy / d) * TRAVEL; }
    setKnob(dx, dy); tx = dx / TRAVEL; ty = dy / TRAVEL;
    e.preventDefault();
  }, { passive: false });

  function up(e) {
    if (e.pointerType === 'mouse') { if (e.button === 0 || e.type === 'pointercancel') mouse.down = false; return; }
    if (e.pointerId === stickId) releaseStick();
    if (e.pointerId === boostId) releaseBoost();
    if (e.pointerId === actId) releaseAct();
  }
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    mouse.down = false; releaseStick(); releaseBoost(); releaseAct();
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  // ---------- gamepad (standard mapping: Xbox 360/One/Series pads on Chrome) ----------
  addEventListener('gamepadconnected', () => { inp.padConnected = true; inp.padEvent = 'connected'; prev.length = 0; });
  addEventListener('gamepaddisconnected', () => {
    const still = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).some((g) => g && g.connected);
    inp.padConnected = still;
    if (!still) inp.padEvent = 'disconnected';
  });

  const prev = [];
  addEventListener('focus', () => { prev.length = 0; });
  document.addEventListener('visibilitychange', () => { prev.length = 0; });
  function dz(x, y) {
    const m = Math.hypot(x, y);
    if (m < 0.2) return [0, 0];
    const s = (Math.min(m, 1) - 0.2) / 0.8 / m;
    return [x * s, y * s];
  }
  function pollPad() {
    // Look at every connected pad every frame (a reconnected pad can show up at a new index)
    // and merge them, so a controller that drops out and comes back is picked up again.
    const list = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    const pads = list.filter((g) => g && g.connected);
    if (!pads.length) { if (inp.padConnected) { inp.padConnected = false; inp.padEvent = 'disconnected'; prev.length = 0; } return null; }
    if (!inp.padConnected) { inp.padConnected = true; inp.padEvent = 'connected'; prev.length = 0; }
    const n = Math.max(...pads.map((g) => g.buttons.length));
    const now = [];
    for (let i = 0; i < n; i++) now[i] = pads.some((g) => g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
    const axis = (i) => pads.reduce((best, g) => (Math.abs(g.axes[i] || 0) > Math.abs(best) ? g.axes[i] : best), 0);
    const edge = (i) => !!(now[i] && !prev[i]);
    const held = (i) => !!now[i];
    let [x, y] = dz(axis(0), axis(1));
    const [lx, ly] = dz(axis(2), axis(3));
    if (held(14)) x -= 1; if (held(15)) x += 1; if (held(12)) y -= 1; if (held(13)) y += 1; // d-pad
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    const r = {
      x, y, lx, ly,
      boost: held(1) || held(7),
      boostEdge: edge(1) || edge(7),
      dashEdge: edge(4), shieldEdge: edge(5), sonarEdge: edge(6), sonarHeld: held(6),
      actionEdge: edge(0), throwEdge: edge(2),
      startEdge: edge(9), backEdge: edge(8), helpEdge: edge(3), legendEdge: edge(12),
      anyEdge: now.some((v, i) => v && !prev[i]),
      active: Math.hypot(x, y) > 0.05 || now.some(Boolean),
    };
    for (let i = 0; i < n; i++) prev[i] = now[i];
    return r;
  }

  inp.rumble = function (weak, strong, ms) {
    try {
      const list = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const g of list) {
        if (g && g.connected && g.vibrationActuator) {
          g.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: ms, weakMagnitude: weak, strongMagnitude: strong });
          break;
        }
      }
    } catch (_) {}
  };

  // ---------- per-frame ----------
  inp.update = function () {
    inp.mutePressed = pq.mute; inp.throwPressed = pq.throw; inp.actionPressed = pq.action; inp.boostPressed = pq.boost; inp.clickPressed = pq.click;
    inp.dashPressed = pq.dash; inp.shieldPressed = pq.shield; inp.sonarPressed = pq.sonar;
    inp.pausePressed = pq.pause; inp.fsPressed = pq.fs; inp.anyPressed = pq.any; inp.helpPressed = pq.help; inp.legendPressed = pq.legend;
    pq.dash = pq.shield = pq.sonar = false;
    pq.mute = pq.throw = pq.action = pq.boost = pq.click = pq.pause = pq.fs = pq.any = pq.help = pq.legend = false;
    inp.mouseMoved = mouseMovedFlag; mouseMovedFlag = false;

    let kx = 0, ky = 0;
    if (keys.ArrowLeft || keys.KeyA) kx -= 1;
    if (keys.ArrowRight || keys.KeyD) kx += 1;
    if (keys.ArrowUp || keys.KeyW) ky -= 1;
    if (keys.ArrowDown || keys.KeyS) ky += 1;
    let km = Math.hypot(kx, ky); if (km > 1) { kx /= km; ky /= km; }
    let boost = !!(keys.Space || keys.ShiftLeft || keys.ShiftRight) || boostId !== null;

    // mouse: hold left button to swim toward the cursor
    let mx = 0, my = 0;
    if (mouse.down && OG.otterScreenPx) {
      const o = OG.otterScreenPx();
      const dx = mouse.x - o.x, dy = mouse.y - o.y, d = Math.hypot(dx, dy);
      const reach = Math.max(60, o.scale * 22);
      const m = Math.min(1, Math.max(0, d - o.scale * 3) / reach);
      if (d > 0) { mx = (dx / d) * m; my = (dy / d) * m; }
    }

    const pad = pollPad();
    let sonarHeld = !!keys.KeyC;
    let lookX = 0, lookY = 0;
    if (pad) {
      lookX = pad.lx; lookY = pad.ly;
      boost = boost || pad.boost;
      if (pad.boostEdge) inp.boostPressed = true;
      if (pad.actionEdge) inp.actionPressed = true;
      if (pad.throwEdge) inp.throwPressed = true;
      if (pad.dashEdge) inp.dashPressed = true;
      if (pad.shieldEdge) inp.shieldPressed = true;
      if (pad.sonarEdge) inp.sonarPressed = true;
      sonarHeld = sonarHeld || pad.sonarHeld;
      if (pad.startEdge) inp.pausePressed = true;
      if (pad.backEdge) inp.fsPressed = true;
      if (pad.helpEdge) inp.helpPressed = true;
      if (pad.legendEdge) inp.legendPressed = true;
      if (pad.anyEdge) inp.anyPressed = true;
      if (pad.active) inp.device = 'pad';
    }

    // the strongest source wins
    const cands = [
      ['pad', pad ? pad.x : 0, pad ? pad.y : 0],
      ['kb', kx, ky],
      ['touch', tx, ty],
      ['mouse', mx, my],
    ];
    let best = ['none', 0, 0], bm = 0.05;
    for (const c of cands) { const m = Math.hypot(c[1], c[2]); if (m > bm) { bm = m; best = c; } }
    inp.source = best[0]; inp.x = best[1]; inp.y = best[2];
    inp.moveStrength = Math.hypot(inp.x, inp.y);
    inp.lookX = lookX; inp.lookY = lookY;
    inp.boost = boost; inp.sonarHeld = sonarHeld;
  };
})();
