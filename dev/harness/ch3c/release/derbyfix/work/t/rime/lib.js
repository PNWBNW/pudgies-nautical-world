// bot helpers injected into the page
module.exports.inject = async (page) => page.evaluate(async () => {
  const d = window.__dive, P = d.P, w = d.world, st = d.input.state;
  const W = await import('/js/world.js');
  const bot = { moveY: 0, on: false };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (bot.on) { st.moveY = bot.moveY; st.moving = bot.moveY !== 0; } };
  let seed = 12345;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bad = (p) => {
    if (!(p.x === p.x && p.y === p.y && p.z === p.z)) return 'NaN';
    const sd = w.solidDist(p);
    if (sd < -0.3) return 'rock' + sd.toFixed(2);
    if (p.y < W.floorY(p.x, p.z) - 0.3 && !w.inCave(p, 0.7)) return 'underfloor';
    if (w.edge ? w.edge(p.x, p.z, new p.constructor()) < -12 : Math.hypot(p.x, p.z) > W.WORLD.radius + 12) return 'outside';
    if (p.y > 0.2) { const s = w.surfaceAt(p); if (s === 0 || s === null) return 'above'; }
    return null;
  };
  const camBad = () => {
    const c = d.camera.position;
    const sd = w.solidDist(c);
    if (sd < -0.05) return 'rock' + sd.toFixed(2);
    if (c.y < W.floorY(c.x, c.z) - 0.05 && !w.inCave(c, 0.3)) return 'underfloor';
    return null;
  };
  const place = (p, air = 250) => {
    d.setOutfit('scuba', false);
    P.pos.set(p[0], p[1], p[2]); P.vel.set(0, 0, 0); P.floatUp = false; P.phase = false; P.roofT = 0; P.air = air; P.stunT = 0; P.caveLeft = Infinity; P.dashT = 0; P.charging = false; P.cool = 0;
    d.G.paused = false; d.G.hitStop = 0; d.G.slowT = 0; st.enabled = true;
  };
  window.bot = {
    W, bad, camBad, place, seed(s) { seed = s; },
    // swim at random for `secs`; returns counts of bad states
    swim(p, secs, dash = 0.02) {
      place(p); bot.on = true; P.ghost = true;
      for (let k = 0; k < 4; k++) d.step(1 / 30);
      let t = 0, next = 0, yawRate = 0, pitchRate = 0, nBad = 0, nCam = 0, first = null, firstCam = null, minSd = 9, far = 0;
      while (t < secs) {
        if (t >= next) { next = t + 0.3 + rnd() * 1.4; yawRate = (rnd() - 0.5) * 900; pitchRate = (rnd() - 0.5) * 500; bot.moveY = rnd() < 0.85 ? 1 : -1; }
        st.lookDX = yawRate / 30; st.lookDY = pitchRate / 30; st.lookIdle = 0;
        if (rnd() < dash) st.a.pressed = true;
        if (P.air < 100) P.air = 250;
        d.step(1 / 30); t += 1 / 30;
        const b = bad(P.pos); if (b) { nBad++; first = first || (b + ' @' + P.pos.toArray().map((v) => v.toFixed(1)) + ' t' + t.toFixed(1)); }
        const c = camBad(); if (c) { nCam++; firstCam = firstCam || (c + ' @' + d.camera.position.toArray().map((v) => v.toFixed(1)) + ' P' + P.pos.toArray().map((v) => v.toFixed(1))); }
        minSd = Math.min(minSd, w.solidDist(P.pos));
        far = Math.max(far, Math.hypot(P.pos.x - p[0], P.pos.y - p[1], P.pos.z - p[2]));
      }
      bot.on = false;
      return { nBad, nCam, first, firstCam, minSd: +minSd.toFixed(2), far: +far.toFixed(1), end: P.pos.toArray().map((v) => +v.toFixed(1)) };
    },
    // out of air with no input: seconds until breathing again
    rescue(p, max = 120) {
      place(p); bot.on = false; P.ghost = true;
      for (let k = 0; k < 4; k++) d.step(1 / 30);
      const start = P.pos.toArray().map((v) => +v.toFixed(1));
      P.air = 0.05;
      let t = 0, phased = false, nBad = 0, first = null, where = 'none', maxRoof = 0, nCam = 0;
      while (t < max) {
        d.step(1 / 30); t += 1 / 30; phased = phased || P.phase; maxRoof = Math.max(maxRoof, P.roofT);
        const b = bad(P.pos); if (b && !P.phase) { nBad++; first = first || (b + ' @' + P.pos.toArray().map((v) => v.toFixed(1))); }
        if (camBad()) nCam++;
        if (!P.floatUp && P.air > 60) { where = P.pos.y < -2 ? 'pocket' : 'surface'; break; }
      }
      return { start, secs: +t.toFixed(1), where, phased, nBad, first, nCam, roof: +maxRoof.toFixed(1), end: P.pos.toArray().map((v) => +v.toFixed(1)) };
    },
  };
});
