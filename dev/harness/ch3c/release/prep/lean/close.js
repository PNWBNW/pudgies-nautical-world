// before (left) and after (right), close: faces, bandanas, cords, the swimmers' neck, the riders' flippers. ONLY=name
const S = require('./studio.js'), path = require('path');
module.exports = async (page, h) => { await S.open(page, h);
  const two = (c) => [{ ...c, mod: 'base' }, { ...c, mod: 'now' }], up = { stance: 'up', args: { tread: 1 } };
  const go = (n, l, o, z) => (process.env.ONLY && !new RegExp(process.env.ONLY).test(n) ? null : S.shot(page, n, l, o, z));
  const tq = [0.75, 0.05, 11];
  await go('close-bare', [...two({ outfit: 'none', ...up }), ...two({ outfit: 'none', args: { speed: 6 } })], { cam: tq, cols: 4, dx: 1.35, at: [0, 0.1, 0], fov: 12 }, [1500, 640]);
  await go('close-hattie', [...two({ folk: 'hattie', pose: 'twave' }), ...two({ folk: 'hollis', pose: 'tread' })], { cam: tq, cols: 4, dx: 1.25, at: [0.1, 0.25, 0], fov: 9 }, [1500, 700]);
  await go('close-hattie-side', [...two({ folk: 'hattie', pose: 'tread' }), ...two({ folk: 'rosa', pose: 'sit' })], { cam: [1.3, 0.1, 11], cols: 4, dx: 1.25, at: [0.1, 0.3, 0], fov: 11 }, [1500, 800]);
  await go('close-swim', [...two({ folk: 'dusty', pose: 'swim' }), ...two({ folk: 'jinx', pose: 'swim' })], { cam: [1.4, 0.1, 11], cols: 4, dx: 1.7, fov: 11 }, [1600, 500]);
  await go('close-swim-top', [...two({ folk: 'dusty', pose: 'swim' }), ...two({ folk: 'barnaby', pose: 'swim' })], { cam: [2.6, 0.7, 11], cols: 4, dx: 1.7, fov: 11 }, [1600, 500]);
  await go('close-swim-front', [...two({ folk: 'dusty', pose: 'swim' }), ...two({ folk: 'barnaby', pose: 'swim' })], { cam: [0.2, -0.1, 11], cols: 4, dx: 1.5, fov: 9 }, [1600, 500]);
  await go('close-jinx', [...two({ folk: 'jinx', pose: 'tread' }), ...two({ folk: 'barnaby', pose: 'tread' }), ...two({ folk: 'jinx', pose: 'tread' }).map((c) => ({ ...c, yaw: 1.3 })), ...two({ folk: 'barnaby', pose: 'tread' }).map((c) => ({ ...c, yaw: 2.6 }))], { cam: [0, 0.05, 20], cols: 4, dx: 1.6, dy: 2.35, fov: 14, at: [0, 0.1, 0] }, [1300, 950]);
  await go('close-spurs', [0, 1.57, 3.14, 4.71].flatMap((ph) => two({ folk: 'jinx', pose: 'tread', ph })), { cam: [2.5, 0.0, 11], cols: 4, dx: 0.95, dy: 0.7, at: [0, -0.6, 0], fov: 8 }, [1400, 560]);
  await go('close-spurs-swim', [0, 1.57, 3.14, 4.71].flatMap((ph) => two({ folk: 'jinx', pose: 'swim', ph })), { cam: [2.3, 0.1, 11], cols: 4, dx: 1.2, dy: 1.0, at: [0, 0, -0.5], fov: 11 }, [1400, 700]);
  await go('close-sit', [...two({ folk: 'abe', pose: 'sit' }), ...two({ folk: 'sunny', pose: 'sit' })], { cam: [0.6, 0.0, 11], cols: 4, dx: 1.35, at: [0, 0.72, 0], fov: 11 }, [1500, 640]);
};
