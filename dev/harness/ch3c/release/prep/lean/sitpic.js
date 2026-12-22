const S = require('./studio.js');
module.exports = async (page, h) => { await S.open(page, h); const two = (c) => [{ ...c, mod: 'base' }, { ...c, mod: 'now' }];
 await S.shot(page, 'merged-sit', [1.5, 0.6, 2.6].flatMap((yaw) => ['jinx', 'barnaby'].flatMap((folk) => two({ folk, pose: 'sit', yaw }))), { cam: [0, 0.03, 20], cols: 4, dx: 1.55, dy: 2.1, at: [0, 0.75, 0], fov: 18 }, [1200, 1250]); };
