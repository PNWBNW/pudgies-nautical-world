// How long making it all takes, and on what (the browser's own profiler, on a second one made after the first)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); const first = await page.evaluate(() => window.__ch3.parts.life.ms);
  const c = await page.context().newCDPSession(page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start');
  const again = await page.evaluate(async () => { const m = await import('/js/wvlife.js'), l = m.createLife(window.__ch3.C); for (const o of l.meshes()) { window.__dive.scene.remove(o); o.geometry.dispose(); } return l.ms; });
  const { profile: p } = await c.send('Profiler.stop'), self = {}; const dt = p.timeDeltas, by = new Map(p.nodes.map((n) => [n.id, n]));
  p.samples.forEach((id, i) => { const n = by.get(id), k = n.callFrame.functionName + ':' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber; self[k] = (self[k] || 0) + dt[i] / 1000; });
  console.log('ms', first.toFixed(), again.toFixed(), Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `\n  ${v.toFixed()} ${k}`).join(''));
  const w = await page.evaluate(() => { const l = window.__ch3.parts.life, d = window.__dive, cam = d.camera, P = { pos: cam.position.clone(), ghost: false, dashing: false }; l.begin(); let most = 0, sum = 0; const N = 4000; for (let i = 0; i < N; i++) { const a = i * 0.004; cam.position.set(Math.sin(a) * 90, -2, Math.cos(a) * 90 - 20); cam.rotation.set(0, a * 3, 0); cam.updateMatrixWorld(); P.pos.copy(cam.position); const t = performance.now(); l.update(1 / 60, P, i / 60, cam); const e = performance.now() - t; sum += e; most = Math.max(most, e); } return { mean: sum / N, most }; });
  console.log('a frame of it: mean', w.mean.toFixed(3), 'ms, most', w.most.toFixed(2), 'ms'); L.summary(h);
};
