// Each kind of thing close to, the game paused and the camera put by hand. SHOW=name,... ; pictures shots/close-<name>.png
const L = require('./lib.js');
// [x, y, z] of the camera, [x, y, z] looked at; above: over the water
const V = {
  pierdeck: [[-33, 2.1, -53.6], [-37, 1.2, -50]], supper: [[-44, 3.2, -57.5], [-47.5, 1.3, -52.6]], ladder: [[-41, 1.3, -58], [-44, 0.3, -54]], rail: [[-42, 2.2, -46.6], [-43, 1.2, -48.8]],
  barnface: [[-57.5, -3.8, -49], [-53, -3.6, -51.5]], tackwall: [[-47.5, -4.4, -48.4], [-47.3, -4.6, -45.2]], bench: [[-48.4, -4.1, -51], [-50, -4.4, -55]], stalls: [[-46.4, -4, -50], [-41.2, -4.1, -51.5]],
  saddletop: [[-3.5, 2.4, 29.5], [-1, 2, 37.5]], saddleboat: [[10.5, 1.8, 36], [5.6, 0.6, 42]], vane: [[8, 7, -47], [16, 7.4, -53]], shore: [[-26, 2, -64], [-19, 0.6, -66]], south: [[-8, 2.4, -79], [-7, 0.7, -72]], north: [[2, 2.2, -39.5], [7, 0.8, -46]],
};
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 900, height: 520 });
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  await page.addStyleTag({ content: '#hud, #toasts, .toast, #pause, .pause { opacity: 0 !important; }' });
  const only = (process.env.SHOW || '').split(',').filter(Boolean);
  const kinds = await page.evaluate(() => { const l = window.__ch3.parts.life, o = {}; for (const k of ['eels', 'worms', 'clams', 'crabs']) { const a = l.kinds[k].list.filter((q) => !q.shore).slice(k === 'worms' ? 200 : 3)[0]; o[k] = [[a.x + 1.3, a.y + 1, a.z + 1.6], [a.x, a.y + 0.35, a.z]]; } for (const k of ['anchor', 'wagon wheel', 'jar', 'driftwood', 'corral board', 'signpost', 'garden board', 'trough', 'crate', 'cup coral', 'anemone', 'star', 'urchin', 'leaves', 'rake', 'stone']) { const a = l.anchors.filter((q) => q.kind === k && !/^barn/.test(q.at) && q.y < -1)[0]; if (a) { const b = /board|post/.test(k) ? 2.4 : 1.6; o[k.replace(' ', '-')] = [[a.x + b * 0.6, a.y + 1 + (b > 2 ? 0.6 : 0), a.z + b], [a.x, a.y + (b > 2 ? 0.9 : 0.25), a.z]]; } } o.pelican = [[-24.6, 2.6, -54], [-27, 1.4, -51.5]]; o.gull = [[-29, 2.6, -46.6], [-30, 1.9, -48.8]]; return o; });
  for (const [name, [c, t]] of Object.entries({ ...V, ...kinds })) {
    if (only.length && !only.includes(name)) continue;
    await page.evaluate(([c, t]) => {
      const d = window.__dive, P = d.P, up = c[1] > 0; d.input.state.enabled = false; d.G.paused = false;
      const k = Math.hypot(c[0] - t[0], c[2] - t[2]) || 1, bx = c[0] + (c[0] - t[0]) / k * 7, bz = c[2] + (c[2] - t[2]) / k * 7;
      for (let i = 0; i < 40; i++) { P.pos.x = bx; P.pos.z = bz; if (!up || i < 2) P.pos.y = up ? -0.3 : c[1]; if (up) P.dived = true; P.vel.set(0, 0, 0); P.yaw = Math.atan2(t[0] - bx, t[2] - bz); P.pitch = 0; P.air = 30; d.step(1 / 30); }
      const l = window.__ch3.parts.life, cam = d.camera; d.G.paused = true; d.penguin.group && (d.penguin.group.visible = false); cam.position.set(...c); cam.lookAt(...t); cam.updateMatrixWorld();
      const g = P.ghost; P.ghost = true; for (let i = 0; i < 90; i++) l.update(1 / 30, P, 0, cam); P.ghost = g; cam.position.set(...c); cam.lookAt(...t); cam.updateMatrixWorld();
    }, [c, t]);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await page.screenshot({ path: `${L.SHOTS}/close-${name}.png` });
  }
  L.summary(h);
};
