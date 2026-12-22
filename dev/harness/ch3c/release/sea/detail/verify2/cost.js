// The card's own count at 40 places, 4 ways round: whole frame, and (on the build with the lane) the same paused frame with the
// lane's meshes hidden. Places: every story stop and a fixed spread over the map, surface and under. Results to logs/cost-<tag>.json
const L = require('../lib.js'), fs = require('fs'); const TAG = (process.env.ON || 'after') + (process.argv.includes('--mobile') ? '-m' : '');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'); await page.setViewportSize(mob ? { width: 844, height: 390 } : { width: 1366, height: 768 }); await L.count(page); await L.gotoWV(page, h, L.seed7({ mended: 3 }, 'mend')); await L.dive(page); await L.setup(page);
  const P = [['arrive', -100, -1.4, -134], ['pierE', -28, 0, -58], ['pierN', -44, 0, -42], ['pierW', -64, 0, -52], ['underpier', -30, -1.6, -54], ['barndoor', -60, -4, -50], ['barn in W', -52, -4.2, -50], ['barn in E', -43, -4.2, -51], ['corral1', -40, -2.4, -79], ['corral1 S', -40, -2.4, -104], ['corral3', 42, -2.4, -79], ['corral3 S', 42, -2.4, -104], ['corral2', 4, -2, 17], ['saddle top N', 0, 0, 26], ['saddle top W', -14, 0, 38], ['saddle under E', 13, -1.4, 38], ['weedA', -103, -1.8, 90], ['weedB', -117, -2, -24], ['weedC', 109, -2, 63], ['flatA', -84, -1.3, 103], ['flatB', -107, -1.3, 10], ['flatC', 108, -1.3, 24], ['pool1', -46, -1.1, -111], ['pool2', 36, -1.1, -110], ['town N', -16, 0, -42], ['town E', 14, 0, -58], ['town S', -8, 0, -80]];
  for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 24 + i * 9; P.push(['wild' + i, Math.cos(a) * r, i % 3 ? -1.8 : 0, Math.sin(a) * r]); }
  const out = [];
  for (const [n, x, y, z] of P) for (let a = 0; a < 4; a++) {
    const w0 = a * Math.PI / 2 + 0.4; await L.stand(page, [x, y, z, x + Math.sin(w0) * 9, y && y - 1, z + Math.cos(w0) * 9], a ? 20 : 60);
    await page.evaluate(() => { window.__dive.G.paused = true; }); const w = await L.perFrame(page); let mine = null;
    if (L.LIFE) { await page.evaluate(() => { window.__h = window.__ch3.parts.life.meshes().map((m) => [m, m.visible]); window.__h.forEach(([m]) => { m.visible = false; }); }); const o = await L.perFrame(page); await page.evaluate(() => window.__h.forEach(([m, v]) => { m.visible = v; })); mine = [w.tri - o.tri, w.calls - o.calls]; }
    await page.evaluate(() => { window.__dive.G.paused = false; }); out.push([n + ' ' + a, w.tri, w.calls, mine]);
  }
  fs.writeFileSync(`${__dirname}/logs/cost-${TAG}.json`, JSON.stringify(out)); const top = (k) => out.slice().sort((a, b) => k(b) - k(a))[0];
  console.log(out.length, 'views; busiest', top((o) => o[1]), 'most calls', top((o) => o[2])); console.log('programs', await page.evaluate(() => window.__dive.renderer.info.programs.length));
  if (L.LIFE) { const t = top((o) => o[3][0]), c = top((o) => o[3][1]); console.log('lane: most triangles', t, 'most calls', c); L.check('the lane adds at most 35k triangles and 10 calls in any view', t[3][0] <= 35000 && c[3][1] <= 10); }
  L.check('whole frame inside 600k / 260', top((o) => o[1])[1] < 600000 && top((o) => o[2])[2] < 260); L.summary(h);
};
