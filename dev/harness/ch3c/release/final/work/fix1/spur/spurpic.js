// Jinx's spurs close, over the stroke: base above, now below, from behind, the side and below; and swimming
const S = require('./studio.js');
module.exports = async (page, h) => { await S.open(page, h);
  const ph = [0, 1.57, 3.14, 4.71, 5.5], L = (pose) => ['base', 'now'].flatMap((mod) => ph.map((p) => ({ mod, folk: 'jinx', pose, ph: p })));
  for (const [n, az, el] of [['b', 2.7, 0.1], ['s', 1.7, 0], ['u', 2.2, -0.5]]) await S.shot(page, 'spur-' + n, L('tread'), { cam: [az, el, 17], cols: 5, dx: 1.15, dy: 0.95, at: [0, -0.55, 0], fov: 6.4 }, [1750, 620]);
  await S.shot(page, 'spur-swim', L('swim'), { cam: [2.5, 0.1, 17], cols: 5, dx: 1.25, dy: 1.15, at: [0, 0, -0.5], fov: 7.6 }, [1750, 700]);
};
