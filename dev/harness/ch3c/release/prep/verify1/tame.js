// the first ride: how to lean is on a card, the bucks wait for it, it can be shut by thumb, x or key; '?' says it again. Then a slide-off, and the second try has no card.
const { L, snap } = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'); await page.setViewportSize({ width: 844, height: 390 });
  const onto = () => page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, w = p.stallion.wild[0], wd = c.C.L.weeds[1]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); w.vel?.set(0, 0, 0);
    for (let i = 0; i < 20; i++) { P.pos.set(w.pos.x - Math.sin(P.yaw) * 2.5, w.pos.y + 0.6, w.pos.z - Math.cos(P.yaw) * 2.5); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
    P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); });
  const st = () => page.evaluate(() => { const T = window.__ch3.parts.tame, s = window.__ch3.parts.story; return { state: T.state, kind: s.kind, open: s.open, text: document.getElementById('story-text').textContent, air: +window.__dive.P.air.toFixed(1) }; });
  const step = (sec) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__dive.step(1 / 30); }, Math.round(sec * 30));
  await L.gotoWV(page, h, L.seedStep('catch', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page, 'snorkel');
  await onto(); await step(8); let s = await st();
  L.check('a card says which control leans', s.open && (mob ? /right thumb/i : /A, D, W and S/).test(s.text) && !(mob ? /arrow keys/ : /thumb/i).test(s.text), s.text);
  L.check('8 s later no buck yet, card up', s.state === 'rise' && s.kind === 'tame', JSON.stringify(s)); await snap(page, 'tame-card' + (mob ? '-m' : ''));
  if (mob) await page.tap('#ch3-nav [data-go="1"]'); else await page.keyboard.press('KeyE');
  await page.waitForTimeout(600); await step(1.2); s = await st(); L.check('shut, then the bucks begin', !s.open && ['tell', 'strike', 'gap'].includes(s.state), JSON.stringify(s));
  if (mob) await page.tap('#quest'); else await page.click('#quest'); await page.waitForTimeout(300); s = await st(); L.check("'?' says how to lean", (mob ? /right thumb/i : /A, D, W/).test(s.text) && s.open, s.text); await snap(page, 'tame-goal' + (mob ? '-m' : ''));
  if (mob) await page.tap('#story-x'); else await page.click('#story-x');
  // do nothing: slide off
  for (let i = 0; i < 40 && (await st()).state; i++) await step(1); s = await st(); L.check('doing nothing: off, kindly', !s.state, JSON.stringify(s));
  await onto(); await step(2.2); s = await st(); L.check('second try: no card, bucks at once', !s.open && s.state !== 'rise', JSON.stringify(s));
  // a card nobody shuts
  await L.gotoWV(page, h, L.seedStep('catch', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page, 'snorkel'); await onto(); await step(27); s = await st(); L.check('left alone 27 s: the card shuts by itself, bucks begin', !s.open && s.state !== 'rise', JSON.stringify(s));
  L.summary(h);
};
