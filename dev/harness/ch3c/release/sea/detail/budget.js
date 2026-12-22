// The lane's own share of a frame: my meshes' triangles and draw calls at the twelve story spots, perf7's views and all
// over the map (every 14 m, eight ways round, under the water and up at the surface); checked against the card's own
// count, the same frame with my things and without.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'); await page.setViewportSize(mob ? { width: 664, height: 390 } : { width: 1100, height: 560 });
  await L.count(page); await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  let worst = 0, busiest = null;
  const extra = [['town', [-30, 0, -44, -10, 1, -56]], ['pier+barn up', [-60, 0, -62, -40, 1, -50]], ['shore', [-24, 0, -72, 0, 1, -60]], ['saddle top', [0, 0, 22, 0, 1, 38]], ['barn from pool', [-46, -1.6, -66, -47, -3, -50]], ['corral 1 gate', [-40, -2.6, -80, -40, -4, -92]], ['pools wide', [-52, -1.4, -104, -52, -2.6, -124]], ['east', [20, -2, -110, 42, -4, -125]]];
  for (const [name, s] of [...L.SPOTS.map((q) => [q[0], q[1]]), ...extra]) {
    await L.stand(page, s, 60);
    await page.evaluate(() => { window.__dive.G.paused = true; }); const w = await L.perFrame(page);
    await page.evaluate(() => { const l = window.__ch3.parts.life; window.__was = l.meshes().map((m) => [m, m.visible]); for (const m of l.meshes()) m.visible = false; }); const o = await L.perFrame(page);
    await page.evaluate(() => { for (const [m, v] of window.__was) m.visible = v; window.__dive.G.paused = false; });
    const t = w.tri - o.tri, c = w.calls - o.calls; console.log(`${name.padEnd(16)} whole ${w.tri} / ${w.calls}   mine ${t} / ${c}`);
    if (t > worst) worst = t; if (!busiest || w.tri > busiest[1].tri) busiest = [name, w, t, c]; if (c > 10) L.check(name + ': calls', false, c);
  }
  L.check('at the story spots: at most 35,000 triangles of mine', worst <= 35000, worst); L.check('the busiest whole view is inside 600k / 260', busiest[1].tri < 600000 && busiest[1].calls < 260, JSON.stringify(busiest));
  const r = await page.evaluate(() => {
    const d = window.__dive, l = window.__ch3.parts.life, cam = d.camera, P = { pos: cam.position.clone(), ghost: true }, K = Object.values(l.kinds), T = [], C = []; let top = null, upMost = 0; const H = window.__ch3.C.hooks, was = H.topside; d.G.paused = true; const parts = {};
    for (const up of [false, true]) for (let x = -150; x <= 150; x += 14) for (let z = -145; z <= 150; z += 14) for (let a = 0; a < 8; a++) {
      const f = d.world.floorDepth(x, z); if (f < 1) continue; cam.position.set(x, up ? 0.9 : -Math.min(f * 0.5, 4), z); cam.lookAt(x + Math.sin(a * 0.785), cam.position.y, z + Math.cos(a * 0.785)); cam.updateMatrixWorld(); H.topside = { above: up };
      P.pos.copy(cam.position); l.update(0, P, 0, cam); let t = l.shown, c = (l.shown ? 1 : 0) + 1; for (const k of K) { t += k.n * k.tris; c += k.n ? 1 : 0; } T.push(t); C.push(c); if (!top || t > top[0]) top = [t, x, z, a, up, l.shown, ...K.map((k) => k.name + ' ' + k.n * k.tris)]; if (up) { upMost = Math.max(upMost, t); }
    }
    H.topside = was; d.G.paused = false; T.sort((p, q) => p - q); return { n: T.length, half: T[T.length >> 1], p95: T[(T.length * 0.95) | 0], top, calls: Math.max(...C), upMost };
  });
  console.log(JSON.stringify(r));
  L.check('anywhere on the map: at most 35,000 triangles and 10 calls of mine', r.top[0] <= 35000 && r.calls <= 10, `most ${r.top[0]}, half the views ${r.half}, p95 ${r.p95}, calls ${r.calls}`);
  L.summary(h);
};
