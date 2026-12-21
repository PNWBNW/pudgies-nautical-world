const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed6('catch'));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(async () => {
    const m = await import('./js/world.js'); const rows = [];
    for (let z = -36; z >= -72; z -= 3) { let s = (z + '').padStart(4) + ' '; for (let x = -90; x <= -40; x += 2.5) { const f = m.floorY(x, z); s += f + 1.15 > -1.43 ? '#' : f > -4 ? '+' : '.'; } rows.push(s); }
    return rows.join('\n');
  });
  console.log('x from -90 to -40 by 2.5 (# too shallow to ride, + under 4 m, . deeper)\n' + r);
};
