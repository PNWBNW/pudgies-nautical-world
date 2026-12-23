// prefers-reduced-motion: only opacity animates (cross-fades), nothing loops, no camera/parallax/bounce/ink edges/iris ring.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { ok } = V;
  await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await V.seed(page, V.ch2DoneSave(), 'rime');
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  // sample every animation in the overlay many times through the play
  await page.evaluate(() => {
    const bad = window.__bad = [], seen = window.__seenA = new Set();
    const box = [...document.querySelectorAll('#stills')].pop();
    const look = () => {
      for (const a of box.getAnimations({ subtree: true })) {
        const kf = a.effect.getKeyframes(), t = a.effect.getTiming();
        const props = [...new Set(kf.flatMap((k) => Object.keys(k).filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p))))];
        seen.add(props.join(','));
        if (props.some((p) => p !== 'opacity') || t.iterations === Infinity) bad.push({ panel: window.__stillsPlayer.index, props, it: t.iterations, cls: a.effect.target.className });
      }
      const extra = box.querySelectorAll('.st-edge, .st-ring').length; if (extra) bad.push({ panel: window.__stillsPlayer.index, edges: extra });
      if (window.__stills.playing) setTimeout(look, 50);
    };
    look();
  });
  const shotAt = { 3: 'p04', 6: 'p07', 7: 'p08', 12: 'p13', 14: 'p15' };
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 8000 });
    await page.waitForTimeout(i === 7 ? 2000 : 1300);
    if (shotAt[i]) await page.screenshot({ path: V.SHOTS + 'calm-' + shotAt[i] + '.png' });
    if (i === 7) { const n = await page.evaluate(() => { const b = [...document.querySelectorAll('#stills')].pop(); const n = b.querySelector('.st-panel:last-child .st-note'); return { op: getComputedStyle(n).opacity, cv: [...n.querySelectorAll('.cv')].map((c) => getComputedStyle(c).display) }; }); ok(n.op === '1' && n.cv.every((d) => d === 'none'), 'calm: the note is shown whole', JSON.stringify(n)); }
    await page.keyboard.press('Enter'); await page.waitForTimeout(280);
    if ((await V.st(page)).index === i) { await page.keyboard.press('Enter'); await page.waitForTimeout(280); }
  }
  await page.waitForFunction(() => !window.__stills.playing, null, { timeout: 8000 });
  const r = await page.evaluate(() => ({ bad: window.__bad.slice(0, 10), nbad: window.__bad.length, seen: [...window.__seenA], log: window.__stills }));
  console.log(JSON.stringify(r));
  ok(r.nbad === 0, 'calm: only opacity animations, nothing infinite, no edges/rings');
  ok(r.log.done === 1 && JSON.stringify(r.log.grants) === '[12]', 'calm: grant at 13 once, done once');
  const e = V.errs(h); ok(e.length === 0, 'no page/console errors', JSON.stringify(e));
  V.finish('REDUCED');
};
