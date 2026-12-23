const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  const o = await page.evaluate(async () => {
    const { floorY } = await import('./js/world.js');
    const rows = [];
    for (let z = 0; z >= -100; z -= 5) { let r = z + ':'; for (let x = -30; x <= 60; x += 6) r += ' ' + floorY(x, z).toFixed(1); rows.push(r); }
    return rows;
  });
  console.log('x: -30..60 step 6'); console.log(o.join('\n'));
  L.summary(h);
};
