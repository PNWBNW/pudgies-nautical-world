const S = require('../studio.js'), path = require('path');
module.exports = async (page, h) => {
  await S.open(page, h);
  const shot = async (name, list, opt, size = [1300, 900]) => { await page.setViewportSize({ width: size[0], height: size[1] }); await page.evaluate(([l, o]) => S.sheet(l, o), [list, opt]); await page.screenshot({ path: path.join(__dirname, 'shots', name + '.png') }); };
  const two = (c) => [{ ...c, mod: 'base' }, { ...c, mod: 'now' }];
  const up = { stance: 'up', args: { tread: 1 } };
  const V = { f: [0, 0.05], tq: [0.7, 0.12], s: [Math.PI / 2, 0.02], tb: [2.5, 0.35] };
  // outfits x hat, each view: 4 pairs (one row of 8)
  const O = [['snorkel', 0], ['snorkel', 1], ['scuba', 0], ['scuba', 1]].flatMap(([outfit, hat]) => two({ outfit, hat, ...up }));
  for (const v of ['f', 'tq', 's', 'tb']) await shot('up-' + v, O, { cam: [...V[v], 22], cols: 4, dx: 1.6, dy: 2.45 }, [1300, 1000]);
  const M = [{ args: { speed: 6 } }, { args: { speed: 14, dashing: true } }, { args: { speed: 5, turn: 2 } }, { rx: -1.2, args: { speed: 4 } }];
  for (const v of ['f', 'tq', 's', 'tb']) await shot('move-' + v, M.flatMap((m) => two({ outfit: 'scuba', hat: 1, ...m })), { cam: [...V[v], 22], cols: 4, dx: 2.3, dy: 2.3 }, [1500, 800]);
  for (const v of ['tq', 'tb', 's']) await shot('ride-' + v, [...two({ outfit: 'snorkel', hat: 1, on: 'pearl', args: { ride: 1, speed: 3 } })], { cam: [...V[v], 22], cols: 2, dx: 3, at: [0, 1.3, 0] }, [1300, 800]);
  await shot('ride-scuba', two({ outfit: 'scuba', hat: 0, on: 'pearl', args: { ride: 1, speed: 3 } }), { cam: [2.3, 0.1, 22], cols: 2, dx: 3, at: [0, 1.3, 0] }, [1300, 800]);
  await shot('ride-under', two({ outfit: 'snorkel', hat: 1, on: 'pearl', args: { ride: 1, speed: 3 } }), { cam: [0.9, -0.25, 12], cols: 2, dx: 1.7, at: [0, 1.7, 0] }, [1300, 800]);
  const ids = ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe', 'barnaby', 'jinx'];
  const pose = (id) => (id === 'hattie' ? 'twave' : ['sunny', 'rosa', 'abe'].includes(id) ? 'sit' : 'tread');
  for (const [nm, set] of [['a', ids.slice(0, 5)], ['b', ids.slice(5)]]) for (const v of ['f', 'tq', 's', 'tb']) await shot(`folk-${nm}-${v}`, set.flatMap((id) => two({ folk: id, pose: pose(id) })), { cam: [...V[v], 22], cols: 4, dx: 1.75, dy: 2.0 }, [1250, 1050]);
  for (const v of ['tq', 's', 'tb']) await shot('folkswim-' + v, ['dusty', 'pip', 'tumble', 'barnaby', 'jinx'].flatMap((id) => two({ folk: id, pose: 'swim', ph: 1 })), { cam: [...V[v], 22], cols: 4, dx: 2.0, dy: 1.8 }, [1400, 950]);
  await shot('face', [...two({ outfit: 'none', ...up }), ...two({ outfit: 'snorkel', ...up }), ...two({ outfit: 'scuba', ...up })], { cam: [0.25, 0.05, 15], cols: 2, dx: 1.3, dy: 1.1, at: [0, 0.35, 0] }, [900, 1300]);
};
