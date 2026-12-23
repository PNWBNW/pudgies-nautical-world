const fs = require('fs');
const D = __dirname + '/gfx-verify/';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile') ? 'm-' : '';
  await page.addInitScript(() => {
    const C = window.__gl = { tris: 0, calls: 0, last: { tris: 0, calls: 0 } };
    const P = WebGL2RenderingContext.prototype;
    const w = (name, f) => { const o = P[name]; P[name] = function (...a) { C.calls++; if (a[0] === 4) C.tris += f(a); return o.apply(this, a); }; };
    w('drawElements', a => a[1] / 3); w('drawArrays', a => a[2] / 3);
    w('drawElementsInstanced', a => a[1] / 3 * a[4]); w('drawArraysInstanced', a => a[2] / 3 * a[3]);
    const tick = () => { C.last = { tris: Math.round(C.tris), calls: C.calls }; C.tris = 0; C.calls = 0; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const want = (n) => !ONLY || ONLY.some(o => n.startsWith(o));
  const snap = async (name) => { if (!want(name)) return; await page.waitForTimeout(350); await page.screenshot({ path: D + mob + name + '.png' }); console.log(name, JSON.stringify(await page.evaluate(() => window.__gl.last))); };
  await page.goto(h.url); await page.waitForTimeout(1500);
  await snap('01-title');
  await page.addStyleTag({ content: '#title.peek{opacity:0!important}' });
  await page.evaluate(() => document.getElementById('title').classList.add('peek'));
  await page.waitForTimeout(400); await snap('01b-title-nocard');
  await page.click('#start', { force: true }); await page.waitForTimeout(1500);
  await snap('02-start-card');
  await page.addStyleTag({ content: '#story{display:none!important}' });
  await snap('02b-start-behind');
  const place = (x, y, z, yaw, pitch, outfit, stun) => page.evaluate(([x, y, z, yaw, pitch, outfit, stun]) => { const d = window.__dive; d.G.paused = false; if (outfit && d.P.outfit !== outfit) d.setOutfit(outfit);
    for (let i = 0; i < 90; i++) { if (x !== null) d.P.pos.set(x, y, z); d.P.vel.set(0, 0, 0); d.P.yaw = yaw; d.P.pitch = pitch; d.P.air = 90; if (stun) d.P.stunT = 4; d.step(1 / 60); } }, [x, y, z, yaw, pitch, outfit, stun]);
  // camera: paused, at penguin + offset (world), looking at penguin + look
  const cam = (off, look = [0, 0, 0], fov = 40, at = null) => page.evaluate(([off, look, fov, at]) => { const d = window.__dive, c = d.camera, p = at || d.P.pos.toArray(); d.G.paused = true;
    c.position.set(p[0] + off[0], p[1] + off[1], p[2] + off[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p[0] + look[0], p[1] + look[1], p[2] + look[2]); c.updateMatrixWorld(); }, [off, look, fov, at]);
  const start = await page.evaluate(() => window.__dive.P.pos.toArray());
  const sx = start[0], sz = start[2];
  for (const o of ['snorkel', 'scuba']) {
    await place(sx, -4, sz, 0, 0, o);
    await cam([0, 0.25, 3.2]); await snap(`03-${o}-front`);
    await cam([3.2, 0.2, 0.1]); await snap(`03-${o}-side`);
    await cam([1.9, 1.0, 2.3]); await snap(`03-${o}-34front`);
    await cam([-1.6, 1.2, -2.6]); await snap(`03-${o}-34back`);
    await cam([0, 0.7, -2.8]); await snap(`03-${o}-back`);
    await cam([0.3, 0.15, 1.5], [0, 0.1, 0.6], 34); await snap(`03-${o}-face`);
    await cam([0, 2.6, -0.4], [0, 0, 0.1]); await snap(`03-${o}-top`);
    await cam([0.4, -2.4, 1.2], [0, 0, 0.1]); await snap(`03-${o}-below`);
  }
  // stunned
  await place(sx, -4, sz, 0, 0, 'snorkel', true); await page.evaluate(() => { window.__dive.P.stunT = 4; window.__dive.step(1 / 60); });
  await snap('04-stun-game');
  await cam([1.6, 0.6, 2.4]); await snap('04-stun-close');
  // fish school
  const f = await page.evaluate(() => { const d = window.__dive, L = d.fish.fish.filter(f => !f.dead && f.pos.y > -14); let best = null, bn = -1; for (const a of L) { let n = 0; for (const b of L) if (a.pos.distanceToSquared(b.pos) < 16) n++; if (n > bn) { bn = n; best = a; } } return { p: best.pos.toArray(), n: bn, id: best.sp.id, ids: d.SPECIES.map(s => s.id) }; });
  console.log('school', JSON.stringify(f));
  await place(f.p[0], f.p[1] + 0.5, f.p[2] - 9, 0, 0, 'snorkel'); await snap('05-school-game');
  const f2 = await page.evaluate((id) => { const d = window.__dive, L = d.fish.fish.filter(f => !f.dead && f.sp.id === id); const P = d.P.pos; L.sort((a, b) => a.pos.distanceToSquared(P) - b.pos.distanceToSquared(P)); return L[0].pos.toArray(); }, f.id);
  await cam([1.6, 0.4, 1.4], [0, 0, 0], 40, f2); await snap('05-school-close');
  await cam([0.9, 0.15, 0.5], [0, 0, 0], 40, f2); await snap('05-fish-macro');
  // one of each species, near
  for (const id of f.ids) { const p = await page.evaluate((id) => { const d = window.__dive; const q = d.fish.fish.find(f => !f.dead && f.sp.id === id); return q ? [q.pos.toArray(), q.sp.size || 1, [q.vel?.x || 0, q.vel?.y || 0, q.vel?.z || 0]] : null; }, id); if (!p) { console.log('no live', id); continue; }
    const v = p[2], l = Math.hypot(v[0], v[2]) || 1, k = 1.6 * Math.max(1, p[1]); await cam([-v[2] / l * k + v[0] / l * k * 0.5, 0.3 * k, v[0] / l * k + v[2] / l * k * 0.5], [0, 0, 0], 40, p[0]); await snap('06-sp-' + id); }
  // world
  const S = JSON.parse(fs.readFileSync(__dirname + '/gfx-world/spots.json'));
  const fl = await page.evaluate(() => { const c = window.__dive.world.colliders; const k = {}; for (const o of c) k[o.kind] = (k[o.kind] || 0) + 1; const f = c.find(o => o.kind !== 'rock'); return { k, f, keys: Object.keys(c[0]) }; });
  console.log('colliders', JSON.stringify(fl));
  await place(S.rock[0], S.rock[1] + S.rock[3] * 0.6 + 0.5, S.rock[2] - S.rock[3] - 5, 0, -0.1, 'snorkel'); await snap('07-rock-game');
  await cam([S.rock[3] + 1.5, S.rock[3] * 0.5 + 1, -S.rock[3] - 1.5], [0, 0, 0], 50, [S.rock[0], S.rock[1], S.rock[2]]); await snap('07-rock-close');
  await place(S.coral[0], S.coral[1] + 2.2, S.coral[2] - 6, 0, -0.25, 'snorkel'); await snap('08-coral-game');
  await cam([2.2, 1.6, -2.6], [0, 0.4, 0], 50, S.coral); await snap('08-coral-close');
  await cam([-1.2, 0.9, 1.6], [0, 0.3, 0], 50, S.coral); await snap('08-coral-macro');
  await place(S.kelp[0], S.kelp[1] - 3, S.kelp[2] - 8, 0, 0, 'snorkel'); await snap('09-kelp-game');
  await cam([2.5, -2, -3], [0, -3, 0], 55, S.kelp); await snap('09-kelp-close');
  await place(S.grass[0], S.grass[1] + 1.6, S.grass[2] - 5, 0, -0.3, 'snorkel'); await snap('10-grass-game');
  await cam([1.5, 1.0, -2.0], [0, 0.3, 0], 50, S.grass); await snap('10-grass-close');
  await cam([1.2, 0.9, -1.4], [0, 0.1, 0], 50, S.star); await page.evaluate((s) => { const d = window.__dive; d.G.paused = false; d.P.pos.set(s[0], s[1] + 2, s[2] - 4); d.step(1 / 60); d.G.paused = true; }, S.star); await cam([1.2, 0.9, -1.4], [0, 0.1, 0], 50, S.star); await snap('10-star-close');
  if (fl.f) { const F = fl.f; console.log('floe', JSON.stringify(F));
    const fx = F.x, fz = F.z, fb = F.bottom ?? F.y ?? -1, fr = F.r || F.rx || 6;
    await place(fx, fb - 3.5, fz - fr - 7, 0, 0.25, 'snorkel'); await snap('11-floe-game');
    await cam([fr + 3, -2.2, -fr - 3], [0, 0, 0], 55, [fx, fb, fz]); await snap('11-floe-under');
    await cam([fr + 2, -0.6, 0], [0, 0.1, 0], 50, [fx, fb, fz]); await snap('11-floe-edge');
    await cam([fr + 5, 3.5, -fr - 5], [0, 0, 0], 50, [fx, 0, fz]); await snap('11-floe-above'); }
  await place(S.vent[0], S.vent[1] + 3, S.vent[2] - 7, 0, -0.3, 'scuba'); await snap('12-vent-game');
  await place(S.glow[0], S.glow[1] + 2.5, S.glow[2] - 6, 0, -0.3, 'scuba'); await snap('12-glow-game');
  // deep, lamp on, ~40 m
  const deep = await page.evaluate(() => { const d = window.__dive; return d.TUNE.LAMP_DEPTH; }); console.log('LAMP_DEPTH', deep);
  await place(Math.sin(100 * 0.035) * 14 + 6, -40, 96, 0, -0.2, 'scuba'); await snap('13-deep40-game');
  console.log('lampOn', await page.evaluate(() => window.__dive.P.lampOn));
  await cam([2.4, 0.8, 2.6]); await snap('13-deep40-front');
  await cam([-2.8, 0.6, 0.4]); await snap('13-deep40-side');
  // ruins + jellies
  const RX = Math.sin(118 * 0.035) * 14;
  await place(RX + 4, -46, 96, -0.15, -0.3, 'scuba'); await snap('14-ruins-game');
  const RY = await page.evaluate(() => { let y = null; window.__dive.camera.parent.traverse(o => { if (o.isGroup && Math.abs(o.position.z - 118) < 1e-6 && o.children.length >= 4 && y === null) y = o.position.y; }); return y; });
  console.log('RY', RY);
  await cam([9, 5, -13], [0, 3, 0], 55, [RX, RY, 118]); await snap('14-ruins-wide');
  await cam([3, 2.6, -5.5], [0, 1.2, 0], 55, [RX, RY, 118]); await snap('14-ruins-dais');
  await cam([7.5 + 2.2, 3.2, 2.5], [7.5, 3, 0], 55, [RX, RY, 118]); await snap('14-ruins-column');
  const J = await page.evaluate(() => { const out = []; window.__dive.camera.parent.traverse(o => { if (o.isGroup && o.userData && o.userData.ph !== undefined && o.userData.s) out.push([o.position.toArray(), o.userData.s]); }); return out; });
  console.log('jellies', J.length);
  if (J.length) { const j = J.sort((a, b) => b[1] - a[1])[0], s = j[1]; await page.evaluate((p) => { const d = window.__dive; d.G.paused = false; d.P.pos.set(p[0], p[1] - 2, p[2] - 14); d.P.stunT = 0; d.step(1 / 60); d.G.paused = true; }, j[0]);
    await cam([s * 2.2, -s * 0.6, -s * 2.6], [0, -s * 0.9, 0], 55, j[0]); await snap('15-jelly-close');
    await cam([s * 1.2, -s * 2.6, -s * 1.2], [0, -s * 0.3, 0], 55, j[0]); await snap('15-jelly-under');
    await cam([s * 1.1, s * 0.5, -s * 1.1], [0, 0, 0], 55, j[0]); await snap('15-jelly-bell'); }
};
