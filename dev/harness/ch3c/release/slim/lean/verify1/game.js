// In the game itself (not the studio): pictures of the player and the folk where they are met, and what they cost to draw.
// The cost is the frame drawn with the penguins less the same frame without them, so the fish and the weed don't count.
// BASE=1 bash run.sh ch3c/release/slim/lean/game.js [--mobile]  (before), then the same without BASE (after); game-tile.py
const L = require('../../../../part6/lib.js'), fs = require('fs');
const MOB = process.argv.includes('--mobile'), WHO = process.env.BASE ? 'base' : 'now', OUT = __dirname + '/shots/game/';
fs.mkdirSync(OUT, { recursive: true });
module.exports = async (page, h) => {
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0; const P = WebGL2RenderingContext.prototype, t = (m, n, i) => { window.__calls++; if (m === 4) window.__tri += (n / 3) * i; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const di = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return di.call(this, m, n, ty, o, i); };
    const ai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return ai.call(this, m, f, n, i); };
  });
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const file = __dirname + `/shots/game/cost-${WHO}${MOB ? '-m' : ''}.json`, cost = {};
  // a still: the game's camera, or one set round a point (az from its front, up, dist); the loop's own drawing held while it is taken
  const shot = async (name, cam) => {
    const c = await page.evaluate((cam) => {
      const d = window.__dive, ink = d.ink, r0 = window.__r0 || (window.__r0 = ink.render), cm = d.camera, c3 = window.__ch3; ink.render = r0; d.step(1 / 30);
      if (cam) { const p = cam.who ? c3.parts.cowboys.folk[cam.who] : null, o = p ? p.pos : cam.horse ? c3.parts.ride.h.pos : d.P.pos, yaw = p ? p.mesh.rotation.y : cam.horse ? c3.parts.ride.h.yaw : d.P.yaw, a = yaw + cam.az; cm.position.set(o.x + Math.sin(a) * cam.dist, o.y + (cam.up || 0), o.z + Math.cos(a) * cam.dist); cm.lookAt(o.x, o.y + (cam.look || 0), o.z); cm.updateMatrixWorld(); }
      const count = () => { window.__tri = 0; window.__calls = 0; ink.render(); return [Math.round(window.__tri), window.__calls]; };
      const all = [d.penguin.root]; if (c3 && c3.parts && c3.parts.cowboys) for (const f of Object.values(c3.parts.cowboys.folk)) all.push(f.mesh);
      const vis = all.map((o) => o.visible); all.forEach((o) => { o.visible = false; }); const without = count(); all.forEach((o, i) => { o.visible = vis[i]; }); const withP = count();
      ink.render = () => {}; return { tri: withP[0] - without[0], calls: withP[1] - without[1], frame: withP };
    }, cam || null);
    cost[name] = c; await page.screenshot({ path: `${OUT}${name}${MOB ? '-m' : ''}-${WHO}.png`, scale: 'css' });
    await page.evaluate(() => { window.__dive.ink.render = window.__r0; });
  };
  const hold = (x, y, z, yaw, o = {}) => page.evaluate(([x, y, z, yaw, o]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 60; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = o.pitch || 0; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, o]);
  const err = [];
  page.on('pageerror', (e) => err.push(e.message));
  // the reef, first outfit; then swimming with the stick; then the top of the water
  await L.goto(page, h, L.ch2Done({}), 'reef'); await L.startDive(page, 'snorkel');
  const sp = await page.evaluate(() => ({ x: window.__dive.P.pos.x, z: window.__dive.P.pos.z }));
  await hold(sp.x, -3, sp.z, 0); await shot('reef-chase'); await shot('reef-front', { az: 0.6, dist: 5, up: 0.5 });
  await hold(sp.x, -0.2, sp.z, 0); await shot('reef-top', { az: 0.5, dist: 5, up: 0.7 });
  // Rime Bay in scuba
  await L.setMap(page, 'rime').catch(() => {}); await L.startDive(page, 'scuba');
  const rm = await page.evaluate(() => ({ map: window.__dive.mapId, x: window.__dive.P.pos.x, z: window.__dive.P.pos.z })); console.log('second map', JSON.stringify(rm));
  await hold(rm.x, -4, rm.z, 0); await shot('rime-chase'); await shot('rime-front', { az: 0.6, dist: 5, up: 0.5 }); await shot('rime-back', { az: 2.6, dist: 5, up: 0.8 });
  // the ranch: hat on, the folk where they stand
  await L.gotoWV(page, h, L.seedStep('arrive')); await L.dive(page, 'snorkel');
  const folk = await page.evaluate(() => Object.entries(window.__ch3.parts.cowboys.folk).map(([id, f]) => ({ id, on: f.on, vis: f.mesh.visible, x: f.pos.x, y: f.pos.y, z: f.pos.z, h: f.h })));
  console.log('folk', folk.filter((f) => f.on !== false).map((f) => f.id).join(' '));
  for (const id of ['hattie', 'dusty', 'pip']) { const f = folk.find((q) => q.id === id); if (!f) continue; await hold(f.x + 3, Math.min(-0.3, f.y), f.z + 3, Math.PI * 1.25); await page.evaluate(() => { const s = window.__ch3.parts.story; if (s.open) s.hide(); }); await shot('wv-meet-' + id); await shot('wv-' + id, { who: id, az: 0.4, dist: 5, up: 0.5 }); }
  // riding
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-care', 'fed'] }, L.STAL('Pickle', 'coral', 1))); await L.dive(page, 'snorkel');
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive; d.input.state.enabled = true; if (R.riding) R.dismount(); R.place('near'); R.h.pos.set(-150, -1.48, -150); R.h.yaw = 0.4; R.mount(null, { seated: true }); for (let i = 0; i < 40; i++) d.step(1 / 30); });
  await shot('wv-ride'); await shot('wv-ride-side', { horse: 1, az: 1.57, dist: 6, up: 1.1, look: 0.7 }); await shot('wv-ride-front', { horse: 1, az: 0.5, dist: 6, up: 1.2, look: 0.7 });
  // mending day: everyone out at the corral
  await L.gotoWV(page, h, require('../../../../part7/lib.js').seed7()); await L.dive(page, 'scuba');
  const cr = await page.evaluate(() => { const k = window.__ch3.C.L.corrals.find((q) => q.id === 3); return { x: k.x, z: k.z, r: k.r }; });
  await hold(cr.x + cr.r + 8, -0.6, cr.z, -Math.PI / 2); await shot('wv-mend');
  fs.writeFileSync(file, JSON.stringify(cost, null, 1));
  L.check('no page errors', err.length === 0, err.join(' | '));
  const other = file.replace('-now', '-base');
  if (WHO === 'now' && fs.existsSync(other)) { const b = JSON.parse(fs.readFileSync(other)); for (const k in cost) L.check(`${k}: the penguins cost no more to draw`, !!b[k] && cost[k].tri <= b[k].tri && cost[k].calls <= b[k].calls, b[k] ? `${b[k].tri}/${b[k].calls} -> ${cost[k].tri}/${cost[k].calls}` : 'no base'); }
  L.summary(h);
};
