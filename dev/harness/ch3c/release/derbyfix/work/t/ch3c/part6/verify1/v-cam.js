// The camera on hop on and hop off, from a clean start (the ride camera fully off), at 60 fps: the most it moves and turns
// in one frame, against the reference of swimming and turning at a full right thumb. Approaches: facing the way it
// faces, side-on (90 deg), and facing it (180 deg). Also the end of the first ride (rideback -> the Wet Barn door).
// node harness.js ch3c/part6/verify1/v-cam.js [--mobile]
const L = require('./vlib.js');
async function inPage() {
  const d = window.__dive, P = d.P, st = d.input.state, c = window.__ch3, p = c.parts, R = p.ride, T = window.__T, cam = d.camera;
  const dt = 1 / 60, tick = (n = 1) => { for (let i = 0; i < n; i++) d.step(dt); };
  const prev = cam.position.clone(), pq = cam.quaternion.clone();
  const measure = (n, f) => { let mp = 0, mr = 0, at = -1; prev.copy(cam.position); pq.copy(cam.quaternion); for (let i = 0; i < n; i++) { f?.(i); tick(); const dp = cam.position.distanceTo(prev), dr = cam.quaternion.angleTo(pq) * 180 / Math.PI; if (dr > mr) { mr = dr; at = i; } mp = Math.max(mp, dp); prev.copy(cam.position); pq.copy(cam.quaternion); } return { pos: +mp.toFixed(3), rot: +mr.toFixed(2), at }; };
  const out = {};
  const X = -150, Z = -150;
  // reference: swimming at the top, cruising, turning at a full right thumb
  T.on = true; T.my = 1; T.lx = 1;
  for (let i = 0; i < 60; i++) { P.pos.y = Math.min(P.pos.y, -0.4); tick(); }
  out.refSwimTurn = measure(60);
  T.lx = 0; T.my = 0;
  // reference 2: floating idle at the top for 3 s, then start swimming (main.js's own camera only)
  for (let i = 0; i < 180; i++) { P.pos.set(X + 20, -0.5, Z); P.vel.set(0, 0, 0); P.yaw = 0.3; P.pitch = 0; tick(); }
  out.refStartSwim = measure(60, (i) => { if (i === 0) T.my = 1; }); T.my = 0;
  for (const off of [0, Math.PI / 2, Math.PI]) {
    if (R.mounted) R.dismount();
    R.place('near'); R.h.pos.set(X, -0.85, Z); R.h.yaw = 0.3;
    // swim beside it for 3 s (the ride camera all the way off)
    for (let i = 0; i < 180; i++) { P.pos.set(X + Math.cos(0.3) * 2.6, -0.5, Z - Math.sin(0.3) * 2.6); P.vel.set(0, 0, 0); P.yaw = 0.3 + off; P.pitch = 0; R.h.pos.set(X, -0.85, Z); tick(); }
    const k0 = c.C.cam.k;
    R.toggle();
    const on = measure(150);
    // ride 2 s, then hop off
    T.my = 1; tick(120); T.my = 0; tick(60);
    R.toggle();
    const offm = measure(150);
    out['approach ' + Math.round(off * 180 / Math.PI)] = { k0: +k0.toFixed(3), on, off: offm };
  }
  T.on = false;
  return out;
}
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, L.installThumbs);
  const r = await L.run(page, inPage);
  console.log(JSON.stringify(r));
  const ref = r.refSwimTurn.rot; console.log('reference: swimming off from a float at the top', JSON.stringify(r.refStartSwim));
  for (const k of Object.keys(r).filter((k) => k.startsWith('approach'))) {
    L.check(`${k}: hop on, no frame turns more than 2x a full-thumb swim turn (${ref} deg) or moves > 0.5 m`, r[k].on.rot <= Math.max(2 * ref, 3) && r[k].on.pos <= 0.5, JSON.stringify(r[k].on));
    L.check(`${k}: hop off, likewise`, r[k].off.rot <= Math.max(2 * ref, 3) && r[k].off.pos <= 0.5, JSON.stringify(r[k].off));
  }
  L.summary(h);
};
