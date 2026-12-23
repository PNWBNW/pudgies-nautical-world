// verify2: the derby board's three picks must be readable: each tier's name (the <b>) against its button's colours
// (both ends of the gradient), WCAG contrast; 3:1 is the floor for large bold text. A shot of the card too.
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__b.tick(); window.__ch3.parts.derby.openBoard(); });
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
    const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
    return [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => {
      const name = b.querySelector('b'), small = b.querySelector('small');
      const bg = getComputedStyle(b).backgroundImage, stops = (bg.match(/rgb[a]?\([^)]+\)/g) || []).map(rgb);
      const fg = rgb(getComputedStyle(name).color), fs = rgb(getComputedStyle(small).color);
      return { tier: b.dataset.tier, name: name.textContent, color: getComputedStyle(name).color, size: getComputedStyle(name).fontSize, nameRatio: Math.min(...stops.map((s) => ratio(fg, s))).toFixed(2), smallRatio: Math.min(...stops.map((s) => ratio(fs, s))).toFixed(2) };
    });
  });
  console.log(JSON.stringify(r));
  await page.screenshot({ path: __dirname + '/shots/boardread' + (MOB ? '-m' : '') + '.png' });
  for (const b of r) check(`the board: "${b.name}" readable on its button (contrast >= 3)`, +b.nameRatio >= 3, `${b.color} at ${b.size}: ${b.nameRatio}:1 (the laps line ${b.smallRatio}:1)`);
  L.summary(h);
};
