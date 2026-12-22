// An old save (chapter two done, nothing of chapter three) through the maps, five rounds: errors, what is fetched, shader
// programs, geometries, textures, heap after a collection, and nothing of the lane's left on the other two maps.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const asked = []; page.on('request', (q) => asked.push(q.url().split('/').pop().split('?')[0])); const cdp = await page.context().newCDPSession(page); await cdp.send('HeapProfiler.enable');
  const old = L.ch2Done(); L.check('the old save has no chapter three in it', !JSON.stringify(old).includes('ch3') || !old.ch3); await L.goto(page, h, old, 'reef'); const rows = [];
  for (let v = 0; v < 5; v++) for (const m of ['reef', 'waterville', 'rime']) {
    asked.length = 0; await L.setMap(page, m); await L.startDive(page, 'snorkel'); await page.waitForTimeout(400);
    await page.evaluate(() => { const d = window.__dive, P = d.P, l = window.__ch3?.parts?.life; d.input.state.enabled = false; const x = P.pos.x, z = P.pos.z; for (let i = 0; i < 260; i++) { P.vel.set(0, 0, 0); P.pos.x = x + Math.sin(i * 0.05) * 12; P.pos.z = z + Math.cos(i * 0.05) * 12; P.air = 30; P.yaw = i * 0.05; d.step(1 / 30); } }); await page.waitForTimeout(400);
    for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const u = await cdp.send('Runtime.getHeapUsage');
    const r = await page.evaluate(() => { const i = window.__dive.renderer.info; let wv = 0; window.__dive.scene.traverse((o) => { if (/^wv-/.test(o.name)) wv++; }); return { p: i.programs.length, g: i.memory.geometries, t: i.memory.textures, wv, step: window.__ch3?.ch3?.s?.step, mode: window.__dive.G.mode, map: localStorage.getItem('deep-breath-map') }; });
    rows.push({ v, m, heap: +(u.usedSize / 1e6).toFixed(1), ...r, got: asked.includes('wvlife.js') }); console.log(JSON.stringify(rows[rows.length - 1]));
  }
  for (const m of ['reef', 'waterville', 'rime']) { const q = rows.filter((r) => r.m === m); L.check(m + ': programs, geometries, textures and heap level from the second visit to the fifth', q[4].p <= q[1].p && q[4].g <= q[1].g + 4 && q[4].t <= q[1].t + 1 && q[4].heap < q[1].heap * 1.04 + 2, q.map((r) => [r.p, r.g, r.t, r.heap].join('/')).join(' ')); L.check(m + ': the new file ' + (m === 'waterville' ? 'is there' : 'is not'), q.every((r) => r.got === (m === 'waterville') && r.wv > 0 === (m === 'waterville')), q.map((r) => r.wv).join()); }
  L.summary(h);
};
