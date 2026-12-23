// fix1: stills of the Tidal Crown's night from the race camera (10 s and 25 s into the race), into fix1/shots/<TAG>-*.png.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const TAG = process.env.TAG || 'night';
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => window.__ch3.parts.derby.choose('crown'));
  await L.toLine(page, 1);
  await page.evaluate(() => window.__rb.start({ seed: 3, help: false, rings: 0.9, gallop: true }));
  await page.evaluate(() => window.__ch3.parts.derby.lineUp());
  let raceT = 0;
  for (const at of [10, 25]) {
    for (let n = 0; n < 200 && raceT < at; n++) raceT = await page.evaluate(() => { const rb = window.__rb, B = window.__b, st = window.__dive.input.state; for (let i = 0; i < 15; i++) { rb.drive(); B.tick(); st.a.pressed = st.a.down = false; } return window.__ch3.parts.derby.state().raceT || 0; });
    await page.waitForTimeout(200);
    await page.screenshot({ path: __dirname + `/shots/${TAG}-${at}s${process.argv.includes('--mobile') ? '-m' : ''}.png`, scale: 'css' });
  }
  const s = await page.evaluate(() => ({ night: window.__ch3.parts.derby.nightK, lant: window.__ch3.parts.derby.lanternCore.visible }));
  L.check('night race shot', s.night === 1 && s.lant, JSON.stringify(s));
  L.summary(h);
};
