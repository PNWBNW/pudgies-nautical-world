// verify2/shots2.js: what mending day looks like (real frames, 844x390 or --mobile), and reduced motion.
//  s1 corral #3 from outside, under water, mending day 0 set (gaps, glows, the ranch at work)
//  s2 the same spot, 3 set
//  s3 the same spot at 'derby' (whole)  -> compare s1/s3
//  s4 carrying a piece, under water near the ring (is the piece visible in the flipper?)
//  s5 the kelp by Saddle Key with the strand and its glow
//  s6 Sunny at the gate, frayed rope; s7 after the rope (whole rope)
//  s8 Abe's drop mid-fall
//  calm: prefers-reduced-motion: glow opacity and kelp rotation constant across frames
const L = require('../lib.js');
const SH = __dirname + '/shots/';
const view = (page, x, y, z, yaw, pitch = -0.15) => page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 45; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  const sfx = mobile ? '-m' : '';
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  if (process.env.CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const G = await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend, cr = c.C.L.corrals.find((k) => k.id === 3); return { cr: { x: cr.x, z: cr.z, r: cr.r }, s: m.strandAt, gate: m.gate, sun: c.parts.cowboys.where('sunny') }; });
  const { cr } = G;
  // from the west, 12 m out, looking east at the ring
  const sx = cr.x - cr.r - 9, sz = cr.z + 2, yawE = Math.PI / 2;
  await page.evaluate(() => window.__ch3.parts.story.hide?.());
  await view(page, sx, -2.6, sz, yawE); await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 's1-mend0' + sfx + '.png' });
  // from above the ring
  await view(page, cr.x - 2, -0.5, cr.z - cr.r - 6, 0, -0.7); await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 's1b-mend0-above' + sfx + '.png' });
  await page.evaluate(() => { const m = window.__ch3.parts.mend; for (const i of [0, 1, 2]) { m.pickNow(i); m.plantNow(i); } window.__ch3.parts.story.hide?.(); });
  await view(page, cr.x - 2, -0.5, cr.z - cr.r - 6, 0, -0.7); await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 's2-mend3-above' + sfx + '.png' });
  // carrying
  await page.evaluate(() => window.__ch3.parts.mend.pickNow(3));
  await view(page, cr.x - cr.r - 4, -3.2, cr.z - 1, yawE, -0.1); await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 's4-carry' + sfx + '.png' });
  // kelp + strand
  await view(page, G.s.x - 6, -1.6, G.s.z - 6, Math.atan2(6, 6), -0.1); await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 's5-kelp' + sfx + '.png' });
  // Sunny at the gate, frayed
  const gx = (G.gate.a.x + G.gate.b.x) / 2, gz = (G.gate.a.z + G.gate.b.z) / 2;
  await view(page, gx, -2.4, gz - 7, 0, -0.05); await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 's6-gate-frayed' + sfx + '.png' });
  // Abe drop
  const abe = await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend, B = window.__b, P = window.__dive.P; const a = c.parts.cowboys.where('abe'); return { x: a.x, y: a.y, z: a.z }; });
  await view(page, abe.x - 5, -2.0, abe.z - 5, Math.atan2(5, 5), -0.1);
  const dropped = await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend, B = window.__b, P = window.__dive.P, x = P.pos.x, y = P.pos.y, z = P.pos.z, yaw = P.yaw; let k = 0; while (m.state().abe < 1 && k < 30 * 30) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.air = 30; B.tick(); k++; } for (let i = 0; i < 12; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; B.tick(); } return m.state().abe; });
  await page.screenshot({ path: SH + 's8-abe-drop' + sfx + '.png' });
  // rope given, all set
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.plantNow(3); m.pickNow(4); m.plantNow(4); m.strandNow(); m.giveNow(); window.__ch3.parts.story.hide?.(); });
  // calm check (before the supper card): glow off now (5 set) -> measure kelp
  const calmM = await page.evaluate(() => { const m = window.__ch3.parts.mend, B = window.__b, out = []; for (let i = 0; i < 4; i++) { for (let k = 0; k < 10; k++) B.tick(); out.push([+m.meshes.kelp.rotation.x.toFixed(4), +m.meshes.kelp.rotation.z.toFixed(4)]); } return out; });
  await view(page, gx, -2.4, gz - 7, 0, -0.05); await page.waitForTimeout(200);
  await page.evaluate(() => window.__ch3.parts.story.hide?.());
  await page.screenshot({ path: SH + 's7-gate-rope' + sfx + '.png' });
  // to derby: whole ring
  await page.evaluate(() => { const c = window.__ch3, B = window.__b; let k = 0; while (!c.parts.story.open && k < 200) { B.tick(); k++; } c.parts.story.hide?.(); for (let i = 0; i < 10; i++) B.tick(); });
  await view(page, sx, -2.6, sz, yawE); await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 's3-derby-whole' + sfx + '.png' });
  await view(page, cr.x - 2, -0.5, cr.z - cr.r - 6, 0, -0.7); await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 's3b-derby-above' + sfx + '.png' });
  const st = await page.evaluate(() => ({ step: window.__ch3.ch3.s.step, ring: window.__ch3.parts.mend.state().ring }));
  console.log(JSON.stringify({ dropped, st, calmM }));
  L.check('abe dropped (shot s8)', dropped >= 1);
  if (process.env.CALM) L.check('reduced motion: the kelp clump does not sway', calmM.every((r) => r[0] === 0 && r[1] === 0), JSON.stringify(calmM));
  else L.check('normal motion: the kelp clump sways', calmM.some((r) => r[0] !== calmM[0][0]), JSON.stringify(calmM));
  L.check('derby: ring whole', st.step === 'derby' && st.ring === 5, JSON.stringify(st));
  L.summary(h);
};
