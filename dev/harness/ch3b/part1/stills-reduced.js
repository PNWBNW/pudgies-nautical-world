// Part 1 exit: reduced motion gives fades. With prefers-reduced-motion: reduce, every animation the player runs (wipes,
// camera, parallax, idle motion, bubble pops, the note, each layer's action) animates opacity only, none repeats
// forever, and the camera stands still. A control run with motion on must show transforms (so the probe works).
const L = require('./lib.js');
const PROBE = () => {
  const anims = document.getAnimations().filter((a) => { const t = a.effect && a.effect.target; return t && t.closest && t.closest('#stills'); });
  const props = new Set(); let infinite = 0;
  for (const a of anims) {
    for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) props.add(p);
    if (a.effect.getTiming().iterations === Infinity) infinite++;
  }
  const cam = document.querySelector('#stills .st-panel:last-child .st-cam');
  return { n: anims.length, props: [...props], infinite, wipe: anims.some((a) => a.effect.target.classList.contains('st-in')) && !!document.querySelector('#stills .st-edge'), cam: cam ? getComputedStyle(cam).transform : '', index: window.__S.index };
};
module.exports = async (page, h) => {
  const { check } = L;
  await L.openTitle(page, h, { calm: true });
  check(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'the page prefers reduced motion');
  const before = await L.storage(page);
  await L.play(page, {});   // reducedMotion left to the player: it reads the media query
  await L.waitIndex(page, 0);
  const seen = new Set(); let bad = 0, total = 0, infinite = 0, camMoves = 0;
  for (let i = 0; i < 16; i++) {
    for (const wait of [30, 400, 1200]) {
      await page.waitForTimeout(wait === 30 ? 30 : wait - 30);
      const p = await page.evaluate(PROBE);
      total += p.n; p.props.forEach((x) => seen.add(x)); infinite += p.infinite;
      if (p.props.some((x) => x !== 'opacity')) { bad++; console.log('  non-fade at panel', i + 1, p.props); }
      if (wait === 400) { await page.waitForTimeout(700); const q = await page.evaluate(PROBE); if (q.cam !== p.cam) camMoves++; }
    }
    await page.evaluate(() => { window.__S.tap(); });
    await page.waitForTimeout(270);
    if (await page.evaluate(() => window.__S.index) === i && i < 15) { await page.evaluate(() => window.__S.tap()); await page.waitForTimeout(270); }
  }
  check(total > 10, 'reduced: animations ran', String(total));
  check(bad === 0 && [...seen].every((x) => x === 'opacity') && !(await page.evaluate(() => !!document.querySelector('#stills .st-edge, #stills .st-ring'))), 'reduced: only opacity animates (fades)', JSON.stringify([...seen]));
  check(infinite === 0, 'reduced: nothing loops (no idle sway, snow, glints, pulsing hint)', String(infinite));
  check(camMoves === 0, 'reduced: the camera stands still (no pan, no zoom)', String(camMoves));
  let st = await L.state(page);
  if (st.playing) { await page.evaluate(() => window.__S.tap()); await page.waitForTimeout(300); st = await L.state(page); }
  check(!st.playing && st.T.grants.length === 1 && st.T.grants[0].showing === 12 && st.T.done.length === 1, 'reduced: grant at 13 and the end, once each', JSON.stringify(st.T));
  // the reduced-motion pictures still show where each action ends up (the key turned, the note open, the trade together)
  // control: motion on (explicitly), the probe sees transforms and clip-paths
  await L.play(page, { reducedMotion: false }); await L.waitIndex(page, 0);
  await page.waitForTimeout(400);
  let c = await page.evaluate(PROBE);
  await page.evaluate(() => window.__S.tap()); await page.waitForTimeout(30);
  if (await page.evaluate(() => window.__S.index) === 0) { await page.waitForTimeout(240); await page.evaluate(() => window.__S.tap()); }
  await page.waitForTimeout(60);
  const c2 = await page.evaluate(PROBE);
  console.log('  control probes', JSON.stringify(c), JSON.stringify(c2));
  const props = new Set([...c.props, ...c2.props]);
  check(props.has('transform') && (c.infinite + c2.infinite) > 0, 'control (motion on): transforms and idle loops run', JSON.stringify([...props]));
  check(c2.wipe && !props.has('clipPath'), 'control (motion on): the brush wipe moves a window and its ink edge by transform (no clip-path)', JSON.stringify([...props]));
  await page.evaluate(() => window.__S.stop());
  check(before === await L.storage(page), 'storage byte-identical');
  const errs = L.errors(h); check(errs.length === 0, 'page errors: 0', errs.slice(0, 3).join(' | '));
  L.done('STILLS-REDUCED');
};
