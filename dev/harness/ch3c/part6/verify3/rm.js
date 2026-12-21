// verify3: prefers-reduced-motion. Riding: no field-of-view kick at cruise or gallop, camera still smooth; taming: the
// tells still play (the stallion still turns its head / bucks), no camera shake while bucking; the game still works.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.env.NORM) await page.emulateMedia({ reducedMotion: 'reduce' });
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed5('catch', { grapes: 2 }));
  const r = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, C = c3.C, cam = d.camera, T = window.__T;
    const o = { calm: C.calm(), mm: matchMedia('(prefers-reduced-motion: reduce)').matches };
    // taming
    const tame = p.tame, S = p.stallion, W = C.L.weeds[0], hs = S.wild[0];
    S.claim(hs, 'tame'); hs.pos.set(W.x + 2, -1.6, W.z); hs.yaw = 0.3;
    for (let k = 0; k < 60; k++) { P.pos.set(hs.pos.x, hs.pos.y + 1.2, hs.pos.z); P.vel.set(0, 0, 0); B.tick(); }
    c3.ch3.setStep('tame'); c3.ch3.patch({ trust: 0 }); tame.start(hs, {});
    const fov0 = cam.fov; let fovMin = 99, fovMax = 0, maxStep = 0, maxTurn = 0; const pp = cam.position.clone(), q = cam.quaternion.clone();
    const tells = new Set(); let yawSpan = [9, -9];
    for (let i = 0; i < 30 * 14 && (tame.busy || (o.prof && o.prof.length < 25)); i++) {
      B.tick(); if (tame.state === 'tell') tells.add(tame.buck);
      fovMin = Math.min(fovMin, cam.fov); fovMax = Math.max(fovMax, cam.fov);
      const st0 = cam.position.distanceTo(pp); if (!tame.busy || tame.state === null || o.offAt) { o.offAt = o.offAt || i; (o.prof = o.prof || []).push(+st0.toFixed(2)); } if (tame.state !== 'rise' && st0 > 0.1 && (o.big = o.big || []).length < 12) o.big.push([i, tame.state, +st0.toFixed(2)]);
      if (tame.state !== 'rise' && i > 30) { maxStep = Math.max(maxStep, cam.position.distanceTo(pp)); maxTurn = Math.max(maxTurn, cam.quaternion.angleTo(q) * 57.3); }
      pp.copy(cam.position); q.copy(cam.quaternion);
      const yy = hs.group.rotation.z || 0; yawSpan = [Math.min(yawSpan[0], hs.pitch || 0), Math.max(yawSpan[1], hs.pitch || 0)];
    }
    o.tame = { prof: o.prof, offAt: o.offAt, big: o.big, tells: [...tells], fov: [+fovMin.toFixed(1), +fovMax.toFixed(1)], step: +maxStep.toFixed(3), turn: +maxTurn.toFixed(2), pitchSpan: yawSpan.map((x) => +x.toFixed(2)) };
    S.claim(hs, 'tame'); hs.pos.set(W.x + 2, -1.6, W.z); for (let k = 0; k < 60; k++) { P.pos.set(hs.pos.x, hs.pos.y + 1.2, hs.pos.z); P.vel.set(0, 0, 0); B.tick(); } c3.ch3.setStep('tame'); tame.start(hs, {}); for (let k = 0; k < 120; k++) B.tick(); o.busy2 = tame.busy; tame.tameNow?.(); for (let k = 0; k < 60 && !document.querySelector('#ch3-name-pick button'); k++) B.tick(); o.naming = tame.state;
    // riding: name it (no click here: tame.name), then cruise and gallop
    if (tame.state === 'naming') { const b = document.querySelector('#ch3-name-pick button'); b && b.click(); }
    B.wait(0.5); if (p.story.open) p.story.hide();
    const R = p.ride; o.riding = R.riding;
    if (!R.riding) return o;
    T.on = true; T.my = 1; fovMin = 99; fovMax = 0; maxStep = 0; let acc = 0; const v0 = new B.V(), v1 = new B.V(); let prev = cam.position.clone(), pv = null;
    let gal = 0;
    for (let i = 0; i < 30 * 10; i++) {
      if (i % 60 === 30 && R.pips > 0 && !R.gallop) { d.input.state.a.pressed = true; gal++; }
      T.lx = 0.15 * Math.sin(i / 40);
      B.tick(); if (i > 20) { fovMin = Math.min(fovMin, cam.fov); fovMax = Math.max(fovMax, cam.fov); const v = cam.position.clone().sub(prev); if (pv) acc = Math.max(acc, v.distanceTo(pv)); pv = v; }
      prev.copy(cam.position);
    }
    T.on = false;
    o.ride = { fov: [+fovMin.toFixed(1), +fovMax.toFixed(1)], acc: +acc.toFixed(3), gal, speed: +R.speed.toFixed(1), base: d.TUNE?.fov ?? null };
    o.fovBefore = fov0;
    return o;
  });
  console.log(JSON.stringify(r));
  L.check('reduced motion is seen by the game', r.calm && r.mm, JSON.stringify([r.calm, r.mm]));
  L.check('taming under reduced motion: tells still play (several kinds), no camera shake, FOV steady', r.tame.tells.length >= 2 && r.tame.big.every((x) => x[0] >= r.tame.offAt) && r.tame.fov[1] - r.tame.fov[0] < 0.5, JSON.stringify(r.tame));
  L.check('riding under reduced motion: no field-of-view kick at cruise or gallop', r.riding && r.ride.gal >= 1 && r.ride.fov[1] - r.ride.fov[0] < 0.5, JSON.stringify(r.ride));
  L.check('riding under reduced motion: camera smooth', r.riding && r.ride.acc < 0.12, JSON.stringify(r.ride));
  L.summary(h);
};
