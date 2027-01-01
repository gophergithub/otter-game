// Input: keyboard, floating touch joystick (mouse drag works too), gamepad.
// Exposes OG.input with x, y in -1..1 and boost (bool). Call OG.input.update() once per frame.
(function () {
  'use strict';
  const OG = (window.OG = window.OG || {});
  const inp = (OG.input = { x: 0, y: 0, boost: false });

  const keys = {};
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });

  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  const boostBtn = document.getElementById('boost');
  const TRAVEL = 46; // knob travel in CSS px

  let stickId = null, boostId = null;
  let ox = 0, oy = 0; // stick origin
  let tx = 0, ty = 0; // stick output

  function placeStick(x, y) {
    stick.style.left = x + 'px';
    stick.style.top = y + 'px';
  }
  function restStick() {
    placeStick(Math.max(110, innerWidth * 0.12), innerHeight - 110);
  }
  function setKnob(dx, dy) {
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  function releaseStick() {
    stickId = null; tx = ty = 0;
    stick.classList.remove('active');
    setKnob(0, 0);
    restStick();
  }
  function releaseBoost() {
    boostId = null;
    boostBtn.classList.remove('down');
  }
  restStick();
  addEventListener('resize', () => { if (stickId === null) restStick(); });

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (boostBtn.contains(e.target)) {
      boostId = e.pointerId;
      boostBtn.classList.add('down');
      e.preventDefault();
      return;
    }
    if (stickId === null && e.clientX < innerWidth * 0.62) {
      stickId = e.pointerId;
      ox = e.clientX; oy = e.clientY;
      placeStick(ox, oy);
      stick.classList.add('active');
      setKnob(0, 0);
      tx = ty = 0;
      try { document.documentElement.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickId) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > TRAVEL) { dx = (dx / d) * TRAVEL; dy = (dy / d) * TRAVEL; }
    setKnob(dx, dy);
    tx = dx / TRAVEL; ty = dy / TRAVEL;
    e.preventDefault();
  }, { passive: false });

  function up(e) {
    if (e.pointerId === stickId) releaseStick();
    if (e.pointerId === boostId) releaseBoost();
  }
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    releaseStick(); releaseBoost();
  });
  // Stop iOS from treating long-press / gestures as page actions.
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  inp.update = function () {
    let x = 0, y = 0, b = false;
    if (keys.ArrowLeft || keys.KeyA) x -= 1;
    if (keys.ArrowRight || keys.KeyD) x += 1;
    if (keys.ArrowUp || keys.KeyW) y -= 1;
    if (keys.ArrowDown || keys.KeyS) y += 1;
    if (keys.Space || keys.ShiftLeft || keys.ShiftRight) b = true;

    x += tx; y += ty;

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p) continue;
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.2) { x += ax; y += ay; }
      const btn = (i) => p.buttons[i] && p.buttons[i].pressed;
      if (btn(14)) x -= 1;
      if (btn(15)) x += 1;
      if (btn(12)) y -= 1;
      if (btn(13)) y += 1;
      if (btn(0) || btn(1) || btn(7)) b = true;
    }

    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    if (m < 0.12) { x = 0; y = 0; }
    inp.x = x; inp.y = y;
    inp.boost = b || boostId !== null;
  };
})();
