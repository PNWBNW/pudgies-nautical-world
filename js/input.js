// Input: a floating left-thumb stick, right-thumb look drag, two buttons;
// keyboard and mouse mirror it on a desktop.
export function createInput({ surface, stickEl, knobEl, stick2El, knob2El, btnA, btnB }) {
  const state = {
    moveX: 0, moveY: 0, moving: false,   // stick: x = turn, y = forward (+) / back (-)
    lookDX: 0, lookDY: 0,                // pixels dragged since last read (mouse)
    lookX: 0, lookY: 0,                  // right stick: x = turn, y = tilt up (+) / down (-)
    lookIdle: 99,                        // seconds since the last look input
    a: { down: false, pressed: false, released: false, heldFor: 0 },
    b: { down: false, pressed: false, released: false, heldFor: 0 },
    enabled: false,
  };
  const keys = new Set();
  let stickId = null, stickOX = 0, stickOY = 0, touchX = 0, touchY = 0;
  let lookId = null, lookX = 0, lookY = 0, lookTouch = false, lookOX = 0, lookOY = 0, aimX = 0, aimY = 0;
  const STICK_R = 58;

  function setBtn(btn, down) {
    if (down && !btn.down) btn.pressed = true;
    if (!down && btn.down) btn.released = true;
    btn.down = down;
  }

  function showStick(x, y) {
    stickEl.style.opacity = '1';
    stickEl.style.transform = `translate(${x - STICK_R}px, ${y - STICK_R}px)`;
  }
  function moveKnob(dx, dy) { knobEl.style.transform = `translate(${dx}px, ${dy}px)`; }

  surface.addEventListener('pointerdown', (e) => {
    if (!state.enabled) return;
    const leftSide = e.clientX < window.innerWidth * 0.5;
    if (e.pointerType !== 'mouse' && leftSide && stickId === null) {
      stickId = e.pointerId; stickOX = e.clientX; stickOY = e.clientY; touchX = 0; touchY = 0;
      showStick(stickOX, stickOY); moveKnob(0, 0);
    } else if (lookId === null) {
      lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY;
      lookTouch = e.pointerType !== 'mouse'; lookOX = e.clientX; lookOY = e.clientY; aimX = aimY = 0;
      if (lookTouch) { stick2El.style.opacity = '1'; stick2El.style.transform = `translate(${lookOX - STICK_R}px, ${lookOY - STICK_R}px)`; knob2El.style.transform = 'translate(0px, 0px)'; }
    } else return;
    try { surface.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
    e.preventDefault();
  });
  surface.addEventListener('pointermove', (e) => {
    if (e.pointerId === stickId) {
      let dx = e.clientX - stickOX, dy = e.clientY - stickOY;
      const len = Math.hypot(dx, dy);
      if (len > STICK_R) {
        // let the base follow the thumb so it never runs out of travel
        stickOX += dx * (1 - STICK_R / len); stickOY += dy * (1 - STICK_R / len);
        dx *= STICK_R / len; dy *= STICK_R / len;
        showStick(stickOX, stickOY);
      }
      touchX = dx / STICK_R; touchY = -dy / STICK_R;
      moveKnob(dx, dy);
    } else if (e.pointerId === lookId) {
      if (lookTouch) {
        let dx = e.clientX - lookOX, dy = e.clientY - lookOY;
        const len = Math.hypot(dx, dy);
        if (len > STICK_R) {
          lookOX += dx * (1 - STICK_R / len); lookOY += dy * (1 - STICK_R / len);
          dx *= STICK_R / len; dy *= STICK_R / len;
          stick2El.style.transform = `translate(${lookOX - STICK_R}px, ${lookOY - STICK_R}px)`;
        }
        aimX = dx / STICK_R; aimY = -dy / STICK_R;
        knob2El.style.transform = `translate(${dx}px, ${dy}px)`;
      } else {
        state.lookDX += e.clientX - lookX; state.lookDY += e.clientY - lookY;
        lookX = e.clientX; lookY = e.clientY;
      }
      state.lookIdle = 0;
    }
  });
  const end = (e) => {
    if (e.pointerId === stickId) { stickId = null; touchX = 0; touchY = 0; stickEl.style.opacity = '0'; }
    if (e.pointerId === lookId) { lookId = null; aimX = aimY = 0; stick2El.style.opacity = '0'; }
  };
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);
  surface.addEventListener('contextmenu', (e) => e.preventDefault());

  function bindButton(el, btn) {
    let id = null;
    el.addEventListener('pointerdown', (e) => {
      if (!state.enabled) return;
      id = e.pointerId; setBtn(btn, true); el.classList.add('down');
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
      e.preventDefault(); e.stopPropagation();
    });
    const up = (e) => { if (e.pointerId === id) { id = null; setBtn(btn, false); el.classList.remove('down'); } };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  bindButton(btnA, state.a);
  bindButton(btnB, state.b);

  const KEY_A = ['Space'], KEY_B = ['ShiftLeft', 'ShiftRight', 'KeyE'];
  window.addEventListener('keydown', (e) => {
    if (!state.enabled) return;
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (KEY_A.includes(e.code)) setBtn(state.a, true);
    if (KEY_B.includes(e.code)) setBtn(state.b, true);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (KEY_A.includes(e.code)) setBtn(state.a, false);
    if (KEY_B.includes(e.code)) setBtn(state.b, false);
  });
  window.addEventListener('blur', () => { keys.clear(); setBtn(state.a, false); setBtn(state.b, false); });

  // Call once per frame before reading; call endFrame() after.
  function poll(dt) {
    let x = 0, y = touchY;   // the left thumb only swims forward and back; turning is the right thumb's job
    const k = (c) => keys.has(c);
    if (k('KeyA') || k('ArrowLeft')) x -= 1;
    if (k('KeyD') || k('ArrowRight')) x += 1;
    if (k('KeyW')) y += 1;
    if (k('KeyS')) y -= 1;
    // arrow up/down pitch the view on a keyboard
    let keyPitch = 0;
    if (k('ArrowUp') || k('KeyR')) keyPitch += 1;
    if (k('ArrowDown') || k('KeyF')) keyPitch -= 1;
    if (keyPitch) { state.lookDY -= keyPitch * 420 * dt; state.lookIdle = 0; }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    const dead = 0.12;
    state.moveX = Math.abs(x) < dead ? 0 : x;
    state.moveY = Math.abs(y) < dead ? 0 : y;
    state.moving = stickId !== null || len > dead;
    const dz = 0.14;
    state.lookX = Math.abs(aimX) < dz ? 0 : aimX; state.lookY = Math.abs(aimY) < dz ? 0 : aimY;
    if (state.lookX || state.lookY) state.lookIdle = 0;
    state.lookIdle += dt;
    for (const b of [state.a, state.b]) b.heldFor = b.down ? b.heldFor + dt : 0;
  }
  function endFrame() {
    state.lookDX = 0; state.lookDY = 0;
    state.a.pressed = state.a.released = false;
    state.b.pressed = state.b.released = false;
  }
  function reset() {
    keys.clear(); stickId = null; lookId = null; touchX = touchY = 0; aimX = aimY = 0;
    stickEl.style.opacity = '0'; stick2El.style.opacity = '0';
    setBtn(state.a, false); setBtn(state.b, false); endFrame();
  }
  return { state, poll, endFrame, reset };
}
