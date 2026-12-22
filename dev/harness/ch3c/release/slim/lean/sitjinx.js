// the seated Jinx (the derby's saddle), on ch3-build against the trial merge: bash mrun.sh .../sitjinx.js : the spurs against the skin and the foot, and pictures
const S = require('./studio.js');
const src = require('fs').readFileSync(__dirname + '/verify1/m.js', 'utf8'), tools = src.slice(src.indexOf('const T = S.THREE, W ='), src.indexOf('\n  });\n  const cm'));
module.exports = async (page, h) => { await S.open(page, h); await page.evaluate(tools + ';0');
  const r = await page.evaluate(() => ['base', 'now'].map((m) => { const L = W.folk(m, 'jinx', 'sit', [0]), foot = L.filter((q) => q.nm.includes('ffa238')).map((q) => W.bvh(q.tris)); return L.filter((q) => q.nm.includes('dfe6f0')).map((q) => ({ skin: +(Math.min(...q.d) * 100).toFixed(1), foot: +(Math.min(...q.pts.map((p) => Math.min(...foot.map((f) => f.sd(...p.slice(0, 3)))))) * 100).toFixed(1) })); }));
  console.log('ch3-build', JSON.stringify(r[0]), 'merge', JSON.stringify(r[1])); S.check('seated spurs: out of the skin, on the foot', r[1].every((q) => q.skin > -0.5 && q.foot < 2)); S.summary();
  await S.shot(page, 'sit-jinx', ['base', 'now'].flatMap((mod) => [0.4, 1.4, 2.4, 3.1].map((yaw) => ({ mod, folk: 'jinx', pose: 'sit', yaw }))), { cam: [0, -0.1, 17], cols: 8, dx: 1.35, dy: 2, at: [0, 0.75, 0], fov: 7.5 }, [1900, 460]);
};
