// Helpers for the new Waterville fish (on top of part 7's: seed, gotoWV, dive, setup, check, summary ...)
const L = require('../../../part7/lib.js');
const path = require('path');
const SHOTS = path.join(__dirname, 'shots');
const SEA = !!(process.env.GAME_ROOT || '').includes('/sea/');
// the story spots a snorkeller stops at: where, and which way they swam in from
const SPOTS = [
  ['arrival reef', -98, -1.6, -130, -70, -100], ['pier (Ma Hattie)', -33, -1.2, -59, -70, -75], ['Wet Barn door', -60, -3, -50, -92, -40],
  ['corral 1', -40, -2.6, -80, -75, -100], ['corral 3', 42, -2.6, -81, 85, -70], ['Saddle Key porch', 0, -1.2, 24, -35, 8],
  ['weed A', -106, -2, 88, -75, 65], ['weed B', -118, -2, -30, -85, -15], ['weed C', 110, -2, 64, 80, 40],
  ['grape flat A', -84, -1.6, 104, -60, 75], ['grape flat B', -112, -1.6, 14, -80, 25], ['derby lagoon', 55, -1.6, 70, 25, 95],
];
// counters on the page's WebGL: triangles and draw calls
const count = (page) => page.addInitScript(() => {
  window.__tri = 0; window.__calls = 0;
  const P = WebGL2RenderingContext.prototype;
  const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
  const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
  const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
  const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
  const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
});
const perFrame = (page) => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
// in the page: which fish can be seen just now (in the camera's view, near enough to be more than a speck, nothing solid between)
const eyes = (page) => page.evaluate(() => {
  const d = window.__dive, S = d.world.solids.withRocks || d.world.solids, V = d.P.pos.constructor, a = new V(), b = new V();
  const sees = (x, y, z, size) => {
    const cam = d.camera; b.set(x, y, z); const dist = b.distanceTo(cam.position); if (dist > 34) return false;
    a.copy(b).project(cam); if (Math.abs(a.x) > 0.97 || Math.abs(a.y) > 0.97 || a.z > 1) return false;
    if (size / dist * (innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360))) < 4) return false;   // (4 CSS px long at least)
    return S.clearTo(cam.position, b, 0.05) >= 1;
  };
  window.__seen = () => {
    const out = [];
    for (const f of d.fish.fish) if (!f.dead && f.grow > 0.5 && !(f.camo > 0.5) && f.sp.quirk !== 'bury' && sees(f.pos.x, f.pos.y, f.pos.z, f.sp.size)) out.push(f);
    let amb = 0; d.fish.shoals?.each?.((x, y, z, s, seen) => { if (seen && sees(x, y, z, s)) amb++; });
    return { fish: out, amb };
  };
});
module.exports = { ...L, SHOTS, SEA, SPOTS, count, perFrame, eyes };
