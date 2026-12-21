// verify3/loader3.js: each part 4 file missing (404) in turn: Waterville still loads, the dive starts, no page error;
// what's left still works as far as it can.
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const file of ['ch3story.js', 'talk.js', 'cowboys.js']) {
    const errs0 = h.log.filter((l) => /pageerror/.test(l)).length;
    await page.unrouteAll?.().catch(() => {});
    await page.route('**/js/' + file, (r) => r.fulfill({ status: 404, body: 'nope' }));
    await V.gotoWV(page, h, V.seedStep('arrive'));
    await page.evaluate(() => window.__dive.startDive()); await page.waitForTimeout(500);
    await page.evaluate(() => { window.__dive.setOutfit('snorkel'); window.__dive.input.state.enabled = true; });
    const r = await page.evaluate(() => { const d = window.__dive, P = d.P; const pier = d.world.landmarks.pier; for (let i = 0; i < 60; i++) { P.pos.set(pier.x0 - 12, -0.4, pier.z - 10); P.vel.set(0, 0, 0); d.step(1 / 30); } return { mode: d.G.mode, parts: Object.fromEntries(Object.entries(window.__ch3.parts).map(([k, v]) => [k, !!v])), card: !document.getElementById('story').classList.contains('hidden'), btn: document.querySelector('#btnB span').textContent }; });
    const pe = h.log.filter((l) => /pageerror/.test(l)).length - errs0;
    V.check(`${file} missing: the dive plays, no page error`, r.mode === 'play' && pe === 0, JSON.stringify(r));
    await page.unroute('**/js/' + file);
  }
  const e = h.log.filter((l) => /pageerror/.test(l)); V.check('no page errors at all', e.length === 0, e.join(' | '));
  console.log('RESULT done');
};
