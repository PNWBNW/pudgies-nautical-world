const L = require('./lib.js');
module.exports = async (page, h) => { for (const m of ['reef', 'rime', 'waterville']) { await L.seed(page, h, m);
  console.log(m, await page.evaluate(async () => { const W = await import('/js/world.js'); const f = window.__dive; f.G.journal = true; const o = [], s = f.world.landmarks.spawn; for (let x = -160; x <= 160; x += 40) for (let z = -160; z <= 160; z += 40) o.push([x, z, Math.round(W.floorDepth(x, z))].join(',')); return JSON.stringify([s.x, s.y, s.z, s.yaw]) + ' ' + o.join(' ') + ' max ' + W.WORLD.maxDepth; })); } };
