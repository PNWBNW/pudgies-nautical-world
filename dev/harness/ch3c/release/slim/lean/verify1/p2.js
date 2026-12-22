const S = require('../studio.js'), path = require('path');
module.exports = async (page, h) => {
  await S.open(page, h);
  const shot = async (n, l, o, z = [1500, 900]) => { await page.setViewportSize({ width: z[0], height: z[1] }); await page.evaluate(([l, o]) => S.sheet(l, o), [l, o]); await page.screenshot({ path: path.join(__dirname, 'shots', n + '.png') }); };
  const two = (c) => [{ ...c, mod: 'base' }, { ...c, mod: 'now' }];
  // Jinx's heels, close, from behind and a little below, six moments: base above, new below
  const J = [0, 1.05, 2.1, 3.14, 4.2, 5.24], T = (pose) => [...J.map((ph) => ({ mod: 'base', folk: 'jinx', pose, ph })), ...J.map((ph) => ({ mod: 'now', folk: 'jinx', pose, ph }))];
  await shot('spurs-b', T('tread'), { cam: [2.6, -0.15, 20], cols: 6, dx: 1.35, dy: 2.3, at: [0, 0.75, 0] }, [1600, 1000]);
  await shot('spurs-u', T('tread'), { cam: [2.6, -0.7, 20], cols: 6, dx: 1.35, dy: 2.3, at: [0, 0.75, 0] }, [1600, 1000]);
  await shot('spurs-sw', T('swim'), { cam: [2.4, 0.15, 20], cols: 6, dx: 1.7, dy: 2.0, at: [0, 0.4, 0] }, [1800, 900]);
  // the bandana all round, at eight angles, treading, seated and swimming (Hollis, Rosa's cream one shows shading best)
  for (const [id, pose] of [['rosa', 'sit'], ['pip', 'swim'], ['pip', 'tread'], ['barnaby', 'swim']]) await shot('band-' + id + '-' + pose, ['base', 'now'].flatMap((mod) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ mod, folk: id, pose, yaw: i * Math.PI / 4, ph: 1 }))), { cam: [0, 0.18, id === 'pip' ? 11.5 : 19], cols: 8, dx: id === 'pip' ? 0.95 : 1.5, dy: id === 'pip' ? 1.15 : 2.0, at: [0, id === 'pip' ? 0.35 : 0.65, 0] }, [1900, 700]);
};
