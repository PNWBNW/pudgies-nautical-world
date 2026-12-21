const L = require('./v3.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = window.__ch3.parts.stallion;
    const pick = st.wild.filter((x) => x.home === 1).slice(-1)[0];
    const rows = [];
    for (let i = 0; i < 300; i++) {
      const yaw = pick.yaw + Math.PI / 2;
      P.pos.set(pick.pos.x + Math.sin(yaw) * 14, Math.min(-0.35, pick.pos.y + 1), pick.pos.z + Math.cos(yaw) * 14); P.vel.set(0, 0, 0);
      P.yaw = Math.atan2(pick.pos.x - P.pos.x, pick.pos.z - P.pos.z); P.pitch = Math.atan2(pick.pos.y - P.pos.y, 14); P.air = 30;
      d.step(1 / 30);
      const dx = pick.pos.x - P.pos.x, dy = pick.pos.y - P.pos.y, dz = pick.pos.z - P.pos.z, dd = Math.hypot(dx, dy, dz);
      const ang = Math.acos((dx * P.fwd.x + dy * P.fwd.y + dz * P.fwd.z) / dd);
      if (i % 15 === 0) rows.push({ i, st: pick.state, seen: +pick.seen.toFixed(2), d: +dd.toFixed(1), ang: +ang.toFixed(2), pv: +P.vel.length().toFixed(2), fav: st.fav && st.fav.coat, owner: pick.owner, visible: pick.group.visible });
    }
    return { pick: pick.coat, rows };
  });
  console.log(JSON.stringify(r));
};
