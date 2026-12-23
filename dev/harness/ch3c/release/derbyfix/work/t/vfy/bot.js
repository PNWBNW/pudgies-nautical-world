// A bot that plays by the rules (look, swim W, DASH tap/charge, BUBBLE) catches each Rime Coast creature within 90 s of game time.
// Setup only: the diver is put at the start of the shore, or at one of the tour spots; air is kept topped up.
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForTimeout(1500);
  await page.click('#start'); await page.waitForTimeout(500);
  await page.evaluate(() => {
    const d = window.__dive; d.setOutfit('scuba', false);
    window.B = {
      key(code, down) { window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code })); },
      btn(b, down) { const s = d.input.state[b]; if (down && !s.down) s.pressed = true; if (!down && s.down) s.released = true; s.down = down; },
      aim(p, off = 0) { const P = d.P, dx = p.x - P.pos.x, dy = p.y - P.pos.y, dz = p.z - P.pos.z; P.yaw = Math.atan2(dx, dz) + off; P.pitch = off ? 0 : Math.max(-1.2, Math.min(1.2, Math.asin(dy / (Math.hypot(dx, dy, dz) || 1)))); },
    };
  });
  const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const HOME = { krill: [0, -3, -150], sculpin: [-10, -8, -120], smelt: [125, -8, -10], lump: [40, -20, -60], icefish: [140, -14, 10], shiver: [40, -26, -50], eel: [58, -70, 34], wolf: [60, -55, 20] };
  const TOUR = [[0, -3, -150], [40, -20, -60], [130, -8, 8], [-60, -40, 0], [58, -70, 34], [150, -50, 20], [-104, -15, 0], [90, -40, 30]];
  const res = {};
  for (const id of Object.keys(HOME).filter((k) => !ONLY || ONLY.includes(k))) {
    const r = await page.evaluate(([id, home, TOUR]) => {
      const d = window.__dive, B = window.B, P = d.P;
      for (const f of d.fish.fish) if (f.sp.id !== id) {} // leave the world as it is
      P.pos.set(...home); P.vel.set(0, 0, 0); P.air = 290;
      const n0 = d.G.counts[id] || 0, dt = 1 / 60; let t = 0, tour = 0, charging = 0, bubbleCd = 0, lastState = '', states = {}, dashes = 0, bubbles = 0, tags0 = null;
      let wDown = false; const W = (on) => { if (on !== wDown) { B.key('KeyW', on); wDown = on; } };
      while (t < 90 && (d.G.counts[id] || 0) === n0) {
        P.air = 290;
        let tg = null, bd = 1e9;
        for (const f of d.fish.fish) if (f.sp.id === id && !f.dead && f.state !== 'hide') { const dd = f.pos.distanceTo(P.pos); if (dd < bd) { bd = dd; tg = f; } }
        if (!tg || bd > 80) {   // nothing of its kind near: swim the tour
          const s = TOUR[tour % TOUR.length]; const v = { x: s[0], y: s[1], z: s[2] }; B.aim(v); W(true);
          if (Math.hypot(P.pos.x - v.x, P.pos.z - v.z) < 8) tour++;
        } else {
          const q = tg.sp.quirk, s = tg.state; states[s] = (states[s] || 0) + 1;
          const lead = { x: tg.pos.x + tg.vel.x * 0.25, y: tg.pos.y + tg.vel.y * 0.25, z: tg.pos.z + tg.vel.z * 0.25 };
          let wantDash = false, look = true, swim = bd > 5;
          if (q === 'peek') {   // get close, then look away until it peeks out, then turn and dash
            if (s === 'out') { wantDash = bd < 9; swim = bd > 6; }
            else if (bd < 9) { look = false; swim = false; }
          } else if (q === 'shy') {   // a bubble ring makes it curious; then it comes close
            if (s === 'curious') { wantDash = bd < 6; swim = bd > 4; }
            else { swim = bd > 11; if (bd < 16 && bubbleCd <= 0) { B.aim(tg.pos); B.btn('b', true); bubbleCd = 1.5; bubbles++; } }
          } else if (q === 'grump') {   // provoke it, take the bump, dash when it turns
            if (s === 'turn') { wantDash = bd < 9; swim = bd > 5; }
            else if (s === 'glare' || s === 'lunge') { swim = false; }
            else swim = bd > 5;
          } else wantDash = bd < 8 && d.fish.catchable(tg);
          if (look) B.aim(lead); else B.aim(tg.pos, Math.PI * 0.6);
          W(swim);
          if (charging > 0) { charging -= dt; if (charging <= 0) { B.btn('a', false); } }
          else if (wantDash && P.cool <= 0 && !P.dashing) { B.btn('a', true); charging = bd > 4 ? 0.3 : dt; dashes++; }
        }
        if (bubbleCd > 0) { bubbleCd -= dt; if (bubbleCd < 1.45) B.btn('b', false); }
        d.step(dt); t += dt;
      }
      W(false); B.btn('a', false); B.btn('b', false); d.step(dt);
      return { caught: (d.G.counts[id] || 0) - n0, t: +t.toFixed(1), dashes, bubbles, rec: d.G.records[id], bait: d.G.bait, states };
    }, [id, HOME[id], TOUR]);
    res[id] = r; console.log(id, JSON.stringify(r));
    if (process.env.SHOT) { await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 20; i++) d.step(1 / 60); }); await page.waitForTimeout(400); await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/vfy/catch-' + id + '.png' }); }
  }
  const errs = await page.evaluate(() => window.__errs || null);
  console.log('ALLCAUGHT', Object.values(res).every((r) => r.caught > 0));
};
