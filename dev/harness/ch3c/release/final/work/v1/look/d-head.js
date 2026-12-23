// treading water at the reef's surface: is the head there? (GAME_ROOT: the build and the live game)
const A = require('./lib.js');
module.exports = async (p0, h) => { const page = await A.at(h, 'desk'); const T = process.env.TAG;
  for (const map of ['reef', 'rime']) { const s = A.ch2Done(); await A.goto(page, h, s, map); await A.startDive(page, 'snorkel');
    for (const y of [-0.4, -0.1]) { await page.evaluate((y) => { const d = window.__dive, P = d.P; for (let i = 0; i < 60; i++) { P.pos.set(0, y, -40); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; d.step(1 / 30); } document.getElementById('story').classList.add('hidden'); d.G.paused = true; }, y); await page.waitForTimeout(200); await A.shot(page, `head-${map}-${T}-${-y * 10}`); await page.evaluate(() => { window.__dive.G.paused = false; }); } }
};
