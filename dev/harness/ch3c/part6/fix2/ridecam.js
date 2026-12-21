// fix2: riding at the surface: does the rider hide the stallion's head? Projects its head (mouth anchor, and a point
// up its crest) and the rider and measures how much of the head's screen box the rider's covers; shots at cruise and a
// gallop, desktop and --mobile. RC="TOP_UP,SIDE,LOOK,LOOK_Y,BACK" tunes; TAG names the shots.
const L = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  const m = process.argv.includes('--mobile') ? '-m' : '';
  if (!m) await page.setViewportSize({ width: 1280, height: 720 });
  const tag = process.env.TAG || '';
  const shot = (n) => page.screenshot({ path: `${__dirname}/shots/${n}${tag}${m}.png` });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Clover', 'sky', 1)));
  const rc = (process.env.RC || '').split(',').filter(Boolean).map(Number);
  const meas = () => L.ev(page, () => {
    const d = window.__dive, P = d.P, c = window.__ch3, R = c.parts.ride, h = R.h, cm = d.camera, V = window.__b.V;
    const pg = d.penguin || null;
    const head = new V(); h.s.mouthAnchor.getWorldPosition(head);
    const hs = head.clone().project(cm), ps = P.pos.clone().project(cm), top = P.pos.clone().setY(P.pos.y + 0.55).project(cm);
    // the rider's screen half-width: its body is about 0.5 m round
    const side = new V().setFromMatrixColumn(cm.matrixWorld, 0).multiplyScalar(0.5).add(P.pos).project(cm);
    const rw = Math.abs(side.x - ps.x);
    const dx = Math.abs(hs.x - ps.x) / rw, dy = (hs.y - ps.y);
    return { head: [+hs.x.toFixed(2), +hs.y.toFixed(2)], rider: [+ps.x.toFixed(2), +ps.y.toFixed(2)], riderTop: +top.y.toFixed(2), clearX: +dx.toFixed(2), headAbove: hs.y > top.y, sp: +R.speed.toFixed(1), y: +h.pos.y.toFixed(2) };
  });
  await L.ev(page, (rc) => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, R = c.parts.ride, T = window.__T;
    if (rc.length >= 4) { Object.assign(R.TUNE, { CAM_TOP_UP: rc[0], CAM_TOP_SIDE: rc[1], CAM_TOP_LOOK: rc[2], CAM_TOP_LOOK_Y: rc[3] }); if (rc.length > 4) R.TUNE.CAM_TOP_BACK = rc[4]; }
    R.place('near'); R.h.pos.set(-150, -0.4, -150); R.h.yaw = 0.5; P.pos.set(-150, 0, -150); R.mount(null, { seated: true });
    T.on = true; T.my = 1; T.lx = 0.1; for (let i = 0; i < 150; i++) B.tick();
  }, rc);
  const cruise = await meas(); console.log('cruise', JSON.stringify(cruise));
  await shot('ridecam-cruise');
  await L.ev(page, () => { const d = window.__dive, B = window.__b; d.input.state.a.pressed = true; for (let i = 0; i < 20; i++) B.tick(); });
  const gal = await meas(); console.log('gallop', JSON.stringify(gal));
  await shot('ridecam-gallop');
  await L.ev(page, () => { const B = window.__b, T = window.__T; T.my = 0; T.lx = 0; for (let i = 0; i < 90; i++) B.tick(); });
  const still = await meas(); console.log('still', JSON.stringify(still));
  await shot('ridecam-still');
  for (const [n, r] of [['cruise', cruise], ['gallop', gal], ['standing', still]]) L.check(`${n} at the surface: its head clear of the rider (beside it by > 1.2 rider half-widths, or above its hat)`, r.clearX > 1.2 || r.headAbove, JSON.stringify(r));
  L.summary(h);
};
