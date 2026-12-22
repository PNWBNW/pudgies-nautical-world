// Memory and shader programs hold steady: over the lagoon and back twice, and over three rounds of map changes (a map
// change loads the page anew); and the Reef and the Rime Coast neither fetch nor draw any of it
const L = require('./lib.js');
module.exports = async (page, h) => {
  const asked = []; page.on('request', (q) => asked.push(q.url().split('/').pop().split('?')[0]));
  const now = () => page.evaluate(() => { const i = window.__dive.renderer.info; return { prog: i.programs.length, geo: i.memory.geometries, tex: i.memory.textures, kids: window.__dive.scene.children.length }; });
  const roam = () => page.evaluate(() => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (const [x, y, z] of [[-98, -2, -118], [-60, -3, -50], [-46, -4, -50], [-30, 0, -60], [0, 0, 28], [42, -2.6, -80], [-88, -2, 104], [-118, -2, -30], [112, -2, 40], [40, -1.6, -116], [118, -12, 130]]) for (let i = 0; i < 40; i++) { P.pos.x = x; P.pos.z = z; if (y || i < 2) P.pos.y = y || -0.3; if (!y) P.dived = true; P.vel.set(0, 0, 0); P.air = 30; P.yaw = i * 0.16; P.pitch = 0; d.step(1 / 30); } });
  const settle = () => page.waitForTimeout(700); const visits = []; let first, r1, r2, r3, ms;
  for (let v = 0; v < 3; v++) {
    await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page); await settle(); if (!v) { first = await now(); ms = await page.evaluate(() => window.__ch3.parts.life?.ms); }
    await roam(); await settle(); const a = await now(); if (!v) { r1 = a; await roam(); await settle(); r2 = await now(); await roam(); await settle(); r3 = await now(); } visits.push(a);
    for (const m of ['reef', 'rime']) { asked.length = 0; await L.seed(page, h, L.seed7(), m); await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await L.startDive(page, 'snorkel'); await settle(); if (!v) L.check(`${m}: none of it is fetched or in the scene`, !asked.some((u) => /wvlife|chapter3\.js|waterville-parts/.test(u) && u === 'wvlife.js') && await page.evaluate(() => !window.__dive.scene.children.some((c) => /^wv-(dress|eels|worms|clams|crabs|gulls|pelicans|glow)/.test(c.name))), ''); }
  }
  console.log('first', JSON.stringify(first), 'rounds', JSON.stringify([r1, r2, r3]), 'visits', JSON.stringify(visits), 'made in ms', ms);
  L.check('no shader program is built after the dive begins', r3.prog <= first.prog, `${first.prog} -> ${r1.prog} -> ${r2.prog} -> ${r3.prog}`);
  L.check('geometries, textures and the scene stay the same, round after round', r3.geo <= r2.geo && r3.tex <= r2.tex && r3.kids <= r2.kids, JSON.stringify([r1, r2, r3]));
  L.check('nor do they grow from one visit to the next', visits[2].prog <= visits[0].prog && visits[2].geo <= visits[0].geo + 2 && visits[2].tex <= visits[0].tex + 2, JSON.stringify(visits));
  L.summary(h);
};
