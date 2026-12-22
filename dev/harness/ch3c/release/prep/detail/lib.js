// Helpers for the set dressing and small life of Waterville (js/wvlife.js), on top of the fish lane's (../fish/lib.js)
const F = require('../fish/lib.js');
const path = require('path');
const LIFE = !/\/(before|base)\/?$/.test(process.env.GAME_ROOT || '');
const TAG = LIFE ? 'after' : 'before';
// twelve story spots: name, then the pictures there: [x, y, z, look-at x, y, z]; y 0 = up at the surface
const SPOTS = [
  ['arrival', [-98, -1.6, -130, -84, -4, -112]],
  ['pier', [-30, 0, -57, -44, 1, -50]],
  ['under-pier', [-27, -1.7, -56.5, -36, -2.4, -50]],
  ['barn-door', [-63, -3.6, -50.5, -50, -4.4, -50]],
  ['barn-inside', [-51, -4.4, -48.5, -41, -4.8, -52]],
  ['corral1', [-40, -2.6, -80, -40, -4.8, -92]],
  ['corral3', [42, -2.6, -80, 42, -4.8, -92]],
  ['saddle-porch', [2, 0, 26, -1, 1, 38]],
  ['saddle-under', [6, -1.3, 27, -3, -2.6, 35]],
  ['weed-b', [-117, -2, -26, -128, -3.6, -31]],
  ['flat-a', [-84, -1.4, 104, -92, -3, 115]],
  ['pools', [-46, -1.2, -112, -52, -2, -124]],
];
// stand the diver at a picture's place, looking at its point (real steps, so the camera settles as in play)
const stand = (page, s, n = 70) => page.evaluate(([s, n]) => {
  const d = window.__dive, P = d.P, [x, y, z, tx, ty, tz] = s; d.input.state.enabled = false;
  const yaw = Math.atan2(tx - x, tz - z), pitch = y === 0 ? 0 : Math.atan2(ty - y, Math.hypot(tx - x, tz - z));
  for (let i = 0; i < n; i++) { P.pos.x = x; P.pos.z = z; if (y !== 0 || i < 2) P.pos.y = y === 0 ? -0.3 : y; if (y === 0) P.dived = true; P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); }
}, [s, n]);
module.exports = { ...F, LIFE, TAG, SPOTS, stand, SHOTS: path.join(__dirname, 'shots') };
