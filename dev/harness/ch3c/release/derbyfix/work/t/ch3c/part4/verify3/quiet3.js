// verify3/quiet3.js: no card opens untapped except Ma Hattie's first hello. A sweep of the whole lagoon (every 10 m at
// the surface, every 20 m at 2.5 and 5 m down, 0.5 s at each spot, nobody tapped), then 150 s loitering in reach of
// every one of the folk and the board, riders passing, the journal opened and shut by the pier; then a reload, the
// same again. Any card that opens is recorded with where you were; only the hello may open, once, near her pier.
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const sweep = async (label) => page.evaluate(async (label) => {
    const d = window.__dive, P = d.P, c = window.__ch3, st = c.parts.story, L = d.world.landmarks;
    const ha = c.parts.cowboys.where('hattie');
    const got = [];
    const at = (x, y, z, n) => { for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = Math.max(P.air, 5); d.step(1 / 30); if (st.open) { got.push({ kind: st.kind, who: st.speaker, x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1), dH: +Math.hypot(x - ha.x, z - ha.z).toFixed(1), surf: P.surf, title: document.getElementById('story-title').textContent }); st.hide(); } } };
    // the sweep, in rows (yaw changes too, so the camera looks every way)
    let k = 0;
    for (let z = -170; z <= 170; z += 10) for (let x = -170; x <= 170; x += 10) { P.yaw = (k++ % 4) * 1.57; at(x, -0.4, z, 15); }
    window.__frames = k * 15;
    for (const y of [-2.5, -5]) for (let z = -170; z <= 170; z += 20) for (let x = -170; x <= 170; x += 20) { const fl = -(d.world.floorDepth ? d.world.floorDepth(x, z) : 6); if (y > fl + 0.4) at(x, y, z, 15); }
    // loiter in reach of everyone (150 s in all), riders going by on their loops
    const cb = c.parts.cowboys;
    for (const f of cb.list) { if (!f.on) continue; const a = f.at; for (let s = 0; s < 4; s++) at(a.x + 2 * Math.cos(s), f.air ? -0.4 : a.y, a.z + 2 * Math.sin(s) - (f.air ? 0 : 0), 120); }
    at(L.pier.board.x, -0.4, L.pier.board.z + 2, 300);
    for (const r of cb.riders) { const i = 7; at(r.px[i] + 3, -0.4, r.pz[i], 450); }
    return got;
  }, label);
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  let s = await V.state(page);
  V.check('the arrival is a toast, not a card', !s.open && !s.shown, JSON.stringify(s));
  // the journal open by the pier: the hello waits while the game stands still
  const ha = await V.folk(page, 'hattie');
  await V.put(page, ha.ax, -0.4, ha.az - 30, 0, 0, 5);
  await page.click('#menu').catch(() => {}); await page.waitForTimeout(300);
  await page.evaluate(([x, z]) => { const d = window.__dive, P = d.P; for (let i = 0; i < 30; i++) { P.pos.set(x, -0.4, z); d.step(1 / 30); } }, [ha.ax, ha.az - 8]);
  s = await V.state(page);
  const jOpen = await page.evaluate(() => window.__dive.G.journal);
  V.check('journal open by the pier: no hello behind it', jOpen && !s.open, JSON.stringify({ jOpen, open: s.open }));
  await page.click('#jclose').catch(() => {}); await page.waitForTimeout(500);
  s = await V.state(page);
  V.check('journal shut, still by the pier: now the hello opens', s.open && s.kind === 'hello', JSON.stringify(s));
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  await V.put(page, -150, -0.4, -150, 0, 0, 5);
  const got = await sweep('first');
  console.log('  cards that opened untapped:', JSON.stringify(got));
  const hello = got.filter((g) => g.kind === 'hello');
  V.check('the hello opened exactly once', hello.length === 1, JSON.stringify(hello));
  V.check('it opened near her pier (within 16 m) at the open surface', hello.length === 1 && hello[0].dH <= 16 && hello[0].y > -1 && hello[0].surf === 0, JSON.stringify(hello));
  V.check('no other card opened untapped (whole lagoon, 150 s by every one of them)', got.length === hello.length, JSON.stringify(got.filter((g) => g.kind !== 'hello')));
  s = await V.state(page);
  V.check('the hello is remembered (talked has hello), the step still arrive', s.talked.includes('hello') && s.step === 'arrive', JSON.stringify(s));
  await page.reload(); await V.ready(page); await page.waitForTimeout(400);
  await V.dive(page, 'snorkel');
  const got2 = await sweep('again');
  V.check('after a reload: no card at all opens untapped, the hello neither', got2.length === 0, JSON.stringify(got2));
  V.summary(h);
};
