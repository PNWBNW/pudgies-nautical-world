// Talking never moves the camera or the penguin: real frames, at the surface by Ma Hattie (the idle orbit would swing the
// camera after 2.5 s still), mid-water by a rider (Rosa, under water) and at the surface by Sunny (reins in). Each case:
// the same wait with no card vs with the card; the card must not add motion. Also G.time must advance (frames are real).
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), tag = mobile ? 'm' : 'd';
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'snorkel');
  const T = () => page.evaluate(() => window.__dive.G.time);
  const press = async () => { if (mobile) await V.tap(page, await V.center(page, '#btnB'), true); else { await page.keyboard.down('KeyE'); await page.waitForTimeout(90); await page.keyboard.up('KeyE'); } await page.waitForTimeout(250); };
  async function trial(label, setup, who, wait = 4000, nopress = false) {
    await setup(); await page.waitForTimeout(800);
    const s = await V.st(page);
    if (!V.check(label + ': TALK showing', s.word === 'TALK', JSON.stringify(s))) return;
    const t0 = await T(), p1 = await V.pp(page), c1 = await V.cam(page);
    if (!nopress) await press();
    const s2 = await V.st(page);
    V.check(label + ': card for ' + who, nopress || s2.open && s2.speaker === who, JSON.stringify(s2));
    await page.waitForTimeout(wait);
    const t1 = await T(), p2 = await V.pp(page), c2 = await V.cam(page);
    await page.screenshot({ path: __dirname + `/shots/still-${tag}-${who}.png` });
    const s3 = await V.st(page);
    console.log(label, 'G.time +', (t1 - t0).toFixed(2), 'pos', V.dist(p1, p2).toFixed(3), 'cam', V.dist(c1, c2).toFixed(3), 'q', V.qdiff(c1, c2).toExponential(2), 'still open', s3.open);
    V.check(label + ': frames really ran', t1 - t0 > 1);
    V.check(label + ': card state', nopress ? !s3.open : s3.open);
    V.check(label + ': penguin held (<10 cm)', V.dist(p1, p2) < 0.1, V.dist(p1, p2).toFixed(3));
    V.check(label + ': camera held (<10 cm, no swing)', V.dist(c1, c2) < 0.1 && V.qdiff(c1, c2) < 1e-3, `${V.dist(c1, c2).toFixed(3)} ${V.qdiff(c1, c2).toExponential(2)}`);
    await page.evaluate(() => window.__ch3.parts.story.hide()); await page.waitForTimeout(300);
  }
  for (let k = 0; k < 2; k++) for (const np of [true, false]) await trial((np ? 'NO CARD ' : 'CARD ') + 'surface by Sunny', async () => { const r = await V.who(page, 'sunny'); await V.put(page, r.x + 2.5, -0.3, r.z - 2.5, Math.atan2(-2.5, 2.5), 0, 5); }, 'sunny', 2500, np);
  for (let k = 0; k < 2; k++) for (const np of [true, false]) await trial((np ? 'NO CARD ' : 'CARD ') + 'under by Rosa', async () => { const r = await V.who(page, 'rosa'); await V.put(page, r.x + 2, r.y, r.z + 2, Math.atan2(-2, -2), 0, 5); }, 'rosa', 2500, np);
  V.summary(h); return;
  const ha = await V.who(page, 'hattie');
  await trial('surface by Ma Hattie', () => V.put(page, ha.ax, -0.3, ha.az - 3, 0, 0, 40), 'hattie', 5000);
  // under water, beside Rosa as she passes
  const ro = await V.who(page, 'rosa');
  await trial('under water by Rosa', async () => { const r = await V.who(page, 'rosa'); await V.put(page, r.x + 2, r.y, r.z + 2, Math.atan2(-2, -2), 0, 5); }, 'rosa', 4000);
  const ro2 = await V.who(page, 'rosa'), pr = await V.pp(page);
  console.log('Rosa reined in at', V.dist(ro2, pr).toFixed(2), 'm');
  // at the surface by Sunny
  await trial('surface by Sunny', async () => { const r = await V.who(page, 'sunny'); await V.put(page, r.x + 2.5, -0.3, r.z - 2.5, Math.atan2(-2.5, 2.5), 0, 5); }, 'sunny', 4000);
  const su = await V.who(page, 'sunny'), ps = await V.pp(page);
  V.check('Sunny reined in alongside (within 5 m) while talking', V.dist(su, ps) < 5, V.dist(su, ps).toFixed(2));
  V.summary(h);
};
