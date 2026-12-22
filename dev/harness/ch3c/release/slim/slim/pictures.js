// Before (left) and after (right) pictures: every view, pose, outfit and person. Tiled by tile.py into sheets.
// bash slim/run.sh ch3c/release/slim/slim/pictures.js ; python3 -I tile.py
const S = require('./studio.js'), PI = Math.PI;
const VIEWS = { front: 0.0, tq: 0.75, side: -PI / 2, back: PI };
module.exports = async (page, h) => {
  await S.open(page, h); require('fs').mkdirSync(S.OUT + '/raw', { recursive: true });
  const pair = (c) => [{ ...c, mod: 'base' }, { ...c, mod: 'now' }];
  const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
  const go = (n, list, o, size) => (only && !only.test(n) ? null : S.shot(page, 'raw/' + n, list, o, size));
  const up = { stance: 'up', args: { tread: 1 }, t: 1.5 };
  for (const [v, az] of Object.entries(VIEWS)) {
    for (const o of ['none', 'snorkel', 'scuba']) for (const hat of [0, 1]) await go(`stand-${o}${hat ? '-hat' : ''}-${v}`, pair({ ...up, outfit: o, hat }), { cam: [az, 0.08, 11], dx: 2.0, at: [0, 0.12, 0] }, [560, 330]);
    for (const [pn, pc] of Object.entries({ swim: { args: { speed: 5 }, t: 2 }, dash: { args: { speed: 14, dashing: true }, t: 0.8 } })) for (const o of ['snorkel', 'scuba']) await go(`${pn}-${o}-${v}`, pair({ ...pc, outfit: o, hat: v === 'back' || v === 'tq' ? 1 : 0 }), { cam: [az, v === 'back' ? 0.3 : 0.12, 11], dx: 2.3, at: [0, 0.05, 0] }, [560, 330]);
    for (const o of ['snorkel', 'scuba']) await go(`ride-${o}-${v}`, pair({ outfit: o, hat: 1, on: 'mint', args: { ride: 1, speed: 3 }, t: 2 }), { cam: [az, 0.12, 14], dx: 3.6, at: [0, 0.75, 0], fov: 18 }, [700, 420]);
  }
  for (const id of ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe', 'barnaby', 'jinx']) for (const [v, az] of Object.entries(VIEWS)) {
    const kid = id === 'pip' || id === 'tumble', pose = ['sunny', 'rosa', 'abe'].includes(id) ? 'sit' : id === 'hattie' ? 'twave' : 'tread', at = pose === 'sit' ? [0, 0.75, 0] : [0, 0.12, 0];
    await go(`folk-${id}-${v}`, pair({ folk: id, pose, ph: 0.6 }), { cam: [az, 0.08, kid ? 7 : 11], dx: kid ? 1.25 : 2.0, at }, [560, 330]);
    if (['dusty', 'barnaby', 'jinx'].includes(id)) await go(`folkswim-${id}-${v}`, pair({ folk: id, pose: 'swim', ph: 0.6 }), { cam: [az, 0.15, 11], dx: 2.0 }, [560, 330]);
  }
  for (const o of ['snorkel', 'scuba', 'none']) await go(`face-${o}`, pair({ ...up, outfit: o }), { cam: [0.3, 0.1, 7], dx: 1.25, at: [0, 0.45, 0] }, [760, 420]);
  await go('hat-top', pair({ outfit: 'scuba', hat: 1, args: { speed: 5 }, t: 2 }), { cam: [PI, 1.2, 9], dx: 1.6 }, [760, 420]);
};
