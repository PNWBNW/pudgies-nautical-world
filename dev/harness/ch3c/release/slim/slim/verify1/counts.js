const S = require('../studio.js');
module.exports = async (page, h) => { await S.open(page, h);
  for (const [o, hat] of [['none', 0], ['snorkel', 0], ['snorkel', 1], ['scuba', 0], ['scuba', 1]]) { const [b, n] = await page.evaluate(([o, hat]) => [S.meshStats(o, hat, 'base'), S.meshStats(o, hat, 'now')], [o, hat]); S.check(`player ${o} hat ${hat}`, n.tris <= b.tris && n.calls <= b.calls && n.built <= b.built, JSON.stringify([b, n])); }
  const f = await page.evaluate(() => ['base', 'now'].map((mod) => { const out = {}; for (const f of S.folkOf(mod).list) for (const [k, q] of Object.entries(f.poses)) out[f.id + ' ' + k] = [q.geo.attributes.position.count / 3, q.near.index.count / 3, q.far.index.count / 3].join('/'); return out; }));
  S.check('folk: same triangles, every person and pose', JSON.stringify(f[0]) === JSON.stringify(f[1]), JSON.stringify(f[1])); S.summary(); };
