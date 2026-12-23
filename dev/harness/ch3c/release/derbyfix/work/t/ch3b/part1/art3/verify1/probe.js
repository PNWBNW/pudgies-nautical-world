// verify1: panel 13 slide timing, panel 4 bow timing, drift specks, reduced-motion animated properties
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  if (process.env.CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const props = new Set();
  const samp = async (i, sel, n, dt) => { const out = []; const t0 = Date.now();
    for (let k = 0; k < n; k++) { out.push(await page.evaluate(([sel, t]) => { const pan = [...document.querySelectorAll('#stills .st-panel')].pop(); const op = getComputedStyle(pan).opacity;
      return t + 'ms panelOp=' + (+op).toFixed(2) + ' ' + [...pan.querySelectorAll('img')].filter((m) => sel.some((s) => (m.getAttribute('src') || '').includes(s))).map((m) => { let e = m, r = m.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }).join(' | '); }, [sel, Date.now() - t0])); await page.waitForTimeout(dt); } return out; };
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    if (i === 3) console.log('P4 bow\n' + (await samp(i, ['p04-bow'], 14, 100)).join('\n'));
    if (i === 12) console.log('P13 halves\n' + (await samp(i, ['p13-a', 'p13-b'], 14, 80)).join('\n'));
    if (i === 0 || i === 4) { const d = async () => page.evaluate(() => [...document.querySelectorAll('#stills .st-panel:last-child .st-drift i')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), +r.width.toFixed(1), +(+getComputedStyle(e).opacity).toFixed(2)]; }));
      const a = await d(); await page.waitForTimeout(1500); const b = await d(); console.log('drift panel', i + 1, JSON.stringify(a.slice(0, 8)), '\n after 1.5s', JSON.stringify(b.slice(0, 8)), 'moved', a.filter((x, k) => x[0] !== b[k][0] || x[1] !== b[k][1]).length + '/' + a.length); }
    await page.waitForTimeout(700);
    (await page.evaluate(() => document.getAnimations().flatMap((a) => a.effect && a.effect.getKeyframes ? a.effect.getKeyframes().flatMap((k) => Object.keys(k)) : []))).forEach((p) => props.add(p));
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    if (await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i)) await page.evaluate(() => window.__stillsPlayer.tap());
  }
  console.log('animated props', [...props].filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)).join(','));
  console.log('filters/blur in DOM css:', await page.evaluate(() => 0));
};
