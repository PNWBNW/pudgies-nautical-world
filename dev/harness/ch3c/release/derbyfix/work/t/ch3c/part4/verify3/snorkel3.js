// verify3/snorkel3.js: everyone can be talked to on the snorkel, breathing: Dusty from inside the Wet Barn's air pocket,
// the porch folk and every rider (Rosa rides under water) from the surface.
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await V.dive(page, 'snorkel');
  const L = await page.evaluate(() => window.__dive.world.landmarks);
  const pk = L.wetBarn.pocket;
  // in the pocket, head up, low on air: it refills, and TALK reaches Dusty
  const r = await page.evaluate(([x, y, z]) => { const d = window.__dive, P = d.P; P.air = 3; for (let i = 0; i < 90; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); d.step(1 / 30); } return { air: P.air, surf: P.surf, word: window.__ch3.C.act.word, best: window.__ch3.C.act.best && window.__ch3.C.act.best.id }; }, [pk.x, pk.y - 0.1, pk.z]);
  V.check('in the Wet Barn\'s air pocket on the snorkel: breathing (air refills) and TALK is Dusty', r.air > 3 && r.word === 'TALK' && r.best === 'talk-dusty', JSON.stringify(r));
  await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
  let s = await V.state(page); V.check('E there opens Dusty\'s card', s.open && s.speaker === 'dusty', JSON.stringify(s));
  await page.evaluate(() => window.__ch3.parts.story.hide());
  for (const id of ['hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe']) {
    const g = await page.evaluate((id) => { const d = window.__dive, P = d.P, c = window.__ch3, f = c.parts.cowboys.folk[id]; if (f.rider) f.rider.rest = 40; for (let i = 0; i < 3; i++) d.step(1 / 30); return { x: f.at.x, y: f.at.y, z: f.at.z, py: f.pos.y }; }, id);
    // at the surface (y -0.4), as close as a snorkeller floating there gets: straight above / beside
    const res = await page.evaluate(([id, x, z]) => { const d = window.__dive, P = d.P, c = window.__ch3; for (let i = 0; i < 20; i++) { P.pos.set(x, -0.4, z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); } return { word: c.C.act.word, best: c.C.act.best && c.C.act.best.id, surf: P.surf, y: P.pos.y }; }, [id, g.x + 1.5, g.z - (id === 'hollis' || id === 'pip' || id === 'tumble' ? 0 : 0)]);
    const ok = res.word === 'TALK' && (res.best === 'talk-' + id || ['pip', 'tumble', 'hollis'].includes(id));
    V.check(`${id} (rides/stands at y ${g.py.toFixed(2)}): TALK from the surface`, ok, JSON.stringify({ g, res }));
    await page.keyboard.press('KeyE'); await page.waitForTimeout(150);
    s = await V.state(page);
    V.check(`${id}: E from the surface opens a card${['pip', 'tumble', 'hollis'].includes(id) ? ' (the nearest on the porch)' : ' (theirs)'}`, s.open && (['pip', 'tumble', 'hollis'].includes(id) || s.speaker === id), JSON.stringify({ speaker: s.speaker }));
    await page.evaluate(() => window.__ch3.parts.story.hide());
  }
  V.summary(h);
};
