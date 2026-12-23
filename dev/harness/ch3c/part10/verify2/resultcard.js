// verify2: the harder derbies' result card (place, time, "A new best!", the best) must stay up to be read. A Reef Cup
// ridden by the gallop bot; at the finish the rider either lets go of the stick, or keeps it pushed (as racing players
// do across a line) for 3 s. The card should still be up (or have been closed only by the player).
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(L.rbInPage);
  for (const [hold, seed] of [[false, 11], [true, 11], [true, 12]]) {
    await page.evaluate(() => { const c = window.__ch3, B = window.__b; for (let i = 0; i < 300; i++) { if (c.parts.story.open) B.press('b'); B.tick(); } });
    await page.evaluate(() => window.__ch3.parts.derby.choose('reef'));
    await L.toLine(page, 1);
    await page.evaluate(() => window.__ch3.parts.derby.lineUp());
    await page.evaluate((s) => window.__rb.start({ seed: s, help: false, rings: 0.9, gallop: true }), seed);
    const r = await page.evaluate((hold) => {
      const c = window.__ch3, D = c.parts.derby, B = window.__b, rb = window.__rb, P = window.__dive.P, st = window.__dive.input.state;
      let k = 0; while (!(D.me.done && c.parts.story.open) && k < 30 * 400) { rb.ticks(1); k++; }
      const opened = c.parts.story.open, title = document.getElementById('story-title').textContent, text = document.getElementById('story-text').textContent;
      const x0 = P.pos.x, z0 = P.pos.z;
      // after the finish: the stick held straight on (moveY 1) or let go
      rb.stop();
      const poll0 = window.__dive.input.poll; window.__dive.input.poll = (dt) => { poll0(dt); st.moveY = hold ? 1 : 0; st.moving = hold; st.moveX = 0; st.lookX = 0; };
      let closedAt = -1; for (let i = 0; i < 90; i++) { B.tick(); if (!c.parts.story.open && closedAt < 0) closedAt = +(i / 30).toFixed(2); }
      window.__dive.input.poll = poll0;
      return { hold, opened, title, text, closedAt, moved: +Math.hypot(P.pos.x - x0, P.pos.z - z0).toFixed(1), still: c.parts.story.open, place: D.me.place, time: D.me.time };
    }, hold);
    console.log(JSON.stringify(r));
    check(`result card ${hold ? 'with the stick still pushed' : 'with the stick let go'} (seed ${seed}): still up 3 s after the finish`, r.opened && r.still, `closed by itself after ${r.closedAt} s, ${r.moved} m ridden: "${r.text}"`);
  }
  L.summary(h);
};
