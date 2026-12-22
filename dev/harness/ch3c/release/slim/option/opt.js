// three bodies side by side: the first egg, 10% lighter (volume), 20% lighter (about 10% narrower to the eye)
const S = require('../slim/studio.js'), path = require('path');
const swap = (s, RH, RX, RF, RB) => s.replace('const RH = 0.456,', `const RH = ${RH},`).replace('const RX = 0.5277, RF = 0.5407, RB = 0.4777;', `const RX = ${RX}, RF = ${RF}, RB = ${RB};`);
module.exports = async (page, h) => {
  await S.open(page, h, { lean: (s) => swap(s, 0.437, 0.4985, 0.5105, 0.451) });
  const mods = ['base', 'now', 'lean'];
  const v = await page.evaluate((mods) => mods.map((m) => { const pg = S.M[m].PG.createPenguin(), k = pg.body.children.find((x) => x.userData.eggRatio), g = k.geometry; g.computeBoundingBox(); const b = g.boundingBox; return { m, v: S.volume(g, new S.THREE.Matrix4(), g.index.count / 3).v, w: b.max.x - b.min.x, h: b.max.z - b.min.z }; }), mods);
  for (const r of v) console.log(r.m, 'volume', (r.v / v[0].v).toFixed(3), 'width', (r.w / v[0].w).toFixed(3), 'height', (r.h / v[0].h).toFixed(3));
  const shot = async (n, l, o, z) => { await page.setViewportSize({ width: z[0], height: z[1] }); await page.evaluate(([l, o]) => S.sheet(l, o), [l, o]); await page.screenshot({ path: path.join(__dirname, 'shots', n + '.png') }); };
  const up = { stance: 'up', args: { tread: 1 }, outfit: 'snorkel', hat: 1 };
  await shot('front', mods.map((mod) => ({ mod, ...up })), { cam: [0, 0.05, 11], cols: 3, dx: 1.5 }, [1200, 660]);
  await shot('side', mods.map((mod) => ({ mod, ...up })), { cam: [0.8, 0.08, 11], cols: 3, dx: 1.5 }, [1200, 660]);
  await shot('swim', mods.map((mod) => ({ mod, outfit: 'snorkel', hat: 1, args: { speed: 6 } })), { cam: [2.7, 0.3, 11], cols: 3, dx: 1.6 }, [1200, 660]);
};
