const S = require('../studio.js'), path = require('path');
module.exports = async (page, h) => {
  await S.open(page, h); const only = process.env.ONLY && new RegExp(process.env.ONLY);
  const shot = async (n, l, o, z = [1500, 800]) => { if (only && !only.test(n)) return; await page.setViewportSize({ width: z[0], height: z[1] }); await page.evaluate(([l, o]) => S.sheet(l, o), [l, o]); await page.screenshot({ path: path.join(__dirname, 'shots', n + '.png') }); };
  const two = (c) => [{ ...c, mod: 'base' }, { ...c, mod: 'now' }], up = { stance: 'up', args: { tread: 1 } }, PI = Math.PI;
  const V = { f: [0, 0.05], tq: [0.7, 0.12], s: [PI / 2, 0.02], b: [PI, 0.2] };
  for (const v in V) await shot('up-' + v, [['snorkel', 0], ['snorkel', 1], ['scuba', 0], ['scuba', 1]].flatMap(([outfit, hat]) => two({ outfit, hat, ...up })), { cam: [...V[v], 22], cols: 4, dx: 1.5, dy: 2.45 }, [1300, 1000]);
  const M = [{ args: { speed: 6 } }, { args: { speed: 14, dashing: true } }, { args: { speed: 5, turn: 2 } }, { args: { charge: 1 } }];
  for (const v in V) { await shot('move-' + v, M.flatMap((m, i) => two({ outfit: i % 2 ? 'scuba' : 'snorkel', hat: i > 1, ...m })), { cam: [...V[v], 22], cols: 4, dx: 2.1, dy: 2.2 }, [1500, 800]); }
  for (const [n, a] of [['f', [0.35, 0.1]], ['s', [PI / 2, 0.02]], ['b', [2.6, 0.2]]]) await shot('ride-' + n, [...two({ outfit: 'snorkel', hat: 1, on: 'pearl', args: { ride: 1, speed: 3 } }), ...two({ outfit: 'scuba', hat: 0, on: 'coral', args: { ride: 1, speed: 8, lean: 0.5 }, st: { speed: 1, turn: -1 } })], { cam: [...a, 22], cols: 4, dx: 2.5, at: [0, 1.0, 0] }, [1700, 700]);
  await shot('ride-close', two({ outfit: 'snorkel', hat: 1, on: 'coral', args: { ride: 1, speed: 8, lean: 0.5 }, st: { speed: 1, turn: -1 } }), { cam: [0.9, 0.5, 10], cols: 2, dx: 1.9, at: [0, 1.6, 0] }, [1300, 800]);
  const ids = ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe', 'barnaby', 'jinx'], pose = (id) => (id === 'hattie' ? 'twave' : ['sunny', 'rosa', 'abe'].includes(id) ? 'sit' : 'tread');
  for (const v in V) await shot('folk-' + v, ids.flatMap((id) => two({ folk: id, pose: pose(id) })), { cam: [...V[v], 30], cols: 10, dx: 1.4, dy: 2.2 }, [2000, 620]);
  for (const v of ['tq', 's', 'b']) await shot('folkswim-' + v, ['dusty', 'pip', 'tumble', 'barnaby', 'jinx'].flatMap((id) => two({ folk: id, pose: 'swim', ph: 1 })), { cam: [...V[v], 26], cols: 4, dx: 2.0, dy: 1.7 }, [1500, 950]);
  await shot('face', [...two({ outfit: 'none', ...up }), ...two({ outfit: 'snorkel', ...up }), ...two({ outfit: 'scuba', ...up })], { cam: [0.3, 0.05, 15], cols: 2, dx: 1.2, dy: 1.15, at: [0, 0.35, 0] }, [900, 1300]);
  // the bandana close: treading, seated, swimming
  await shot('band', [...two({ folk: 'rosa', pose: 'sit' }), ...two({ folk: 'hollis', pose: 'tread' }), ...two({ folk: 'barnaby', pose: 'swim' }), ...two({ folk: 'pip', pose: 'tread' })], { cam: [0.5, 0.05, 12], cols: 4, dx: 1.25, dy: 1.35, at: [0, 0.15, 0] }, [1600, 850]);
  await shot('band-back', [...two({ folk: 'rosa', pose: 'sit' }), ...two({ folk: 'hollis', pose: 'tread' }), ...two({ folk: 'barnaby', pose: 'swim' }), ...two({ folk: 'dusty', pose: 'swim' })], { cam: [2.4, 0.3, 12], cols: 4, dx: 1.25, dy: 1.35, at: [0, 0.15, 0] }, [1600, 850]);
  // the family: you with all ten, now only
  await shot('family', [{ mod: 'now', outfit: 'snorkel', hat: 1, ...up }, ...ids.map((id) => ({ mod: 'now', folk: id, pose: pose(id) }))], { cam: [0.35, 0.08, 26], cols: 6, dx: 1.3, dy: 2.1 }, [1500, 900]);
  await shot('family-swim', [{ mod: 'now', outfit: 'snorkel', args: { speed: 5 } }, ...['dusty', 'pip', 'tumble', 'barnaby', 'jinx'].map((id) => ({ mod: 'now', folk: id, pose: 'swim' }))], { cam: [0.9, 0.2, 20], cols: 3, dx: 2, dy: 1.6 }, [1300, 800]);
  for (const [i, ph] of [[0, 0.8], [1, 3.9]]) await shot('spurs' + i, [...two({ folk: 'jinx', pose: 'tread', ph }), ...two({ folk: 'jinx', pose: 'tread', ph }).map((c) => ({ ...c, yaw: 1.2 }))], { cam: [2.6, 0, 11], cols: 4, dx: 1.4, at: [0, -0.1, 0] }, [1500, 600]);
};
