// The same reef spots in both games, 10 goes each (the fish differ each time): total and what draws the most
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js'), count = require('./count.js');
module.exports = async (page, h) => {
  await page.addInitScript(count); await page.setViewportSize({ width: 844, height: 390 });
  const save = L.seedDone(); save.brinewick = 'later'; save.story = { step: 2, done: false, hints: 0 };
  await L.goto(page, h, save, 'reef'); await L.dive(page, 'scuba'); await page.waitForTimeout(2500);
  for (const s of [[40.9, -21.5, -79.6, 5.5], [44.7, -20.4, -79.7, 5.3], [-22.6, -10.6, 55.1, -.5], [-25.6, -10.8, 54.4, -.5]]) {
    const r = await page.evaluate(async ([x, y, z, yaw]) => {
      const d = window.__dive, P = d.P; d.input.state.enabled = false; const T = [], C = [], by = {};
      for (let k = 0; k < 10; k++) { d.fish.reset(); d.G.paused = false; for (let i = 0; i < 60; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 250; d.step(1 / 30); } const q = await window.__perFrame(); T.push(q.tri); C.push(q.calls); }
      const seen = {}; const go = (o) => { if (!o.visible) return; if (o.isMesh) o.onAfterRender = () => { const g = o.geometry, n = (g.index ? Math.min(g.index.count, g.drawRange.count) : Math.min(g.attributes.position.count, g.drawRange.count)) / 3 * (o.isInstancedMesh ? o.count : 1); let q = o, nm = ''; while (q && q.parent) { if (q.name) nm = q.name; q = q.parent; } const key = (nm || o.name || o.geometry.name || 'unnamed') + (o.isInstancedMesh ? ' x' + o.count : ''); seen[key] = (seen[key] || 0) + n; }; o.children.forEach(go); }; go(d.scene);
      await window.__perFrame(); T.sort((a, b) => a - b); C.sort((a, b) => a - b);
      return { tri: [T[0], T[5], T[9]], calls: [C[0], C[5], C[9]], fish: d.fish.fish.length, top: Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => k + ' ' + Math.round(v)) };
    }, s); console.log(process.env.GAME_ROOT.split('/').slice(-2).join('/'), JSON.stringify(s), JSON.stringify(r)); }
};
