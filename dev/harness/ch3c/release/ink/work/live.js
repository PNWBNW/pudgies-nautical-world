// the game running by itself (no hand-stepping): dive in, get inked, let it clear, then open and close the journal while inked
module.exports = async (page, h) => { await require('./lib.js').seed(page, h, 'waterville'); await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => { __dive.startDive(); }); await page.waitForTimeout(2500);
  await page.evaluate(() => { const d = __dive; d.P.pos.set(-160, -10, 0); d.fx.ink(d.P.pos.clone(), d.P.fwd, 2.2, 0); d.fish.onEvent('ink', { pos: d.P.pos.clone(), sp: d.ALL_SPECIES[0] }); });
  await page.waitForTimeout(500); console.log('inked', await page.evaluate(() => [__dive.P.inkT, document.getElementById('inkblind').style.display].join()));
  await page.keyboard.down('KeyW'); await page.waitForFunction(() => __dive.P.inkT === 0 && document.getElementById('inkblind').style.display === 'none', null, { timeout: 90000 }); await page.keyboard.up('KeyW'); console.log('cleared');
  const bad = h.log.filter((l) => /^\[(error|pageerror)/.test(l)); console.log('errors', bad.length, bad.join('\n')); };
