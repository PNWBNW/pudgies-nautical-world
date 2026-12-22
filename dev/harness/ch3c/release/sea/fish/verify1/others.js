// The Reef and the Rime Coast are not changed: with the same dice, their fish turn up in the same places and swim the same
// way to the last digit, and as many triangles are drawn for them. Base first (it keeps its numbers), then here.
const L = require('../lib.js'); const fs = require('fs'); const path = require('path');
const OUT = path.join(__dirname, 'logs', `others-base${process.argv.includes('--mobile') ? '-mobile' : ''}.json`);
module.exports = async (page, h) => {
  const got = {};
  for (const map of ['reef', 'rime']) {
    await L.seed(page, h, L.seed7(), map); await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
    await L.startDive(page, 'snorkel');
    got[map] = await page.evaluate(async () => {
      const d = { ...window.__dive }, mod = await import('/js/fish.js');
      window.__dive.G.paused = true; d.fish = mod.createFish(d.scene, d.world, d.fx);   // (a sea of its own, so what went before does not count)
      const P = { ...d.P, pos: d.P.pos.clone().set(5, -4, 5), vel: d.P.vel.clone(), fwd: d.P.fwd.clone() }, real = Math.random; let a = 12345; const dice = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
      Math.random = dice; d.fish.setRandom(dice); d.fish.reset(); d.G.paused = true; P.vel.set(0, 0, 0); P.ghost = false; P.dashing = false; P.bubbleT = 0;
      const x = P.pos.x, z = P.pos.z; P.yaw = 0; d.fish.spawnOpening(x, z, 0); d.fish.populate(x, z, 0);
      let sum = 0, tri = 0, n = 0; const V = P.pos.clone();
      for (let i = 0; i < 1800; i++) { P.pos.set(x, -4 - i * 0.012, z + i * 0.05); d.camera.position.copy(P.pos).add(V.set(0, 1, -5)); d.camera.rotation.set(0, Math.PI, 0); d.camera.updateMatrixWorld();
        d.fish.update(1 / 60, P, i / 60, d.camera); if (i % 100 === 0) for (const f of d.fish.fish) { sum += f.pos.x * 1.1 + f.pos.y * 2.3 + f.pos.z * 0.7; n++; } if (i % 100 === 0) for (const m of d.fish.meshes) tri += m.mesh.count * m.triangles; }
      Math.random = real; return { sum, n, tri, live: d.fish.meshes.filter((m) => m.live).length, calls: d.scene.children.length };
    });
    console.log(map, JSON.stringify(got[map]));
  }
  if (!L.SEA) fs.writeFileSync(OUT, JSON.stringify(got)); else { const b = JSON.parse(fs.readFileSync(OUT, 'utf8')); for (const m of ['reef', 'rime']) L.check(`${m}: the same fish, to the last digit`, JSON.stringify(b[m]) === JSON.stringify(got[m]), JSON.stringify(b[m])); }
  L.summary(h);
};
