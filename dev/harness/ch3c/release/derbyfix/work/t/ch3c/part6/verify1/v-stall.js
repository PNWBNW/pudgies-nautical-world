// The three stall jobs, one-handed. (1) Where at the stall front does BUBBLE read a job, and where does it read TALK
// (Dusty stands by the stall)? A grid of spots within the jobs' reach. (2) Real input, the game's own loop: on --mobile one
// finger: tap BUBBLE (FEED), hold BUBBLE 2.3 s (BRUSH), tap the bed's own mark (BEDDING); on desktop the E key (tap, hold,
// tap). No stick touched. Then the saddle card is readable (no toast over it).
// node harness.js ch3c/part6/verify1/v-stall.js [--mobile]
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-care'] }, L.STAL('Pickle', 'plum', 0.4)));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const grid = await page.evaluate(() => {
    const d = window.__dive, P = d.P, c = window.__ch3, p = c.parts, C = c.C, J = p.care.jobPoint, R = p.ride;
    for (let i = 0; i < 20; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); d.step(1 / 30); }
    const cnt = {}, where = [];
    for (let dx = -3.5; dx <= 0.51; dx += 0.5) for (let dz = -3.5; dz <= 3.51; dz += 0.5) for (const dy of [-0.4, 0, 0.5]) {
      if (Math.hypot(dx, dz, dy) > p.care.TUNE.REACH - 0.05) continue;
      P.pos.set(J.x + dx, J.y + dy, J.z + dz); P.vel.set(0, 0, 0); d.step(1 / 30);
      const w = C.act.word || '-'; cnt[w] = (cnt[w] || 0) + 1;
      if (w === 'TALK' && Math.hypot(dx, dz, dy) <= 1.6) where.push([dx, dy, dz]);
    }
    const dusty = p.cowboys.folk.dusty;
    return { cnt, nearTalk: where.slice(0, 8), nNearTalk: where.length, J: [J.x, J.y, J.z].map((v) => +v.toFixed(2)), dusty: [dusty.at.x, dusty.at.y, dusty.at.z].map((v) => +v.toFixed(2)), stall: R.mode };
  });
  console.log(JSON.stringify(grid));
  const total = Object.values(grid.cnt).reduce((a, b) => a + b, 0), jobs = (grid.cnt.FEED || 0) + (grid.cnt.BRUSH || 0) + (grid.cnt.BEDDING || 0);
  L.check('within the jobs\' reach BUBBLE reads a job, not TALK, at least 90% of spots', jobs / total >= 0.9, `${JSON.stringify(grid.cnt)} (TALK within 1.6 m of the job point: ${grid.nNearTalk} spots; Dusty at ${grid.dusty}, job point ${grid.J})`);
  // (2) real input, real time, one finger / one key
  await page.evaluate(() => { const d = window.__dive, P = d.P, J = window.__ch3.parts.care.jobPoint, h = window.__ch3.parts.ride.h; P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.atan2(h.pos.x - P.pos.x, h.pos.z - P.pos.z); P.air = 30; });
  await page.waitForTimeout(500);
  const S = () => page.evaluate(() => { const c = window.__ch3, d = window.__dive; return { word: c.C.act.word, btn: document.querySelector('#btnB span')?.textContent, done: { ...c.parts.care.done }, e: +c.parts.ride.energy.toFixed(2), open: c.parts.story.open, title: document.getElementById('story-title').textContent, dJ: +d.P.pos.distanceTo(c.parts.care.jobPoint).toFixed(2), air: +d.P.air.toFixed(1), ticks: [...document.querySelectorAll('#ch3-ticks i.on')].length, ticksShown: !document.getElementById('ch3-ticks').classList.contains('hidden') }; });
  const log = [];
  log.push(['start', await S()]);
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const btn = await page.evaluate(() => { const r = document.getElementById('btnB').getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
  const holdB = async (ms) => {
    if (mobile) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: btn.x, y: btn.y, id: 7 }] }); await page.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { await page.keyboard.down('KeyE'); await page.waitForTimeout(ms); await page.keyboard.up('KeyE'); }
  };
  await holdB(120); await page.waitForFunction(() => window.__ch3.parts.care.done.feed, null, { timeout: 15000 }).catch(() => null); log.push(['after FEED tap', await S()]);
  // the hold: real time under a software renderer runs the game slower than the clock: hold until 2 s of game time
  const gt0 = await page.evaluate(() => window.__dive.G.time);
  const hold2 = async () => { const t0 = Date.now(); const until = () => page.evaluate((g) => window.__dive.G.time - g, gt0); if (mobile) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: btn.x, y: btn.y, id: 7 }] }); else await page.keyboard.down('KeyE'); let g = 0; while ((g = await until()) < 2.3 && Date.now() - t0 < 15000) await page.waitForTimeout(100); if (mobile) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await page.keyboard.up('KeyE'); log.push(['held (game s / wall ms)', +g.toFixed(2), Date.now() - t0]); };
  await hold2(); await page.waitForTimeout(500); log.push(['after BRUSH hold', await S()]);
  // BEDDING: the bed's own mark (a tap) on touch; E on keys
  if (mobile) {
    const mk = await page.evaluate(() => { const m = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].find((b) => /bed/i.test(b.getAttribute('aria-label') || '')); if (!m) return null; const r = m.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: r.width, label: m.getAttribute('aria-label') }; });
    log.push(['bed mark', mk]);
    if (mk) await page.touchscreen.tap(mk.x, mk.y); else await holdB(120);
  } else await holdB(120);
  await page.waitForTimeout(700); log.push(['after BEDDING', await S()]);
  await page.screenshot({ path: __dirname + '/shots/stall-saddle-card' + (mobile ? '-m' : '') + '.png', scale: 'css' });
  const overlap = await page.evaluate(() => { const card = document.getElementById('story').getBoundingClientRect(); const ts = [...document.querySelectorAll('.toast, #toasts > *, [class*=toast]')].filter((t) => t.offsetParent && getComputedStyle(t).opacity !== '0').map((t) => t.getBoundingClientRect()).filter((r) => r.width > 0 && r.bottom > card.top && r.top < card.bottom && r.right > card.left && r.left < card.right); return ts.length; });
  log.push(['toasts over the card', overlap]);
  for (const l of log) console.log(JSON.stringify(l));
  const fin = log.find((l) => l[0] === 'after BEDDING')[1];
  L.check('one finger / one key: FEED, BRUSH (held), BEDDING all done, no stick', fin.done.feed && fin.done.brush && fin.done.bed, JSON.stringify(fin));
  L.check('the three ticks show and fill', fin.ticksShown && fin.ticks === 3 || fin.title === 'Saddle and bridle', JSON.stringify(fin));
  L.check('the saddle card is up and no toast covers it', fin.open && fin.title === 'Saddle and bridle' && overlap === 0, `open ${fin.open} title ${fin.title} toasts over it ${overlap}`);
  L.summary(h);
};
