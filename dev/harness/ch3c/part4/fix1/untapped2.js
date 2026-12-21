// fix1: verify1/untapped.js with the tour's 'board' spot left out before the hello (the water there is shallow: you are at the top, 8 m from Ma Hattie, in the open air, where the hello is due), and the barn's west side, the open surface under the pier's planks and 2.8 m under the pier's edge added.
// No card opens untapped except Ma Hattie's first hello (once, near the pier, at the surface). A MutationObserver logs
// every time #story is shown. Tour: barn, porch, riders, spawn, under the pier, then the pier top: the hello.
// Afterwards (and after a reload) a full tour must open nothing. Also: arrive -> grapes in the order Dusty, then hello.
const V = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const watch = () => page.evaluate(() => { window.__opens = []; const c = document.getElementById('story'); new MutationObserver(() => { const open = !c.classList.contains('hidden'); if (open !== window.__wasOpen) { window.__wasOpen = open; if (open) window.__opens.push({ t: window.__dive.G.time, title: document.getElementById('story-title').textContent, kind: window.__ch3.parts.story.kind }); } }).observe(c, { attributes: true, attributeFilter: ['class'] }); window.__wasOpen = !c.classList.contains('hidden'); });
  const opens = () => page.evaluate(() => window.__opens);
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  await watch();
  // '?' at arrive: Tom's line
  const q = await V.center(page, '#quest');
  V.check("'?' shows on Waterville", !!q, JSON.stringify(q));
  if (q) { await V.tap(page, q, mobile); await page.waitForTimeout(300); const c = await V.card(page); V.check("'?' card carries Tom's 'Tell 'em Tom sent you'", c && /Tom sent you/.test(c.text), JSON.stringify(c)); await page.evaluate(() => window.__ch3.parts.story.hide()); await page.evaluate(() => { window.__opens = []; }); }
  const tour = async (label) => {
    const W = (id) => V.who(page, id);
    const du = await W('dusty'), ho = await W('hollis'), ha = await W('hattie');
    const spots = [['barn pocket', -47, -2.6, -51.5], ['by Dusty', du.x - 1.5, du.y + 1, du.z], ['porch', ho.ax, -0.3, ho.az - 2], ['porch under', ho.ax, -2.5, ho.az - 3], ['spawn', -98, -0.6, -130], ['pier underneath deep', ha.ax, -4.5, ha.az - 2], ['under the pier planks at the surface', -40, -0.3, -50], ['barn pocket west', -50, -2.4, -50], ['under pier 2.8 m', ha.ax - 5, -2.8, ha.az - 6]];
    if (label !== 'before hello') spots.push(['board', -25, -0.3, -47.5]);   // (the water by the board is shallow, the floor lifts you to the top: in the open air 8 m from Ma Hattie the hello is due, so before it the board is left out)
    for (const [n, x, y, z] of spots) { await V.put(page, x, y, z, 0, 0, 90); }
    for (const id of ['sunny', 'rosa', 'abe']) { for (let k = 0; k < 4; k++) { const r = await W(id); await V.put(page, r.x + 1.5, Math.min(-0.3, r.y), r.z + 1.5, 0, 0, 30); } }
    // and a stretch of real frames sat on Sunny's loop
    const r = await W('sunny'); await V.put(page, r.x, -0.3, r.z, 0, 0, 2); await page.waitForTimeout(4000);
  };
  await tour('before hello');
  let o = await opens();
  V.check('before the hello: the tour (incl. under the pier at 4.5 m) opened no card', o.length === 0, JSON.stringify(o));
  // talk to Dusty first (tapped) -> still arrive
  await V.put(page, -47, -2.6, -51.5, Math.atan2(0.8, 2.6), 0, 30);
  await page.evaluate(() => window.__ch3.C.act.press(window.__dive.P));
  await page.evaluate(() => window.__ch3.parts.story.hide());
  let s = await V.st(page);
  V.check('Dusty before the hello: step stays arrive', s.step === 'arrive' && s.talked.includes('dusty'), JSON.stringify(s));
  await page.evaluate(() => { window.__opens = []; });
  // the pier top: the hello opens untapped
  const ha = await V.who(page, 'hattie');
  await V.put(page, ha.ax - 10, -0.3, ha.az - 6, 0, 0, 30);
  await page.waitForTimeout(500);
  o = await opens(); s = await V.st(page);
  V.check('near the pier at the surface: Ma Hattie\'s hello opened by itself', o.length === 1 && o[0].kind === 'hello' && /Hattie/.test(o[0].title), JSON.stringify(o));
  const c = await V.card(page);
  V.check('hello text is the doc\'s first line', c && /look what the tide dragged in/.test(c.text));
  V.check('hello + Dusty -> step grapes', s.step === 'grapes' && s.talked.includes('hello'), JSON.stringify(s));
  await page.screenshot({ path: __dirname + `/shots/untapped2-${mobile ? 'm' : 'd'}-hello.png` });
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await page.evaluate(() => { window.__opens = []; });
  await V.put(page, ha.ax - 8, -0.3, ha.az - 4, 0, 0, 90); await page.waitForTimeout(1500);
  await tour('after hello');
  await V.put(page, ha.ax - 3, -0.3, ha.az - 3, 0, 0, 60); await page.waitForTimeout(1500);
  o = await opens();
  V.check('after the hello: nothing opens untapped (incl. back at the pier)', o.length === 0, JSON.stringify(o));
  // reload: still nothing
  await page.reload(); await V.ready(page); await page.waitForTimeout(300);
  await V.dive(page, 'snorkel'); await watch();
  await tour('after reload'); await V.put(page, ha.ax - 3, -0.3, ha.az - 3, 0, 0, 60); await page.waitForTimeout(1500);
  o = await opens();
  V.check('after a reload: nothing opens untapped', o.length === 0, JSON.stringify(o));
  V.summary(h);
};
