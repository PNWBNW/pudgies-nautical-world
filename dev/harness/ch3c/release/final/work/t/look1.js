// pictures: the kept snails in the tank from the water, the night race, the gate of corral #1, bandana knots
const L = require('../../../../part10/lib.js'), T = process.env.TAG || 'a', ON = (process.env.ON || 'tank,gate,folk,night').split(',');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const given = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];
  await L.gotoWV(page, h, L.seedDone({ talked: [...L.TALKED10, 'ending', 'hollis', 'baby-1'] }, { snailsGiven: given, wandererFound: true }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const snap = async (name) => { await page.waitForTimeout(200); await page.screenshot({ path: __dirname + '/../shots/' + T + '-' + name + '.png' }); };
  const look = async (name, P, cam, tgt, frames = 40, hide = true) => {
    await L.put(page, P[0], P[1], P[2], P[3] || 0, 0, frames);
    await page.evaluate(([cam, tgt, hp]) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = !hp; d.camera.position.set(...cam); d.camera.lookAt(...tgt); d.camera.updateMatrixWorld(); d.topside?.update(0, d.camera, null); window.__ch3.parts.snails.update(1 / 30, d.P, d.G.time, d.camera); }, [cam, tgt, hide]);
    await snap(name);
    await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.penguin.root.visible = true; });
  };
  const tk = await page.evaluate(() => window.__ch3.parts.snails.TANK), H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  if (ON.includes('tank')) {
    // the game's own camera: treading water south of the porch, looking at it
    await L.put(page, tk.x + 1, -0.3, tk.z - 6.5, Math.atan2(-1, 6.5), 0, 90); await snap('tank-game');
    await look('tank-6m', [tk.x + 1, -0.3, tk.z - 7, 0], [tk.x + 0.5, 1.3, tk.z - 6], [tk.x, 1.3, tk.z]);
    await look('tank-close', [tk.x, -0.3, tk.z - 5, 0], [tk.x + 0.5, 1.9, tk.z - 3.1], [tk.x, 1.2, tk.z]);
  }
  if (ON.includes('gate')) {
    await look('gate-near', [-40, -2, -76, 0], [-39, -2.6, -80], [-40, -3.4, -85]);
    await L.put(page, -40, -0.3, -74, Math.PI, 0.0, 60); await snap('gate-game-top');
    await L.put(page, -40, -2.2, -75, Math.PI, -0.15, 60); await snap('gate-game-under');
  }
  if (ON.includes('folk')) {
    const list = await page.evaluate(() => window.__ch3.parts.cowboys.list.filter((f) => f.on).map((f) => ({ id: f.id, x: f.pos.x, y: f.pos.y, z: f.pos.z, h: f.h, yaw: f.yaw, kind: f.kind })));
    for (const f of list) {
      await L.put(page, f.x + 5, -0.5, f.z + 5, 0, 0, 20);
      await page.evaluate((id) => { const d = window.__dive, f = window.__ch3.parts.cowboys.folk[id]; d.G.paused = true; d.penguin.root.visible = false; const a = f.yaw + 0.25, r = 1.9 * f.h; d.camera.position.set(f.pos.x + Math.sin(a) * r, f.pos.y + 0.75 * f.h, f.pos.z + Math.cos(a) * r); d.camera.lookAt(f.pos.x, f.pos.y + 0.12 * f.h, f.pos.z); d.camera.updateMatrixWorld(); d.topside?.update(0, d.camera, null); }, f.id);
      await snap('folk-' + f.id); await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.penguin.root.visible = true; });
    }
  }
  if (ON.includes('night')) {
    await page.evaluate(L.rbInPage); await page.evaluate(() => window.__ch3.parts.derby.choose('crown')); await L.toLine(page, 1);
    await page.evaluate(() => { window.__rb.start({ gallop: true }); window.__ch3.parts.derby.lineUp(); });
    for (const [k, n] of [[1, 95], [2, 330], [3, 500], [4, 500], [5, 600]]) { await page.evaluate((n) => { window.__rb.ticks(n); window.__dive.G.paused = true; }, n); await snap('night-' + k); await page.evaluate(() => { window.__dive.G.paused = false; }); }
    console.log(JSON.stringify(await page.evaluate(() => { const s = window.__ch3.parts.derby.state(); return { n: s.night, st: s.state, prog: s.prog, rb: window.__ch3.parts.derby.ribbonMesh.visible, g: window.__ch3.parts.derby.ribbonGate?.visible }; })));
  }
};
