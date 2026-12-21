// Real input, not the bot's: on --mobile, touches through CDP (pointer events as a phone makes them) on the left stick
// at 50%, 75% and 100% inside a patch with a pile down, and a real tap on the BUBBLE button reading DROP. On desktop,
// the keyboard: W alone, C + W in the patch and in open water. The game's own frame loop runs (real time).
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('catch', { grapes: 4 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const place = (where) => page.evaluate((where) => {
    const d = window.__dive, P = d.P, g = window.__v.parts.grapes, W = g.patches[1];
    const p = where === 'open' ? { x: W.x + 40, z: W.z } : { x: W.x - W.w * 0.3 * Math.cos(W.yaw), z: W.z + W.w * 0.3 * Math.sin(W.yaw) };
    for (let i = 0; i < 5; i++) { P.pos.set(p.x, -1.2, p.z); P.vel.set(0, 0, 0); P.yaw = where === 'open' ? Math.PI / 2 : Math.atan2(Math.cos(W.yaw), -Math.sin(W.yaw)); P.pitch = 0; P.air = 30; d.step(1 / 30); }
    return { zone: g.zone(P), x: p.x, z: p.z };
  }, where);
  const speed = () => page.evaluate(() => window.__dive.P.vel.length());
  const res = {};
  // drop 2 by the real button (mobile: a tap; desktop: the E key)
  await place('in');
  const btn = await page.evaluate(() => { const b = document.getElementById('btnB'), s = b.querySelector('span'), br = b.getBoundingClientRect(), sr = s.getBoundingClientRect(); return { text: s.textContent, fits: sr.left >= br.left - 1 && sr.right <= br.right + 1 && sr.top >= br.top - 1 && sr.bottom <= br.bottom + 1, w: br.width, h: br.height, label: b.getAttribute('aria-label') }; });
  res.btn = btn;
  for (let k = 0; k < 2; k++) { if (mobile) await page.tap('#btnB'); else { await page.keyboard.press('KeyE'); } await page.waitForTimeout(500); }
  res.pile = await page.evaluate(() => { const p = window.__v.parts.grapes.piles[1]; return { n: p && p.n, carried: window.__v.parts.grapes.count }; });
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const vp = page.viewportSize();
  const stickAt = async (frac, ms = 1600) => {
    await place('in');
    const x = Math.round(vp.width * 0.18), y = Math.round(vp.height * 0.7);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await page.waitForTimeout(60);
    for (let s = 1; s <= 4; s++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: Math.round(y - 58 * frac * s / 4), id: 1 }] }); await page.waitForTimeout(30); }
    let mx = 0; const t0 = Date.now(); let ring = false;
    while (Date.now() - t0 < ms) { await page.waitForTimeout(100); mx = Math.max(mx, await speed()); ring = ring || await page.evaluate(() => document.getElementById('stick').classList.contains('ch3-creeping')); }
    const zoneNow = await page.evaluate(() => window.__v.parts.grapes.zone(window.__dive.P));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(200);
    return { frac, max: +mx.toFixed(2), ring, zoneNow };
  };
  const keys = async (where, ks, ms = 1600) => {
    await place(where);
    for (const k of ks) await page.keyboard.down(k);
    let mx = 0; const t0 = Date.now();
    while (Date.now() - t0 < ms) { await page.waitForTimeout(100); mx = Math.max(mx, await speed()); }
    for (const k of ks) await page.keyboard.up(k);
    await page.waitForTimeout(300);
    return { where, ks: ks.join('+'), max: +mx.toFixed(2) };
  };
  if (mobile) {
    res.s50 = await stickAt(0.5); res.s75 = await stickAt(0.75); res.s100 = await stickAt(1.0, 1800);
    await page.screenshot({ path: __dirname + '/shots/stick-ring-m.png' });
  } else {
    res.w = await keys('in', ['KeyW'], 900); res.cw = await keys('in', ['KeyC', 'KeyW']); res.cwOpen = await keys('open', ['KeyC', 'KeyW']);
  }
  console.log(JSON.stringify(res));
  L.check('BUBBLE reads DROP in the patch and the word fits its button', res.btn.text === 'DROP' && res.btn.fits, JSON.stringify(res.btn));
  L.check('two real presses dropped two bunches', res.pile.n === 2 && res.pile.carried === 2, JSON.stringify(res.pile));
  if (mobile) {
    L.check('stick 50%: a creep (0.8 to 1.15 m/s), the ring shows', res.s50.max >= 0.7 && res.s50.max <= 1.19 && res.s50.ring, JSON.stringify(res.s50));
    L.check('stick 75%: still a creep (<= 1.19 m/s)', res.s75.max <= 1.19 && res.s75.max > 0.9, JSON.stringify(res.s75));
    L.check('stick 100%: full swim (> 4 m/s)', res.s100.max > 4, JSON.stringify(res.s100));
  } else {
    L.check('W alone in the patch: full swim', res.w.max > 4, JSON.stringify(res.w));
    L.check('C + W in the patch: a creep (<= 1.19 m/s)', res.cw.max <= 1.19 && res.cw.max > 0.8, JSON.stringify(res.cw));
    L.check('C + W in open water: a creep too', res.cwOpen.max <= 1.19 && res.cwOpen.max > 0.8, JSON.stringify(res.cwOpen));
  }
  L.summary(h);
};
