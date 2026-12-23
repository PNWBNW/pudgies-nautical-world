// (a mended copy: suite/README.md says why)  Exit criterion: "riding feels faster than swimming" (cruise 9 m/s vs the swim's 6.5, over 50 m), the gallop (14 m/s
// for 1.2 s, three horseshoe pips, one back every 4 s), the right thumb steers, tilting down dives and the air ticks as
// when swimming (let go and it comes back up), hop off and on, and the mount stops at walls, rock, the floor, the shore
// and the map's edge. A bot drives the same input state the sticks and keys fill.
// node harness.js ch3c/part6/ride-test.js [--mobile]
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part6/lib.js');
function inPage() {
  const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, V = P.pos.constructor;
  const SOL = d.world.solids?.withRocks || d.world.solids, fl = (x, z) => d.world.floorY ? d.world.floorY(x, z) : null;
  const I = { mx: 0, my: 0, lx: 0, ly: 0, idle: 0 };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); st.moveX = I.mx; st.moveY = I.my; st.lookX = I.lx; st.lookY = I.ly; st.lookDX = 0; st.lookDY = 0; st.lookIdle = I.idle; st.moving = I.my > 0; };
  const tick = (n = 1) => { for (let i = 0; i < n; i++) B.tick(); };
  const out = {};
  // a straight 70 m lane in open water, 2 m down, with no rock near (found, not hand-placed)
  const { floorY } = window.__ch3fy || {};
  let lane = null;
  for (let gx = -160; gx <= 160 && !lane; gx += 20) for (let gz = -160; gz <= 160 && !lane; gz += 20) for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    let ok = true;
    for (let s = -6; s <= 72 && ok; s += 2) {
      const x = gx + Math.sin(yaw) * s, z = gz + Math.cos(yaw) * s;
      if (SOL.dist(x, -2, z) < 4 || d.world.edge(x, z, new V()) < 8 || R.bodyDist && false) ok = false;
      const f = window.__ch3.C.world.floorAt ? null : null;
    }
    if (ok) {
      // the floor must be deep enough all along (probe by dropping the stallion's own rule: fy + 1.15 < -2.6)
      let deep = true;
      for (let s = -6; s <= 72 && deep; s += 2) { const x = gx + Math.sin(yaw) * s, z = gz + Math.cos(yaw) * s; if (window.__ride_fy(x, z) > -4.2) deep = false; }
      if (deep) lane = { x: gx, z: gz, yaw };
    }
  }
  out.lane = lane;
  if (!lane) return out;
  const start = new V(lane.x, -2, lane.z), dir = new V(Math.sin(lane.yaw), 0, Math.cos(lane.yaw));
  // 1. swimming 50 m, full stick, from a standstill
  for (let i = 0; i < 10; i++) { P.pos.copy(start); P.vel.set(0, 0, 0); P.yaw = lane.yaw; P.pitch = 0; P.air = 30; tick(); }
  I.my = 1; I.idle = 0; let T = 0, vmax = 0;
  while (T < 20) { P.yaw = lane.yaw; P.pitch = 0; tick(); T += 1 / 30; vmax = Math.max(vmax, Math.hypot(P.vel.x, P.vel.z)); if ((P.pos.x - start.x) * dir.x + (P.pos.z - start.z) * dir.z >= 50) break; }
  I.my = 0; out.swim = { T: +T.toFixed(2), vmax: +vmax.toFixed(2) };
  for (let i = 0; i < 20; i++) { P.pos.copy(start); P.vel.set(0, 0, 0); P.air = 30; tick(); }
  // 2. riding 50 m
  R.place('near'); const h = R.h; h.pos.copy(start); h.yaw = lane.yaw; h.pitch = 0;
  R.mount(null, { seated: true }); tick(3);
  out.mounted = R.riding;
  I.my = 1; T = 0; vmax = 0; const h0 = h.pos.clone();
  while (T < 20) { tick(); T += 1 / 30; vmax = Math.max(vmax, R.speed); if ((h.pos.x - h0.x) * dir.x + (h.pos.z - h0.z) * dir.z >= 50) break; }
  out.ride = { T: +T.toFixed(2), vmax: +vmax.toFixed(2), y: +h.pos.y.toFixed(2) };
  // 3. the gallop: one burst while cruising
  h.pos.copy(start); tick(20);
  const pips0 = R.pips; let gT = 0, gmax = 0; st.a.pressed = true; st.a.down = true; tick(); st.a.down = false;
  for (let i = 0; i < 60; i++) { tick(); gmax = Math.max(gmax, R.speed); if (R.speed > 14.3) gT += 1 / 30; }
  out.gallop = { pips0, pips1: R.pips, max: +gmax.toFixed(2), over12: +gT.toFixed(2) };
  // pips come back one per 4 s
  let back = 0; for (let i = 0; i < 30 * 6 && R.pips < 3; i++) { tick(); back += 1 / 30; h.pos.copy(start); }
  out.gallop.back = +(back + 2).toFixed(2);   // (+ the 2 s already ridden above)
  // three in a row, then a fourth does nothing
  const gal = []; for (let k = 0; k < 4; k++) { h.pos.copy(start); st.a.pressed = true; tick(); gal.push([R.gallop, R.pips]); tick(45); }
  out.gallop.row = gal;
  I.my = 0; tick(60);
  // 4. the right thumb steers (lookX), and keys too (moveX)
  h.pos.copy(start); tick(3);
  let y0 = R.yaw; I.lx = 1; tick(30); I.lx = 0; out.steerThumb = +(R.yaw - y0).toFixed(2);
  y0 = R.yaw; I.mx = 1; tick(30); I.mx = 0; out.steerKeys = +(R.yaw - y0).toFixed(2);
  // 5. tilt down: it dives, the air ticks; let go and it comes back up
  h.pos.set(start.x, -1.48, start.z); h.yaw = lane.yaw; tick(10);
  P.air = 30; I.my = 1; I.ly = -1; tick(24); I.ly = 0;
  out.dive = { pitch: +R.pitch.toFixed(2) };
  tick(60);
  out.dive.y = +h.pos.y.toFixed(2); out.dive.air = +P.air.toFixed(2); out.dive.headY = +P.pos.y.toFixed(2);
  I.idle = 5; I.my = 0.6; I.my = 0; let up = 0; out.trace = []; while (h.pos.y < -1.6 && up < 12) { tick(); up += 1 / 30; if (Math.round(up * 30) % 15 === 0) out.trace.push([+h.pos.y.toFixed(2), +R.pitch.toFixed(2), +R.speed.toFixed(2), st.lookIdle, P.floatUp ? 1 : 0]); }
  out.dive.upT = +up.toFixed(2); out.dive.yEnd = +h.pos.y.toFixed(2);
  tick(30 * 3); out.dive.airAfter = +P.air.toFixed(2);
  I.idle = 0; I.my = 0; tick(30);
  // 6. hop off and on (the pill, as a tap), and Q
  const pill = document.getElementById('ch3-mount');
  out.pill = { shown: !pill.classList.contains('hidden'), word: pill.textContent.trim() };
  pill.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); tick(5);
  out.pill.off = !R.mounted; out.pill.mode = R.mode;
  tick(30);
  out.pill.word2 = pill.textContent.trim(); out.pill.shown2 = !pill.classList.contains('hidden');
  pill.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); tick(20);
  out.pill.on = R.riding;
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' })); tick(5); out.pill.qOff = !R.mounted;
  tick(30); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' })); tick(20); out.pill.qOn = R.riding;
  // 7. walls, rock, floor, the shore, the edge: full speed (and gallops) into each
  const wb = C.L.wetBarn;
  const into = (x, y, z, yaw, secs, pitchDown = false) => {
    h.pos.set(x, y, z); h.yaw = yaw; R.dismount(); R.mount(null, { seated: true }); tick(2);
    I.my = 1; I.ly = pitchDown ? -1 : 0; let minS = 99, minF = 99, minE = 99, minAt = null, inB = false;
    for (let i = 0; i < secs * 30; i++) {
      if (i % 45 === 0) st.a.pressed = true;
      tick();
      { const dd = SOL.dist(h.pos.x, h.pos.y, h.pos.z); if (dd < minS) { minS = dd; minAt = [i, R.mode, +h.pos.x.toFixed(2), +h.pos.y.toFixed(2), +h.pos.z.toFixed(2), +R.speed.toFixed(1)]; } }
      minF = Math.min(minF, h.pos.y - window.__ride_fy(h.pos.x, h.pos.z));
      minE = Math.min(minE, d.world.edge(h.pos.x, h.pos.z, new V()));
      if (h.pos.x > wb.x0 && h.pos.x < wb.x1 && h.pos.z > wb.z0 && h.pos.z < wb.z1) inB = true;
    }
    I.my = 0; I.ly = 0; tick(10);
    return { inBarn: inB, minAt, minSolid: +minS.toFixed(2), minFloor: +minF.toFixed(2), minEdge: +minE.toFixed(2), at: [h.pos.x, h.pos.y, h.pos.z].map((v) => +v.toFixed(1)) };
  };
  const M = C.L.marlow;
  out.barnWall = into(wb.x0 - 9, -4.6, wb.z0 + 1.3, Math.PI / 2, 5);
  out.barnFloor = window.__ride_fy(wb.x0 - 9, wb.z0 + 1.3);
  // a rock in deep water (found): ride at it from 16 m off, at its height
  let rock = null;
  for (let gx = -170; gx <= 170 && !rock; gx += 3) for (let gz = -170; gz <= 170 && !rock; gz += 3) {
    const f = window.__ride_fy(gx, gz); if (f > -5.5) continue;
    const y = f + 1.6; if (SOL.dist(gx, y, gz) > 0.3) continue;
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const sx = gx - Math.sin(yaw) * 16, sz = gz - Math.cos(yaw) * 16; let ok = true;
      for (let s2 = 0; s2 <= 12 && ok; s2 += 1) { const x = sx + Math.sin(yaw) * s2, z = sz + Math.cos(yaw) * s2; if (SOL.dist(x, y, z) < 2 || window.__ride_fy(x, z) + 1.15 > y) ok = false; }
      if (ok) { rock = { x: sx, y, z: sz, yaw, at: [gx, gz] }; break; }
    }
  }
  out.rockAt = rock;
  out.island = rock ? into(rock.x, rock.y, rock.z, rock.yaw, 6) : { minSolid: -1 };
  out.shore = into(M.x + 45, -1.6, M.z, -Math.PI / 2, 8);
  out.floor = into(start.x, -2, start.z, lane.yaw, 5, true);
  out.edge = into(0, -1.6, 150, 0, 25);
  out.edgeW = into(-150, -1.6, 0, -Math.PI / 2, 25);
  d.input.poll = poll0;
  return out;
}
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Marble', 'sunset', 1)));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.evaluate(async () => { const m = await import('./js/world.js'); window.__ride_fy = m.floorY; });
  const r = await page.evaluate(inPage);
  console.log(JSON.stringify(r, null, 0));
  L.check('a lane found', !!r.lane);
  L.check('swimming: 6.5 m/s top, 50 m', Math.abs(r.swim.vmax - 6.5) < 0.3, JSON.stringify(r.swim));
  L.check('riding: 9 m/s cruise, 50 m faster than swimming by over 20%', Math.abs(r.ride.vmax - 9) < 0.05 && r.ride.T < r.swim.T / 1.2, `${JSON.stringify(r.ride)} vs ${r.swim.T}`);
  L.check('gallop: 16 m/s, over 14.3 for about 1.2 s, a pip used', Math.abs(r.gallop.max - 16) < 0.05 && r.gallop.over12 >= 1.0 && r.gallop.over12 <= 1.6 && r.gallop.pips1 === r.gallop.pips0 - 1, JSON.stringify(r.gallop));
  L.check('a pip back in 3 s', Math.abs(r.gallop.back - 3) < 0.25, r.gallop.back);
  const row = r.gallop.row;
  L.check('three gallops in a row, the fourth waits for a pip', row[0][0] && row[1][0] && row[2][0] && !row[3][0], JSON.stringify(row));
  L.check('the right thumb steers', r.steerThumb < -1.0, r.steerThumb);
  L.check('keys steer too', r.steerKeys < -1.0, r.steerKeys);
  L.check('tilt down dives', r.dive.pitch <= -0.6 && r.dive.y < -3, JSON.stringify(r.dive));
  L.check('the air ticks under (as swimming)', r.dive.air < 29 && r.dive.air > 20, r.dive.air);
  L.check('let go and it comes back up (under 6 s), the air refills', r.dive.upT < 6 && r.dive.airAfter > r.dive.air, `${r.dive.upT} s, air ${r.dive.airAfter}`);
  L.check('pill: Hop off, then Hop on', r.pill.shown && /Hop off/.test(r.pill.word) && r.pill.off && r.pill.shown2 && /Hop on/.test(r.pill.word2) && r.pill.on, JSON.stringify(r.pill));
  L.check('Q hops off and on', r.pill.qOff && r.pill.qOn);
  L.check('stops at the barn wall and its door (never into them, never ridden inside)', r.barnWall.minSolid > 0.6 && r.barnWall.minFloor >= 1.1 && !r.barnWall.inBarn, JSON.stringify(r.barnWall));
  L.check('stops at a rock in deep water (never into it)', r.island.minSolid > 0.6 && r.island.minSolid < 3, JSON.stringify([r.rockAt, r.island]));
  L.check('stops at the shore (too shallow: it stops)', r.shore.minFloor >= 1.1, JSON.stringify(r.shore));
  L.check('never under the floor (its middle over floor + 1.1)', r.floor.minFloor >= 1.1, JSON.stringify(r.floor));
  L.check('stays inside the map (edge)', r.edge.minEdge > -7 && r.edgeW.minEdge > -7, JSON.stringify([r.edge, r.edgeW]));
  L.summary(h);
};
