// MY Old Wanderer test. Real input to get near and hold still (W / the thumb with --mobile); BUBBLE by its key (E) or,
// on --mobile, a real tap on the BUBBLE button.
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
const MAMA = '"That one\'s a mama, she lives here!"';
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('catch', { talked: ['hello', 'hattie', 'dusty', 'hollis'] }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const cdp = MOB ? await page.context().newCDPSession(page) : null;
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
  const go = async () => { if (MOB) { await touch('touchStart', [[140, 260, 1]]); await touch('touchMove', [[140, 200, 1]]); } else await page.keyboard.down('KeyW'); };
  const stop = async () => { if (MOB) await touch('touchEnd', []); else await page.keyboard.up('KeyW'); };
  const bubble = async () => { if (MOB) { const r = await page.evaluate(() => { const b = document.getElementById('btnB').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await page.touchscreen.tap(r[0], r[1]); } else await page.keyboard.press('KeyE'); await page.waitForTimeout(250); };
  const startNear = (off = 3.2) => page.evaluate((off) => {
    const d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === 's8'), c = S.centre('s8');
    const bx = -s.dir.x, bz = -s.dir.z, l = Math.hypot(bx, bz) || 1;   // from in front of her head
    const x = c.x + s.dir.x / l * off, z = c.z + s.dir.z / l * off, y = Math.min(-0.5, c.y + 0.4);
    for (let i = 0; i < 10; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - x, c.z - z); P.pitch = Math.atan2(c.y - y, off) * 0.4; d.step(1 / 30); }
  }, off);
  const reach = () => page.evaluate(() => +window.__ch3.parts.snails.reach('s8').toFixed(2));
  const approach = async (r = 1.8) => { await go(); for (let k = 0; k < 100; k++) { await page.waitForTimeout(30); if (await reach() < r) break; } await stop(); };
  check('she cannot be carried (take refuses)', await page.evaluate(() => window.__ch3.parts.snails.pickNow('s8') === false && !window.__ch3.parts.snails.state().carried.includes('s8')));
  let s = await L.sst(page); const sh0 = s.shells;
  await startNear(); await approach();
  let mid = null;
  for (let k = 0; k < 80; k++) { await L.gwait(page, 0.05); s = await L.sst(page); if (!mid && s.target === 's8' && s.dwell > 0.8) mid = { herCurl: s.curls[7], babies: s.babies.slice() }; if (s.wanderer) break; }
  // hold on another 2 s, then look
  await L.gwait(page, 0.6);
  s = await L.sst(page);
  console.log('mid', JSON.stringify(mid), 'after', JSON.stringify({ w: s.wanderer, c: s.carried, her: s.curls[7], babies: s.babies, shells: s.shells, word: s.word, leaveOK: s.leaveOK, reach: await reach() }));
  check('holding still by her: she stays put (no curl, not carried, still shown)', s.curls[7] === 0 && !s.carried.includes('s8') && s.shown[7] && (!mid || mid.herCurl === 0));
  check('her babies curl round her', s.babies.length === 6 && s.babies.every((b) => b > 0.5), JSON.stringify(s.babies));
  check('she counts as found (1 of 8), +5 pearl shells', s.wanderer && s.found === 1 && s.shells === sh0 + 5, `${sh0}->${s.shells}`);
  const w = await L.btnB(page);
  const fit = await page.evaluate(() => { const b = document.getElementById('btnB'), sp = b.querySelector('span'), rb = b.getBoundingClientRect(), rs = sp.getBoundingClientRect(); return { b: [rb.width, rb.height], s: [rs.left - rb.left, rs.right - rb.right, rs.width], aria: b.getAttribute('aria-label') }; });
  check('BUBBLE reads LEAVE HER, fits its button', w === 'LEAVE HER' && fit.s[0] >= -1 && fit.s[1] <= 1, JSON.stringify(fit));
  await page.screenshot({ path: __dirname + '/shots/wanderer-leave' + (MOB ? '-m' : '') + '.png' });
  let sv = await L.read(page);
  check('saved: ranch.wandererFound, ch3paid.wanderer, shells', sv.ranch.wandererFound === true && sv.ch3paid.wanderer === true && sv.shells === sh0 + 5);
  await bubble();
  const c = await L.cardNow(page);
  console.log('card', JSON.stringify(c));
  check('LEAVE HER: Pip or Tumble says the line verbatim', c && (c.title === 'Pip' || c.title === 'Tumble') && c.text === MAMA, JSON.stringify(c));
  s = await L.sst(page);
  check('mama remembered; no pay again', s.talked.includes('mama') && s.shells === sh0 + 5);
  await page.screenshot({ path: __dirname + '/shots/wanderer-card' + (MOB ? '-m' : '') + '.png' });
  await page.evaluate(() => window.__ch3.parts.story.hide());
  // stay by her 3 s more: nothing new (no repeat find until you have swum off)
  await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 90; i++) { d.P.vel.set(0, 0, 0); window.__b.tick(); } });
  s = await L.sst(page);
  check('staying on: nothing more, still not carried', s.shells === sh0 + 5 && !s.carried.length, JSON.stringify(s.log.slice(-4)));
  // swim off 12 m, come back, hold still: found again, pays nothing
  await page.evaluate(() => { const B = window.__b, P = window.__dive.P; B.swim({ x: P.pos.x + 12, y: -0.4, z: P.pos.z }, 1, 0.8, 30); B.wait(1, 0); });
  await startNear(); await approach();
  await L.gwait(page, 3);
  s = await L.sst(page);
  check('again later: no pay, no carry', s.shells === sh0 + 5 && !s.carried.includes('s8') && s.paid.wanderer, JSON.stringify({ shells: s.shells, log: s.log.slice(-3) }));
  // reload
  await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('reload: still found, paid; her spot shows her (she lives there)', s.wanderer && s.paid.wanderer && s.shown[7]);
  // replay
  await Promise.all([page.waitForNavigation({ timeout: 120000 }), page.evaluate(() => window.__dive.replayChapter(3))]);
  await L.ready(page);
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.snails, null, { timeout: 60000 });
  await page.click('#start'); await L.waitStills(page); await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
  await page.evaluate(() => { window.__dive.setOutfit('snorkel'); window.__dive.input.state.enabled = true; }); await L.setup(page);
  s = await L.sst(page); const sh1 = s.shells;
  check('after replay: not found on this run, still paid', !s.wanderer && s.paid.wanderer);
  await startNear(); await approach();
  for (let k = 0; k < 60 && !s.wanderer; k++) { await L.gwait(page, 0.1); s = await L.sst(page); }
  check('after replay: found again, pays nothing', s.wanderer && s.shells === sh1, `${sh1}->${s.shells}`);
  // without LEAVE HER: swim off; the next card with Pip, Tumble or Hollis starts with the line
  await page.evaluate(() => { const B = window.__b, P = window.__dive.P; B.swim({ x: P.pos.x + 14, y: -0.4, z: P.pos.z }, 1, 0.8, 30); });
  const T = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.tumble);
  await page.evaluate((T) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 6; i++) { P.pos.set(T.x, -0.3, T.z - 2.2); P.vel.set(0, 0, 0); B.tick(); } B.wait(1, 0); }, T);
  const word2 = await L.btnB(page);
  await bubble();
  const c2 = await L.cardNow(page);
  console.log('next card', word2, JSON.stringify(c2));
  check('the next card with the kids opens with the mama line', c2 && c2.text === MAMA, JSON.stringify(c2));
  L.summary(h);
};
