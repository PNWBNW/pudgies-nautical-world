const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const routes = JSON.parse(process.env.ROUTES || '[[[-12,-72],[-12,-40],[-49,-30]]]');
  for (const way of routes) {
    await L.gotoWV(page, h, L.seed8());
    await L.dive(page, 'snorkel'); await L.setup(page);
    const o = await page.evaluate((way) => {
      const d = window.__dive, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, D = p.derby, P = d.P;
      for (let i = 0; i < 60; i++) B.tick();
      const h = R.h; P.pos.set(h.pos.x + 1.5, -0.4, h.pos.z); P.vel.set(0, 0, 0); for (let i = 0; i < 5; i++) B.tick();
      const m = R.mount ? R.mount(null) : null; for (let i = 0; i < 40; i++) B.tick();
      let mx = 0, my = 0, lx = 0; const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = 0; st.moveX = 0; st.moveY = my; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 2; };
      let t = 0, wi = 0; const path = [];
      my = 1;
      while (t < 90 && R.mounted) {
        const [tx, tz] = way[wi]; const dd = Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z);
        if (dd < 5) { if (wi < way.length - 1) wi++; else break; }
        const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
        lx = Math.max(-1, Math.min(1, -df * 2));
        B.tick(); t += 1 / 30; if ((Math.round(t * 30)) % 30 === 0) path.push([+R.h.pos.x.toFixed(0), +R.h.pos.z.toFixed(0)]);
        if (p.story.open) p.story.hide();
      }
      d.input.poll = poll0;
      return { mounted: R.mounted, t: +t.toFixed(1), wi, at: [R.h.pos.x.toFixed(1), R.h.pos.z.toFixed(1)], line: [D.lineSpot.x, D.lineSpot.z], path: path.join(' '), start: [h.pos.x.toFixed(1), h.pos.z.toFixed(1)] };
    }, way);
    console.log(JSON.stringify(way), JSON.stringify(o));
  }
};
