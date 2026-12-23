const fs = require('fs');
module.exports = async (page, h) => {
  const S = JSON.parse(fs.readFileSync(__dirname + '/gfx-world/spots.json'));
  await page.goto(h.url); await page.waitForTimeout(1000); await page.click('#start'); await page.waitForTimeout(800);
  const r = await page.evaluate((c) => { const d = window.__dive; d.P.pos.set(c[0], c[1] + 2.2, c[2] - 6); d.P.yaw = 0; for (let i = 0; i < 30; i++) d.step(1 / 60);
    const out = {}; d.world.group.traverse(o => { if (!o.isInstancedMesh) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; const s = o.boundingSphere; const dist = Math.hypot(s.center.x - c[0], s.center.z - c[2]) - s.radius; if (dist < 0) { const k = n + (o.visible ? ' vis' : ' hid'); out[k] = (out[k] || 0) + o.count; } }); return out; }, S.coral);
  console.log(JSON.stringify(r, null, 0));
};
