// verify1/ride.js: mending day while riding. Hop on in corral #1 (Q), ride to corral #3 on the thumbs; a piece can be
// had from the saddle or after hopping off (Q); PLANT from the saddle; the strand and Sunny from the saddle. Nothing locks.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const a = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, r = p.ride;
    for (let i = 0; i < 60; i++) B.tick();
    const h = r.h; return { mode: r.mode, h: h ? [h.pos.x, h.pos.y, h.pos.z].map((v) => +v.toFixed(1)) : null };
  });
  console.log(JSON.stringify(a));
  // swim beside the stallion and press Q
  await page.evaluate(() => { const d = window.__dive, P = d.P, B = window.__b, r = window.__ch3.parts.ride, h = r.h; for (let i = 0; i < 20; i++) { P.pos.set(h.pos.x + 1.5, h.pos.y + 0.5, h.pos.z); P.vel.set(0, 0, 0); B.tick(); } });
  await page.keyboard.press('q'); await page.waitForTimeout(200);
  const b = await page.evaluate(() => { const B = window.__b; for (let i = 0; i < 40; i++) B.tick(); return { mode: window.__ch3.parts.ride.mode, mounted: window.__ch3.parts.ride.mounted }; });
  check('hopped on with Q on mending day', b.mounted, JSON.stringify(b));
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, R = window.__ch3.parts.ride;
    let lx = 0, ly = 0, my = 0; const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); if (!R.mounted || !B.rbot) return; st.lookX = lx; st.lookY = ly; st.moveX = 0; st.moveY = my; st.lookDX = 0; st.lookDY = 0; st.lookIdle = ly ? 0 : 2; };
    // ride to (x, y, z) on the thumbs: steer with the right stick, tilt for depth; falls back to the swim bot when not mounted
    B.rideTo = (t, r = 1.5, maxT = 60, thr = 1) => {
      if (!R.mounted) return B.swim(t, thr, r, maxT, 0.4);
      B.rbot = true; my = thr; let T = 0;
      while (T < maxT && R.mounted) {
        const dx = t.x - P.pos.x, dz = t.z - P.pos.z, dy = t.y - P.pos.y, dd = Math.hypot(dx, dy, dz); if (dd < r) break;
        const want = Math.atan2(dx, dz), diff = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
        lx = Math.max(-1, Math.min(1, -diff * 2.5));
        const wp = Math.atan2(dy, Math.hypot(dx, dz)), cur = P.pitch / 0.6; ly = Math.abs(dy) < 0.3 ? 0 : Math.max(-1, Math.min(1, (wp - cur) * 3));
        my = Math.hypot(dx, dz) < 4 ? Math.min(thr, 0.35) : thr;
        B.tick(); T += 1 / 30;
      }
      B.rbot = false; lx = 0; ly = 0; my = 0; for (let i = 0; i < 20; i++) B.tick(); return T;
    };
  });
  const c = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, C = c.C;
    B.swim = ((sw) => (t, thr, r, maxT, w) => (p.ride.mounted ? B.rideTo(t, r, maxT) : sw(t, thr, r, maxT, w)))(B.swim);
    B.t = 0; const o = {};
    const q = m.pieces[0];
    B.swim(new V(q.x, -0.8, q.z), 1, 2, 40, 0.35); o.arriveT = +B.t.toFixed(1); o.mounted1 = p.ride.mounted;
    // tilt down to the piece from the saddle
    B.swim(q.at, 0.6, 0.7, 10, 0.45); B.wait(0.2);
    o.heldFromSaddle = m.state().held; o.riderY = +P.pos.y.toFixed(2);
    return o;
  });
  console.log(JSON.stringify(c));
  if (c.heldFromSaddle < 0) {
    // hop off and pick
    await page.keyboard.press('q'); await page.waitForTimeout(150);
    const e = await page.evaluate(() => { const B = window.__b, m = window.__ch3.parts.mend, V = B.V; for (let i = 0; i < 20; i++) B.tick(); const q = m.pieces[0]; B.swim(q.at, 0.8, 0.6, 12, 0.45); B.wait(0.2); return { held: m.state().held, mounted: window.__ch3.parts.ride.mounted }; });
    check('hopped off at the corral and picked the piece by swimming', e.held === 0 && !e.mounted, JSON.stringify(e));
    await page.keyboard.press('q'); await page.waitForTimeout(150);
    const f = await page.evaluate(() => { const B = window.__b; for (let i = 0; i < 60; i++) B.tick(); return window.__ch3.parts.ride.mounted; });
    console.log('remounted', f);
  } else check('picked a piece from the saddle', true);
  const g = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, C = c.C;
    const gg = m.gaps[0];
    B.swim(new V(gg.x, -0.8, gg.z), 0.7, 1.2, 20, 0.45); B.wait(0.3);
    return { word: C.act.word, btn: document.querySelector('#btnB span').textContent, mounted: p.ride.mounted, y: +P.pos.y.toFixed(2), d: +Math.hypot(P.pos.x - gg.x, P.pos.z - gg.z).toFixed(2) };
  });
  console.log(JSON.stringify(g));
  await page.keyboard.press('e'); await page.waitForTimeout(150);
  const g2 = await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__b.tick(); return window.__ch3.ch3.s.mended; });
  check('PLANT works at a glow (mounted: ' + g.mounted + ')', g.word === 'PLANT' && g2 === 1, JSON.stringify([g, g2]));
  const s = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V;
    const st = m.strandAt; B.t = 0;
    B.swim(new V(st.x - 2, -0.6, st.z - 2), 1, 2, 60, 0.35); B.swim(new V(st.x, st.y + 1.2, st.z), 0.6, 0.9, 12, 0.45); B.wait(0.3);
    const o = { strand: m.state().holdStrand, mounted: p.ride.mounted, tStrand: +B.t.toFixed(1) };
    const sn = p.cowboys.where('sunny'); o.way = []; for (const [x, z] of [[50, -10], [56, -60], [50, -95]]) { B.swim(new V(x, -0.6, z), 1, 3, 30, 0.35); o.way.push([P.pos.x, P.pos.z].map((v) => +v.toFixed(0))); } B.swim(new V(sn.x, -0.6, sn.z), 1, 2.5, 60, 0.35); B.wait(0.3);
    o.rope = m.state().rope; o.t = +B.t.toFixed(1); o.pos = [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)); o.sunny = [sn.x, sn.y, sn.z].map((v) => +v.toFixed(1)); o.mode = p.ride.mode; o.energy = +p.ride.energy.toFixed(2);
    return o;
  });
  console.log(JSON.stringify(s));
  check('strand fetched and handed to Sunny while riding', s.strand && s.rope, JSON.stringify(s));
  await page.screenshot({ path: __dirname + '/shots/ride-sunny.png' });
  L.summary(h);
};
