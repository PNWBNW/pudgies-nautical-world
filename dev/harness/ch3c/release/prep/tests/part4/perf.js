// Part 4 perf: submitted triangles and draw calls per frame (the vfy/perf-rime.js pattern) where the folk are: the
// pier (Ma Hattie, the board), the Wet Barn (Dusty), the porch (Hollis and the kids), beside each rider, and one view
// with ALL of them (the ten folk and the three stallions gathered by corral #1, as mending day will). Each view is
// measured with the folk and, the same frame setup, with them hidden: the difference is what part 4 costs.
// Budget 600k / 260. No shader program is compiled after the dive has started. 844x390, scuba.
// node harness.js ch3c/part4/perf.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] })); await page.waitForTimeout(1500);
  await L.dive(page, 'scuba');
  await page.evaluate(() => { window.__dive.input.state.enabled = false; });
  await L.run(page, 2); await page.waitForTimeout(400);
  const progs0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', DT = 0, DC = 0;
  const hide = (on) => page.evaluate((on) => { const c = window.__ch3.parts.cowboys; for (const f of c.list) f.on = f.__on === undefined ? (f.__on = f.on, !on && f.on) : (on ? false : f.__on); if (on) c.update(0, window.__dive.P, 0, window.__dive.camera); for (const r of c.riders) if (on) r.mount.visible = false; }, on);
  const at = async (label, x, y, z, yaws = [0, 1.57, 3.14, 4.71]) => {
    let wt = 0, wc = 0, bt = 0, bc = 0, seen = 0;
    for (const pitch of [0, -0.4]) for (const yaw of yaws) {
      const set = () => page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; for (let i = 0; i < 45; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
      await hide(false); await set(); await page.waitForTimeout(120);
      const r = await perFrame();
      seen = Math.max(seen, await page.evaluate(() => window.__ch3.parts.cowboys.list.filter((f) => f.mesh.visible).length));
      await hide(true); await set(); await page.waitForTimeout(120);
      const b = await perFrame();
      if (r.tri > wt) { wt = r.tri; bt = b.tri; } if (r.calls > wc) { wc = r.calls; bc = b.calls; }
    }
    await hide(false);
    if (wt > WT) { WT = wt; wtAt = label; } WC = Math.max(WC, wc); DT = Math.max(DT, wt - bt); DC = Math.max(DC, wc - bc);
    console.log(label.padEnd(30), 'worst tri', wt, `(+${wt - bt})`, 'worst calls', wc, `(+${wc - bc})`, 'folk drawn', seen);
  };
  const who = (id) => L.who(page, id);
  const ha = await who('hattie'), du = await who('dusty'), ho = await who('hollis');
  await at('pier, by Ma Hattie (top)', ha.ax, -0.3, ha.az - 4);
  await at('pier, by Ma Hattie (under)', ha.ax, -2.5, ha.az - 5);
  await at('Wet Barn, by Dusty', du.x - 3, du.y + 1.2, du.z - 1);
  await at('Wet Barn, in the pocket', du.x - 1, -2.8, du.z - 1);
  await at('porch (top)', ho.ax, -0.3, ho.az - 3);
  await at('porch (under)', ho.ax, -2, ho.az - 5);
  for (const id of ['sunny', 'rosa', 'abe']) { const r = await who(id); await at('beside ' + id, r.x + 2.5, Math.min(-0.3, r.y), r.z - 2.5); }
  // everybody: the ten folk stood in a row north of corral #1, the riders pulled in beside them
  await page.evaluate(() => {
    const c = window.__ch3.parts.cowboys, L = window.__dive.world.landmarks, k = L.corrals[0], y = -window.__dive.world.floorDepth(k.x, k.z + k.r + 4);
    let i = 0;
    for (const f of c.list) { if (f.rider) continue; c.place(f.id, { x: k.x - 6 + i * 1.9, y, z: k.z + k.r + 4, yaw: Math.PI, turn: true }); delete f.__on; i++; }
    for (const r of c.riders) { r.len = 1e-3; r.px.fill(k.x - 4 + c.riders.indexOf(r) * 4); r.pz.fill(k.z + k.r + 7.5); r.py.fill(-2.4); r.s = 0; r.v = 0; r.rest = 1e9; }
  });
  const k = await page.evaluate(() => window.__dive.world.landmarks.corrals[0]);
  await at('ALL the folk, corral #1', k.x, -3.2, k.z + k.r + 12.5, [3.14, 2.6, 3.7]);
  await page.screenshot({ path: __dirname + '/shots/perf-all.png' });
  const progs1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, ' | folk cost at most +' + DT + ' tri, +' + DC + ' calls');
  L.check('busiest view with folk within 600k tris', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('busiest view with folk within 260 draw calls', WC <= 260, String(WC));
  // (fix 2: the folk are the player's own penguin now, about 9k triangles each up close: 100k for all ten, was 30k)
  L.check('the folk cost at most 30 draw calls and 100k triangles in any view', DC <= 30 && DT <= 100000, `+${DC} calls, +${DT} tri`);
  L.check('no shader program compiled after the dive started', progs1 === progs0, `${progs0} -> ${progs1}`);
  L.summary(h);
};
