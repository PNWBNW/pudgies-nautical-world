// In the game: a swimmer who comes up to tread keeps their face where a treader's is (their paint moves with their pose),
// and the ghost of chapter one (a penguin too) still fits its glow. BASE=1 shows the old faces.
const L = require('../../../part6/lib.js'), WHO = process.env.BASE ? 'base' : 'now', MOB = process.argv.includes('--mobile') ? '-m' : '';
module.exports = async (page, h) => {
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const snap = (n) => page.screenshot({ path: `${__dirname}/shots/game/${n}${MOB}-${WHO}.png`, scale: 'css' });
  await L.gotoWV(page, h, L.seedStep('arrive')); await L.dive(page, 'snorkel');
  const at = (up) => page.evaluate((up) => { const d = window.__dive, P = d.P, f = window.__ch3.parts.cowboys.folk.dusty, ink = d.ink; if (window.__r0) ink.render = window.__r0; d.input.state.enabled = false;
    for (let i = 0; i < 150; i++) { P.pos.set(f.pos.x + 2.2, up ? -0.3 : -4.2, f.pos.z); P.vel.set(0, 0, 0); P.air = 60; d.step(1 / 30); }
    const s = window.__ch3.parts.story; if (s.open) s.hide(); d.penguin.root.visible = false;
    const a = f.mesh.rotation.y + 0.3, c = d.camera, y = f.mesh.position.y; c.position.set(f.mesh.position.x + Math.sin(a) * 4, y + 0.4, f.mesh.position.z + Math.cos(a) * 4); c.lookAt(f.mesh.position.x, y, f.mesh.position.z); c.updateMatrixWorld(); ink.render(); window.__r0 = window.__r0 || ink.render; ink.render = () => {};
    const u = f.near.material.userData.pgU, o = window.__ch3.parts.cowboys.folk.hollis.near.material.userData.pgU; return { pose: f.poseName || f.pose, y, face: u && u.pgHead ? Array.from(u.pgHead.value.elements).map((v) => +v.toFixed(4)) : null, own: !!u && u.pgHead !== o.pgHead }; }, up);
  const lo = await at(false); await snap('dusty-tread'); const hi = await at(true); await snap('dusty-swim'); console.log(JSON.stringify(lo), JSON.stringify(hi));
  if (WHO === 'now') { L.check('each person has their own face paint', lo.own && hi.own); L.check('the paint moves when Dusty comes up to tread', JSON.stringify(lo.face) !== JSON.stringify(hi.face)); }
  await L.goto(page, h, { score: 0, shells: 0, story: { step: 1, done: false, hints: 0 } }, 'reef'); await L.startDive(page, 'snorkel');
  const g = await page.evaluate(() => { const d = window.__dive, P = d.P, gh = d.story.ghost; P.pos.y = -4; P.vel.set(0, 0, 0); if (!gh.on) { gh.launch(() => P.pos.clone().add(new P.pos.constructor(1.2, 0, 4)), () => [P.pos.clone().add(new P.pos.constructor(8, 0, 30))]); } for (let i = 0; i < 90 && gh.opacity < 0.8; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); } const dx = gh.pos.x - P.pos.x, dz = gh.pos.z - P.pos.z; P.yaw = Math.atan2(dx, dz); for (let i = 0; i < 6; i++) d.step(1 / 60); document.getElementById('story').classList.add('hidden'); const c = d.camera; c.position.set(gh.pos.x + 3.6, gh.pos.y + 0.8, gh.pos.z + 3.2); c.lookAt(gh.pos); c.updateMatrixWorld(); d.ink.render(); d.ink.render = () => {}; return { on: gh.on, op: gh.opacity }; });
  await snap('ghost'); L.check('the ghost is out', g.on, JSON.stringify(g)); L.summary(h);
};
