const L = require('../lib.js');
module.exports = async (page, h) => {
  const s = L.seedDone({ talked: [...L.TALKED10] }); s.outfit = 'snorkel';
  await L.gotoWV(page, h, s); await L.dive(page, 'snorkel'); await L.setup(page);
  const o = await page.evaluate(() => {
    const c = window.__ch3, D = c.parts.derby, B = window.__b, P = window.__dive.P;
    for (let i = 0; i < 30; i++) B.tick();
    D.choose('reef'); for (let i = 0; i < 60; i++) B.tick();
    const hz = c.parts.cowboys.where('hattie');
    const riders = D.state().riders.map((r) => [r.id, r.x, r.z]);
    const res = [];
    for (let a = 0; a < 16; a++) for (const r of [2, 3, 4, 5]) {
      const x = hz.x + Math.sin(a / 16 * 6.283) * r, z = hz.z + Math.cos(a / 16 * 6.283) * r;
      P.pos.set(x, -0.3, z); P.vel.set(0, 0, 0); for (let i = 0; i < 3; i++) B.tick();
      res.push(`${a}/${r}:${c.C.act.word}:${(c.C.act.rows || []).length}`);
    }
    return { hz: [hz.x, hz.z], ls: D.lineSpot, riders, res: res.join(' '), cur: c.C.act.cur?.id || null };
  });
  console.log(JSON.stringify(o, null, 1));
};
