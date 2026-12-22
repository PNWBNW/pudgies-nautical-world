const S = require('../studio.js'), path = require('path');
module.exports = async (page, h) => {
  await S.open(page, h);
  const shot = async (n, l, o, z = [1500, 800]) => { await page.setViewportSize({ width: z[0], height: z[1] }); await page.evaluate(([l, o]) => S.sheet(l, o), [l, o]); await page.screenshot({ path: path.join(__dirname, 'shots', n + '.png') }); };
  const two = (c) => [{ ...c, mod: 'base' }, { ...c, mod: 'now' }];
  const F = { outfit: 'scuba', hat: 1 };
  // lamp under the brim: swimming, from the front/above/below
  await shot('lamp', [...two({ ...F, args: { speed: 7 } }), ...two({ ...F, args: { speed: 0 } }), ...two({ ...F, stance: 'up', args: { tread: 1 } }), ...two({ ...F, stance: 'up', args: { tread: 0.4 }, rx: 0 })], { cam: [0.35, 0.12, 12], cols: 4, dx: 1.35, dy: 1.5, at: [0, 0.1, 0] });
  await shot('lamp2', [...two({ ...F, args: { speed: 7 } }), ...two({ ...F, args: { speed: 0 } }), ...two({ ...F, hat: 0, args: { speed: 7 } }), ...two({ ...F, args: { charge: 1 } })], { cam: [1.1, 0.1, 12], cols: 4, dx: 1.75, dy: 1.5 });
  // satchel bag against the flipper, wound up
  await shot('charge', [...two({ outfit: 'snorkel', args: { charge: 1 } }), ...two({ outfit: 'snorkel', hat: 1, args: { charge: 1 } })], { cam: [-0.9, 0.3, 10], cols: 2, dx: 1.6, dy: 1.4 }, [1000, 900]);
  await shot('charge2', [...two({ outfit: 'snorkel', args: { charge: 1 } }), ...two({ outfit: 'snorkel', args: { charge: 1 } })], { cam: [0.9, -0.3, 10], cols: 2, dx: 1.6, dy: 1.4 }, [1000, 900]);
  // Jinx's spurs through the paddle
  const J = [0, 1.05, 2.1, 3.14, 4.2, 5.24];
  for (const [n, az, el] of [['b', 2.7, 0.1], ['s', 1.5, -0.1]]) await shot('spurs-' + n, [...J.map((ph) => ({ mod: 'base', folk: 'jinx', pose: 'tread', ph })), ...J.map((ph) => ({ mod: 'now', folk: 'jinx', pose: 'tread', ph }))], { cam: [az, el, 11], cols: 6, dx: 1.3, dy: 1.45, at: [0, -0.05, 0] }, [1600, 760]);
};
