// the journal small; the taming card (keys, then touch); chapter two's ending with its Main menu; the derby's panel upright
const { L, snap, TAG } = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'), M = mob ? '-touch' : '';
  if (!mob) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('catch')); await L.dive(page);
  if (!mob) { await page.setViewportSize({ width: 568, height: 320 }); await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(2500); await snap(page, 'journal-568x320'); await page.evaluate(() => document.querySelector('.jside .go').click()); }
  // on a wild one's back
  await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, w = p.stallion.wild[0], wd = c.C.L.weeds[1]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); w.vel?.set(0, 0, 0);
    for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - Math.sin(P.yaw) * 2.5, w.pos.y + 0.6, w.pos.z - Math.cos(P.yaw) * 2.5); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
    P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); });
  await page.waitForTimeout(900);
  for (const [w, hh] of (mob ? [[844, 390]] : [[844, 390], [390, 844], [568, 320]])) { if (!mob) await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(500); await snap(page, `tame-${w}x${hh}${M}`); }
  console.log(JSON.stringify(await page.evaluate(() => { const T = window.__ch3.parts.tame, s = window.__ch3.parts.story; return { state: T.state, reading: T.phaseT, kind: s.kind, open: s.open }; })));
  if (!mob) await page.setViewportSize({ width: 844, height: 390 });
  await page.keyboard.press('KeyE'); await page.waitForTimeout(1500); console.log(await page.evaluate(() => window.__ch3.parts.tame.state + ' ' + window.__ch3.parts.story.open)); await snap(page, 'tame-closed' + M);
  await page.evaluate(() => document.getElementById('quest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await page.waitForTimeout(500); await snap(page, 'tame-goal' + M);
};
