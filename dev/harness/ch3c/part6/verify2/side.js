// verify2: side views (the game paused, the camera placed by hand) to judge the seat (does the rider sit the saddle,
// full size, without clipping?), the tack (red saddle, bridle with teal shell trim), fresh vs tired on the body.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Marble', 'sunset', 1)));
  const fs = require('fs');
  const pose = async (name, f, arg) => {
    const info = await L.ev(page, f, arg);
    const url = await L.ev(page, () => { const d = window.__dive; d.ink.render(); return d.renderer.domElement.toDataURL('image/png'); });
    fs.writeFileSync(`${__dirname}/shots/side-${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
    return info;
  };
  // mounted, at the top, cruising; then paused with a side camera
  const ride = (e, under, sideK) => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, R = c.parts.ride, T = window.__T, cam = d.camera;
    if (!R.mounted) { R.place('near'); R.h.pos.set(-150, -0.4, -100); R.h.yaw = Math.PI / 2; for (let i = 0; i < 30; i++) { P.pos.set(R.h.pos.x - 1.5, -0.5, R.h.pos.z); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; B.tick(); } R.toggle(); for (let i = 0; i < 30; i++) B.tick(); }
    R.energy = e; T.on = true; T.my = 1; T.lx = 0; T.ly = under ? -0.6 : 0;
    for (let i = 0; i < (under ? 40 : 120); i++) B.tick();
    T.ly = 0; for (let i = 0; i < 20; i++) { d.input.state.lookIdle = 0; B.tick(); }
    T.on = false;
        const hh = R.h, fx = Math.sin(hh.yaw), fz = Math.cos(hh.yaw);
    cam.position.set(hh.pos.x + fz * 3.4 * sideK + fx * 0.4, hh.pos.y + 0.9, hh.pos.z - fx * 3.4 * sideK + fz * 0.4);
    cam.lookAt(hh.pos.x, hh.pos.y + 0.7, hh.pos.z); cam.updateMatrixWorld();
    const pg = d.penguin.root; pg.updateMatrixWorld(true);
    return { mounted: R.mounted, scale: pg.scale.toArray(), tack: hh.tack, y: +hh.pos.y.toFixed(2), py: +P.pos.y.toFixed(2), coat: hh.coat };
  };
  console.log('fresh', JSON.stringify(await pose('ride-fresh', ride, [1, false, 1])));
  console.log('tired', JSON.stringify(await pose('ride-tired', ride, [0.18, false, 1])));
  console.log('under', JSON.stringify(await pose('ride-under', ride, [1, true, -1])));
  // standing (not ridden): fresh vs tired, same view
  const stand = (e) => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, R = c.parts.ride, cam = d.camera;
    if (R.mounted) R.dismount('t'); for (let i = 0; i < 5; i++) B.tick();
    R.energy = e; R.place('near');
    for (let i = 0; i < 150; i++) { P.pos.set(-120, -1.6, -96); P.vel.set(0, 0, 0); P.yaw = Math.PI; B.tick(); R.h.pos.set(-114, -1.6, -100); R.h.yaw = Math.PI / 2; R.h.vel?.set(0, 0, 0); R.h.tgt?.copy(R.h.pos); }
        cam.position.set(-114, -1.0, -95.5); cam.lookAt(-114, -1.3, -100); cam.updateMatrixWorld();
    return { mood: R.h.moodName, tired: R.h.mood.tired };
  };
  console.log('sfresh', JSON.stringify(await pose('stand-fresh', stand, 1)));
  console.log('stired', JSON.stringify(await pose('stand-tired', stand, 0.1)));
  L.summary(h);
};
