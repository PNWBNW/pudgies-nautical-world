const L = require('../lib.js');
module.exports = async (page, h) => {
  const s = L.seedDone({ talked: [...L.TALKED10] }); s.outfit = 'snorkel';
  await L.gotoWV(page, h, s); await L.dive(page, 'snorkel'); await L.setup(page);
  const o = await page.evaluate(() => {
    const c = window.__ch3, D = c.parts.derby, B = window.__b, P = window.__dive.P, R = c.parts.ride, st = window.__dive.input.state, C = c.C;
    const wb = C.L.wetBarn, pier = C.L.pier;
    const out = { wb: { door: wb.door, x0: wb.x0, x1: wb.x1, z0: wb.z0, z1: wb.z1 }, pier: { x0: pier.x0, x1: pier.x1, z0: pier.z0, z1: pier.z1, board: pier.board }, res: [] };
    const at = { x: D.board.x, z: D.board.z + 1.2 };
    const poll0 = window.__dive.input.poll; let T = { on: false, lx: 0, my: 0 };
    window.__dive.input.poll = (dt) => { poll0(dt); if (T.on) { st.lookX = T.lx; st.moveY = T.my; st.moving = true; st.lookY = 0; st.lookDX = 0; st.lookDY = 0; } };
    for (const [sx, sz] of [[-44.5, -30], [-30, -40], [-60, -40], [-38, -35], [-52, -33]]) {
      if (R.mounted) R.dismount();
      R.place('near'); R.h.pos.set(sx, -0.4, sz); R.h.yaw = Math.atan2(at.x - sx, at.z - sz); R.mount(null, { seated: true });
      for (let i = 0; i < 10; i++) B.tick();
      T.on = true; T.my = 1; let min = 1e9, t = 0, mark = false;
      while (t < 15) { const want = Math.atan2(at.x - R.h.pos.x, at.z - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); T.lx = Math.max(-1, Math.min(1, -df * 2)); B.tick(); t += 1 / 30;
        const d = Math.hypot(P.pos.x - at.x, P.pos.y + 0.3, P.pos.z - at.z); min = Math.min(min, d); }
      T.on = false; for (let i = 0; i < 20; i++) B.tick();
      const row = C.act.rows.find((r) => r.id === 'derby-board');
      out.res.push({ from: [sx, sz], min: +min.toFixed(2), end: [+P.pos.x.toFixed(1), +P.pos.y.toFixed(2), +P.pos.z.toFixed(1)], near: row.near(P) });
    }
    if (R.mounted) R.dismount();
    for (let i = 0; i < 30; i++) B.tick();
    const row = C.act.rows.find((r) => r.id === 'derby-board');
    out.footNear = row.near(P); out.foot = [P.pos.x, P.pos.y, P.pos.z];
    return out;
  });
  console.log(JSON.stringify(o, null, 0));
};
