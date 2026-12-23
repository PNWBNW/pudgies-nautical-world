// how far the rider sits from the saddle while riding: per frame, along the swim and up, at 30 and 60 fps; the player's own seat for comparison
const { L } = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 }); await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page, 'snorkel');
  for (const id of ['sunny', 'rosa', 'abe']) for (const fps of [30, 60]) console.log(id, fps, JSON.stringify(await page.evaluate(([id, fps]) => { const d = window.__dive, P = d.P, f = window.__ch3.parts.cowboys.folk[id], V = P.pos.constructor, s = new V(), g = new V(); let n = 0, along = 0, up = 0, mx = 0, v = 0, lag = 0, big = 0; d.G.paused = false; const real = window.requestAnimationFrame;
    for (let i = 0; i < fps * 12; i++) { const a = f.yaw + 1.3; P.pos.set(f.pos.x + Math.sin(a) * 9, -1.5, f.pos.z + Math.cos(a) * 9); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / fps); const r = f.rider.real; if (!r?.visible || i < 30) continue; r.group.updateMatrixWorld(true); r.s.seatAnchor.getWorldPosition(s); s.sub(f.mesh.position); n++; const al = s.x * Math.sin(f.yaw) + s.z * Math.cos(f.yaw); along += al; up += s.y; mx = Math.max(mx, s.length()); if (s.length() > 0.1) big++; v += f.rider.v; g.copy(r.group.position).sub(r.pos); lag = Math.max(lag, g.length()); }
    return { n, along: +(along / n).toFixed(3), up: +(up / n).toFixed(3), max: +mx.toFixed(3), over10cm: big, v: +(v / n).toFixed(2), groupVsPos: +lag.toFixed(3) }; }, [id, fps])));
};
