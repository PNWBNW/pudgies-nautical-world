// volume, width, height, closed skin; worn things over random swims (same inputs, both builds); the silhouette
const S = require('../studio.js');
module.exports = async (page, h) => {
  await S.open(page, h); await page.evaluate(require('./lib.js'));
  // the ruler itself
  const c = await page.evaluate(() => { const g = new S.THREE.SphereGeometry(0.5, 64, 48), s = K.sdf(K.tris(g, g.index.count / 3)); return [s(0.6, 0, 0), s(0.3, 0.1, 0), s(0, 0, 0.45), K.solid(K.tris(g, g.index.count / 3)).v / (Math.PI / 6)]; });
  S.check('ruler', Math.abs(c[0] - 0.1) < 0.002 && c[1] < -0.17 && Math.abs(c[2] + 0.05) < 0.002 && Math.abs(c[3] - 1) < 0.01, c.map((x) => x.toFixed(4)).join(' '));
  const V = await page.evaluate(() => { const o = {}; for (const mod of ['base', 'now']) { const r = (o[mod] = {}); for (const of_ of ['none', 'snorkel', 'scuba']) { const p = S.M[mod].PG.createPenguin(); p.setOutfit(of_); const s = p.body.children.find((x) => x.userData.eggRatio); r['player ' + of_] = K.solid(K.tris(s.geometry, s.geometry.index.count / 3)); }
      for (const f of S.folkOf(mod).list) for (const pose in f.poses) for (const lod of ['near', 'far']) { const q = f.poses[pose], m = new S.THREE.Matrix4().makeScale(f.mesh.scale.x, f.mesh.scale.y, f.mesh.scale.z).multiply(q.M); const e = r[`${f.id} ${pose} ${lod}`] = K.solid(K.tris(q[lod], lod === 'near' ? 5760 : 1440, m)); e.full = (q.top - q.bottom) * f.h; } } return o; });
  for (const k in V.base) { const b = V.base[k], n = V.now[k], j = k.startsWith('jinx'), pl = k.startsWith('player'), sw = k.includes('swim'), r = n.v / b.v, w = n.e[0] / b.e[0], hh = pl ? n.e[2] / b.e[2] : n.e[1] / b.e[1];
    S.check('body ' + k, r > 0.795 && r < (j ? 0.86 : 0.825) && Math.abs(w - (j ? 0.93 : 0.89)) < 0.01 && !n.open && n.v > 0 && (sw || (Math.abs(hh - 1) < 0.005 && (pl || Math.abs(n.full / b.full - 1) < 0.005))), `vol ${r.toFixed(4)} width ${w.toFixed(4)} height ${hh.toFixed(4)}${n.full ? ' over all ' + (n.full / b.full).toFixed(4) : ''} open ${n.open} | m: ${n.e.map((x) => x.toFixed(3))}`); }
  // random swims: one stream of inputs, both builds, looked at 45 times per dress
  const sum = {};
  for (const outfit of ['snorkel', 'scuba', 'none']) for (const hat of [0, 1]) {
    const R = await page.evaluate(([outfit, hat]) => {
      const T = S.THREE, two = ['base', 'now'].map((m) => { const p = S.M[m].PG.createPenguin(); p.setOutfit(outfit); p.setHat(!!hat); return [m, p]; }); let seed = 77 + hat; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); const E = new T.Euler(0, 0, 0, 'YXZ'), out = []; let a = {}, rx = 0, now = 0, k = 0;
      for (let leg = 0; leg < 15; leg++) { const w = Math.floor(rnd() * 9); a = [{ speed: 0 }, { speed: 3 + 6 * rnd(), turn: 4 * rnd() - 2 }, { speed: 14, dashing: true }, { charge: rnd() < 0.5 ? 1 : rnd(), speed: 1 }, { tread: 1, speed: 3 * rnd() }, { tread: rnd(), speed: 2 }, { ride: 1, speed: 14 * rnd(), lean: 2 * rnd() - 1 }, { speed: 9, leap: rnd() < 0.5 ? 1 : rnd() }, { stunned: true }][(leg + w * (leg > 8)) % 9]; const goal = a.ride || a.tread ? -Math.PI / 2 * (a.ride || a.tread) : 2.8 * rnd() - 1.4;
        for (let i = 0; i < 48; i++) { rx += (goal - rx) * 0.08; for (const [, p] of two) { p.root.quaternion.setFromEuler(E.set(rx, 0, 0)); if (leg === 5 && i === 10) p.headShake(); if (leg === 7 && i === 30) p.gulp(); p.update(1 / 60, a); } if (i % 16 === 15) { const [b, n] = two.map(([m, p]) => K.worn(m, p)); out.push({ leg: JSON.stringify(a), r: b.map((q, j) => { const z = n[j]; if (z.nm !== q.nm || z.d.length !== q.d.length) return { nm: q.nm, bad: 1 }; const mn = (d) => Math.min(...d), av = (d) => d.reduce((s, x) => s + Math.max(0, x), 0) / d.length; let g = 0; q.d.forEach((x, i2) => { g = Math.max(g, Math.max(0, z.d[i2]) - Math.max(0, x)); }); return { nm: q.nm, lo: [mn(q.d), mn(z.d)], av: [av(q.d), av(z.d)], g }; }) }); } } }
      return out; }, [outfit, hat]);
    for (const { leg, r } of R) for (const q of r) { if (q.bad) { S.check('same pieces ' + q.nm, false); continue; } const s = (sum[outfit + ' ' + q.nm] ??= { gap: -9, mean: -9, any: 0, sink: -9, at: {} }), up = (k, v) => { if (v > s[k]) { s[k] = v; s.at[k] = leg + (hat ? ' hat ' : ' ') + q.lo.map((x) => (x * 100).toFixed(1)); } }; up('gap', Math.max(0, q.lo[1]) - Math.max(0, q.lo[0])); up('mean', q.av[1] - q.av[0]); up('any', q.g); up('sink', Math.max(0, -q.lo[1]) - Math.max(0, -q.lo[0])); }
  }
  for (const [k, s] of Object.entries(sum)) { const cm = (x) => (x * 100).toFixed(2); S.check('worn ' + k, s.gap <= 0.02 && s.mean <= 0.02 && s.sink <= 0.005, `gap +${cm(s.gap)} mean +${cm(s.mean)} any point +${cm(s.any)} deeper +${cm(s.sink)}` + (s.any > 0.02 ? ` [${s.at.any}]` : '') + (s.sink > 0.003 ? ` {${s.at.sink}}` : '')); }
  S.summary();
};
