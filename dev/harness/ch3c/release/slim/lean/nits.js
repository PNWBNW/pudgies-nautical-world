// what round 1 changed, base above, now below: spurs on the paddling feet, the lamp under the brim, the wind-up, the bandana's corner
const S = require('./studio.js');
module.exports = async (page, h) => { await S.open(page, h); const both = (L) => ['base', 'now'].flatMap((mod) => L.map((c) => ({ mod, ...c })));
  const F = { outfit: 'scuba', hat: 1 };
  await S.shot(page, 'nit-lamp', both([{ ...F, args: { speed: 7 } }, { ...F, args: {} }, { ...F, stance: 'up', args: { tread: 1 } }, { ...F, hat: 0, args: { speed: 7 } }, { ...F, args: { charge: 1 } }]), { cam: [0.9, 0.1, 17], cols: 5, dx: 1.6, dy: 1.75, fov: 11 }, [1750, 780]);
  await S.shot(page, 'nit-charge', both([{ outfit: 'snorkel', args: { charge: 1 } }, { outfit: 'snorkel', args: { charge: 1 }, rx: 0.5 }, { outfit: 'scuba', args: { charge: 1 } }]), { cam: [-0.9, -0.3, 17], cols: 3, dx: 1.7, dy: 1.7, fov: 11 }, [1300, 900]);
  await S.shot(page, 'nit-corner', both([['hollis', 'tread'], ['rosa', 'sit'], ['dusty', 'tread'], ['jinx', 'tread'], ['abe', 'sit']].flatMap(([folk, pose]) => [-0.1, 0.8].map((yaw) => ({ folk, pose, yaw })))), { cam: [0, 0.1, 17], cols: 10, dx: 0.9, dy: 2.2, at: [0, 0.5, 0], fov: 14 }, [1900, 920]);
};
