// Does the fish spawn rule on the Rime Coast behave as in the live game? Park near each wall, let fish spawn, and
// count fish (alive) closer than 8 m to a wall or past it. Run with GAME_ROOT on the live game and the build.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
  await V.seed(page, h, V.REAL.save, 'rime');
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  await V.dive(page, 'scuba');
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world;
    let near = 0, past = 0, total = 0;
    const seenIds = new Set();
    for (const [x, z] of [[200, 0], [200, 100], [-200, 50], [-200, -40], [0, 172], [100, 170], [-120, 170]]) {
      for (let i = 0; i < 400; i++) { P.pos.set(x, -8, z); P.vel.set(0, 0, 0); P.air = 250; d.step(1 / 20); }
      for (const f of d.fish.fish) { if (f.dead || seenIds.has(f)) continue; seenIds.add(f); total++; const e = w.edge(f.origin ? f.origin.x : f.pos.x, f.origin ? f.origin.z : f.pos.z); if (e < 0) past++; else if (e < 8) near++; }
    }
    return { total, near, past };
  });
  console.log('RIMESPAWN', JSON.stringify(r), 'root', process.env.GAME_ROOT);
};
