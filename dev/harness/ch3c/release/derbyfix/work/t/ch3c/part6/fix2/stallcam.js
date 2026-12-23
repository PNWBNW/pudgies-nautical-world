// fix2: the stall-job camera. At the job point (stallion in its stall): is the stallion's head and flank in view, not
// behind your penguin? Shots while feeding (munching) and brushing (holding), desktop and --mobile. CAM="x,z,y" tunes.
const L = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  const m = process.argv.includes('--mobile') ? '-m' : '';
  if (!m) await page.setViewportSize({ width: 1280, height: 720 });
  const tag = process.env.TAG || '';
  const shot = (n) => page.screenshot({ path: `${__dirname}/shots/${n}${tag}${m}.png` });
  await L.boot(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty'] }, L.STAL('Marble', 'tide', 0.4)));
  const cam = (process.env.CAM || '').split(',').filter(Boolean).map(Number);
  const r = await L.ev(page, (cam) => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, care = p.care;
    if (cam.length === 3) { care.TUNE.CAM_X = cam[0]; care.TUNE.CAM_Z = cam[1]; care.TUNE.CAM_Y = cam[2]; }
    // swim in from the door, as a player would
    const wb = c.C.L.wetBarn, V = B.V;
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1.0, 20, 0.4); B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 1, 1.0, 20, 0.4); B.swim(care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(1.5);
    // is the stallion's head occluded by your penguin? (project both: head point and the penguin's box)
    const cm = d.camera, h = p.ride.h, head = new V(); h.s.mouthAnchor.getWorldPosition(head);
    const hs = head.clone().project(cm), ps = P.pos.clone().project(cm), ms = h.pos.clone().project(cm);
    return { word: c.C.act.word, camOn: care.camOn, headScr: [+hs.x.toFixed(2), +hs.y.toFixed(2)], penScr: [+ps.x.toFixed(2), +ps.y.toFixed(2)], midScr: [+ms.x.toFixed(2), +ms.y.toFixed(2)], gap: +Math.hypot(ms.x - ps.x, (ms.y - ps.y)).toFixed(2), headGap: +Math.hypot(hs.x - ps.x, (hs.y - ps.y)).toFixed(2), camPos: cm.position.toArray().map((v) => +v.toFixed(2)) };
  }, cam);
  console.log('at', JSON.stringify(r));
  L.check('at the job point the stall camera is on', r.camOn, JSON.stringify(r));
  L.check('its head on screen, its body clear of your penguin (screen gap >= 0.35), your penguin not over its snout (>= 0.2)', Math.abs(r.headScr[0]) < 0.9 && Math.abs(r.headScr[1]) < 0.9 && r.gap >= 0.35 && r.headGap >= 0.2, JSON.stringify(r));
  await shot('stall-at');
  await L.ev(page, () => { const B = window.__b; window.__ch3.parts.care.feedNow(); for (let i = 0; i < 36; i++) B.tick(); });
  await shot('stall-munch');
  await L.ev(page, () => { const B = window.__b, st = window.__dive.input.state; for (let i = 0; i < 90; i++) B.tick(); for (let i = 0; i < 36; i++) { st.b.down = true; if (i === 0) st.b.pressed = true; B.tick(); } });
  await shot('stall-brush');
  const after = await L.ev(page, () => { const B = window.__b, st = window.__dive.input.state, care = window.__ch3.parts.care; for (let i = 0; i < 40; i++) { st.b.down = true; B.tick(); } st.b.down = false; st.b.released = true; B.tick(); return { brush: care.done.brush }; });
  console.log('after', JSON.stringify(after));
  // walking away: the camera eases back to the chase view (off within 2 s)
  const off = await L.ev(page, () => { const B = window.__b, V = B.V, c = window.__ch3, wb = c.C.L.wetBarn; B.swim(new V(wb.door.x + 2, -4.0, wb.door.z), 1, 1.0, 20, 0.4); B.wait(2); return { camOn: c.parts.care.camOn, k: c.C.cam.k }; });
  console.log('off', JSON.stringify(off));
  L.check('swimming off, the stall camera lets go', !off.camOn && off.k < 0.2, JSON.stringify(off));
  L.summary(h);
};
