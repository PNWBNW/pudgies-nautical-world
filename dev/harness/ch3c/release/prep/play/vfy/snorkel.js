// The whole story on the snorkel, no scuba: a bot swims it like a player (yaw/pitch toward the next waypoint, the stick
// pushed forward, a tap to dash, a tap to blow a ring) and breathes only at the surface, air vents, bubble springs and
// air pockets. Chapter one: all five echoes in order (plus the two cave rooms the story did not pick, and the way back
// up from each), then the Rime Coast: the warning post, the clam ledge, the playground, the pit floor, the three clue
// places and every breathing hole in the sea ice. Asserts: the outfit is the snorkel throughout, air never reaches 0,
// nobody is floated up, the story completes. Prints every breath gap (seconds from one breath to the next) per leg.
// Surface crossings between far-apart dive points are teleports along the surface (breathing all the way: no breath is spent).
//   node harness.js vfy/snorkel.js [--mobile]        SHOTS=1 for screenshots in next/snorkel/
const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/next/snorkel/';
const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/unlock-helper.js');

function lib() {
  const d = window.__dive, P = d.P, w = d.world, st = d.input.state, V = P.pos.constructor;
  const S = window.__sb = { legs: [], gap: 0, legMin: 1e9, from: 'surface', minAir: 1e9, floats: 0, stings: 0, t: 0, task: '', bot: false, thr: 1, notes: [], outfitBad: 0, bad: 0 };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (S.bot) { st.moveY = S.thr; st.moving = S.thr > 0; st.moveX = 0; st.lookDX = 0; st.lookDY = 0; st.lookX = 0; st.lookY = 0; st.lookIdle = 0; } };
  S.jellies = []; d.scene.traverse((o) => { const u = o.userData; if (o.isGroup && u && u.s && u.ph !== undefined && u.x !== undefined) S.jellies.push(o); });
  const R1 = (v) => +v.toFixed(1);
  const here = () => [R1(P.pos.x), R1(P.pos.y), R1(P.pos.z)];
  // where a breath comes from at this moment
  function source() {
    if (P.surf !== null && P.surf - P.pos.y < 1) return P.surf < -1 ? 'air pocket ' + R1(-P.surf) + ' m' : 'surface';
    const sp = d.airStops.over(P.pos); if (sp) return sp.name + ' (' + R1(-sp.y) + ' m)';
    return 'vent (' + R1(-P.pos.y) + ' m)';
  }
  let prevAir = P.air, prevStun = 0;
  function tick(dt) {
    d.step(dt); S.t += dt;
    const a = P.air;
    if (P.outfit !== 'snorkel') S.outfitBad++;
    if (a < prevAir - 1e-6) { S.gap += dt; S.legMin = Math.min(S.legMin, a); }
    else if (a > prevAir + 1e-6) {
      const to = source();
      if (S.gap > 0.4) S.legs.push({ task: S.task, leg: S.from + ' -> ' + to, secs: R1(S.gap), minAir: R1(S.legMin) });
      S.gap = 0; S.legMin = 1e9; S.from = to;
    }
    S.minAir = Math.min(S.minAir, a);
    if (P.floatUp) S.floats++;
    if (P.stunT > 0 && prevStun <= 0) { S.stings++; S.notes.push('stung at ' + here() + ' (' + S.task + ')'); }
    prevStun = P.stunT; prevAir = a;
    const sd = w.solids.dist(P.pos.x, P.pos.y, P.pos.z);
    if (sd < -0.3 && !P.phase) S.bad++;
  }
  // steer: toward the target, pushed off the jellyfish (bell and tentacles) and a little off rock
  const dir = new V(), tmp = new V();
  function steer(t, avoid) {
    dir.subVectors(t, P.pos); const dist = dir.length(); dir.normalize();
    if (avoid) for (const g of S.jellies) {
      if (!g.visible) continue;
      const s = g.userData.s, c = g.position, y = Math.max(c.y - s * 3.6, Math.min(c.y + s * 0.8, P.pos.y));
      tmp.set(P.pos.x - c.x, P.pos.y - y, P.pos.z - c.z);
      const gap = tmp.length() - (s * 0.95 + 0.4), reach = 4.5;
      if (gap < reach) { tmp.normalize().multiplyScalar(2.2 * (1 - gap / reach) + 0.3); dir.add(tmp); }
    }
    dir.normalize();
    P.yaw = Math.atan2(dir.x, dir.z); P.pitch = Math.max(-1.05, Math.min(1.05, Math.atan2(dir.y, Math.hypot(dir.x, dir.z))));
    return dist;
  }
  // swim to a point; false if stuck or out of time
  S.swim = (x, y, z, { tol = 1.5, maxT = 60, avoid = true, label = '' } = {}) => {
    const t = new V(x, y, z); S.bot = true; S.thr = 1;
    let T = 0, best = 1e9, lastBest = 1e9, lastT = 0;
    while (T < maxT) {
      const dist = steer(t, avoid);
      if (dist < tol) { S.bot = false; return true; }
      if (P.floatUp) { S.notes.push('floating up during ' + S.task + ' ' + label); S.bot = false; return false; }
      tick(1 / 30); T += 1 / 30;
      best = Math.min(best, dist);
      if (T - lastT > 5) { if (lastBest - best < 0.8) { S.notes.push(`stuck going to ${label || [x, y, z]} at ${here()} (${S.task})`); S.bot = false; return false; } lastBest = best; lastT = T; }
    }
    S.notes.push(`timeout going to ${label || [x, y, z]} at ${here()}`); S.bot = false; return false;
  };
  S.path = (pts, o = {}) => { for (const p of pts) if (!S.swim(p[0], p[1], p[2], { ...o, label: p[3] || o.label })) return false; return true; };
  // hold still (drifting) until the air is full again
  S.fill = (maxT = 20) => { S.bot = true; S.thr = 0; const max = d.TUNE.AIR[P.outfit]; let T = 0; while (P.air < max - 0.01 && T < maxT) { tick(1 / 30); T += 1 / 30; } S.bot = false; return P.air >= max - 0.01; };
  S.wait = (secs) => { S.bot = true; S.thr = 0; for (let T = 0; T < secs; T += 1 / 30) tick(1 / 30); S.bot = false; };
  // the nearest spot with open sky (no ice, berg or floe overhead) to (x, z)
  const openAt = (x, z) => w.surfaceAt(new V(x, -0.6, z)) === 0 && w.solids.dist(x, -0.8, z) > 1.5 && !w.colliders.some((c) => (c.kind === 'floe' || c.kind === 'flat' || c.kind === 'berg') && Math.hypot(x - c.x, z - c.z) < c.r + 1.5) && (!w.edge || w.edge(x, z) > 2);
  S.openNear = (x, z) => { if (openAt(x, z)) return [x, z]; for (let r = 2; r < 80; r += 2) for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (openAt(X, Z)) return [X, Z]; } return [x, z]; };
  // up: straight up if the sky is open, else to the nearest open water first; then breathe
  S.up = (o = {}) => { const [x, z] = S.openNear(P.pos.x, P.pos.z); if (!S.swim(x, -0.4, z, { tol: 0.7, label: 'surface', ...o })) return false; return S.fill(); };
  // a teleport along the surface, breathing all the way (a long swim across the top costs no breath)
  S.hop = (x, z) => { const [X, Z] = S.openNear(x, z); P.pos.set(X, -0.5, Z); P.vel.set(0, 0, 0); for (let i = 0; i < 10; i++) tick(1 / 30); S.fill(); S.from = 'surface'; };
  S.refillAt = (sp, o = {}) => { const y = Math.min(sp.breathe - 1.5, sp.y + 3); if (!S.swim(sp.x, y, sp.z, { tol: 1.2, label: sp.name, ...o })) return false; return S.fill(); };
  S.vent = (x, y, z, o = {}) => { if (!S.swim(x, y + 2.5, z, { tol: 1.2, label: 'vent', ...o })) return false; return S.fill(); };
  S.stop = (name) => d.airStops.list.find((s) => s.name === name);
  S.dash = (f) => { P.yaw = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z); P.pitch = Math.atan2(f.pos.y - P.pos.y, Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z)); P.cool = 0; st.a.pressed = true; st.a.down = false; st.a.released = true; S.bot = true; S.thr = 0; for (let i = 0; i < 24; i++) tick(1 / 30); S.bot = false; };
  S.ring = (t) => { P.yaw = Math.atan2(t.x - P.pos.x, t.z - P.pos.z); P.pitch = Math.atan2(t.y - P.pos.y, Math.hypot(t.x - P.pos.x, t.z - P.pos.z)); P.bubbleCd = 0; st.b.pressed = true; S.bot = true; S.thr = 0; for (let i = 0; i < 60; i++) tick(1 / 30); S.bot = false; };
  // a free spot near p (out of rock, off the floor)
  S.free = (x, y, z, m = 1.3) => { let best = null; for (let r = 0; r < 6; r += 0.5) { for (let k = 0; k < 26; k++) { const a = k * 2.4, b = (k % 5 - 2) * 0.5; const X = x + Math.cos(a) * r, Y = y + Math.sin(b) * r + (r ? 0.5 : 0), Z = z + Math.sin(a) * r; if (w.solids.dist(X, Y, Z) > m && Y > window.__fy(X, Z) + 1) { best = [X, Y, Z]; break; } } if (best) break; } return best || [x, y + 2, z]; };
  S.here = here;
}

module.exports = async (page, h) => {
  const SHOTS = !!process.env.SHOTS;
  const fails = [];
  const fail = (m) => { console.log('FAIL', m); fails.push(m); process.exitCode = 1; };
  await page.setViewportSize({ width: 844, height: 390 });
  const shot = async (name) => { if (!SHOTS) return; await page.evaluate(() => { const d = window.__dive; d.step(1 / 60); }); await page.waitForTimeout(300); await page.screenshot({ path: OUT + name + '.png' }); };
  const legsOf = async () => page.evaluate(() => { const S = window.__sb; const l = S.legs.splice(0); return l; });
  const report = (title, legs) => {
    let worst = 0;
    for (const l of legs) { worst = Math.max(worst, l.secs); console.log(`   ${l.secs.toFixed(1).padStart(5)} s  (air left ${l.minAir})  ${l.leg}`); }
    console.log(`  => ${title}: longest breath gap ${worst.toFixed(1)} s`);
    return worst;
  };
  const summary = [];

  // ---------------- chapter one, on a fresh save ----------------
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(800);
  await page.click('#start'); await page.waitForTimeout(500);
  await page.evaluate(async () => { const W = await import('/js/world.js'); window.__fy = W.floorY; const C = await import('/js/cave.js'); window.__caveDefs = C.caveDefs; });
  await page.evaluate(lib);
  const outfit0 = await page.evaluate(() => window.__dive.P.outfit);
  if (outfit0 !== 'snorkel') fail('dive did not start on the snorkel: ' + outfit0);
  await page.evaluate(() => { document.getElementById('story').classList.add('hidden'); window.__sb.wait(3); window.__sb.fill(); });

  const run = (task, fn, arg) => page.evaluate(([task, src, arg]) => { const S = window.__sb; S.task = task; const f = new Function('S', 'd', 'arg', src); return f(S, window.__dive, arg); }, [task, 'return (' + fn.toString() + ')(S, d, arg)', arg]);

  // echo 1: under the ice
  let r = await run('echo 1', (S, d) => {
    const t = d.story.target.clone(), [x, z] = S.openNear(t.x, t.z), where = d.story.where;
    S.hop(x, z);
    const ok = S.swim(t.x, t.y, t.z, { tol: 1, label: 'echo 1' });
    const got = d.story.step === 1;
    S.up();
    return { ok, got, where, at: [t.x, t.y, t.z].map((v) => +v.toFixed(1)) };
  });
  console.log('echo 1', JSON.stringify(r)); if (!r.got) fail('echo 1 not collected');
  summary.push(['echo 1 (' + r.where + ')', report('echo 1', await legsOf())]);

  // echo 2: the lantern fish
  r = await run('echo 2', (S, d) => {
    const P = d.P, f0 = d.fish.fish.find((f) => f.quest && !f.dead);
    if (!f0) return { ok: false, why: 'no quest fish' };
    S.hop(f0.pos.x, f0.pos.z - 6);
    let tries = 0;
    while (d.story.step === 1 && tries < 30) {
      tries++;
      const f = d.fish.fish.find((f) => f.quest && !f.dead);
      if (!f) break;
      if (P.air < 9) { S.up(); continue; }
      S.swim(f.pos.x, f.pos.y, f.pos.z, { tol: 4.5, maxT: 6, label: 'lantern' });
      const g = d.fish.fish.find((f) => f.quest && !f.dead);
      if (g && g.pos.distanceTo(P.pos) < 7) S.dash(g);
    }
    const got = d.story.step === 2;
    S.up();
    return { got, tries };
  });
  console.log('echo 2', JSON.stringify(r)); if (!r.got) fail('echo 2 (lantern) not caught');
  summary.push(['echo 2 (lantern)', report('echo 2', await legsOf())]);
  await shot('snorkel-echo2-surface');

  // echo 3: the humming kelp (a ring shakes it loose)
  r = await run('echo 3', (S, d) => {
    const P = d.P, t = d.story.target.clone(), where = d.story.where;
    S.hop(t.x, t.z);
    const ok1 = S.swim(t.x + 2.5, t.y + 2.5, t.z, { tol: 1.2, label: 'by the kelp' });
    S.ring(t);
    const ok2 = S.swim(t.x, t.y, t.z, { tol: 1, label: 'echo 3' });
    const got = d.story.step === 3, depth = +(-t.y).toFixed(1);
    S.up();
    return { ok1, ok2, got, where, depth };
  });
  console.log('echo 3', JSON.stringify(r)); if (!r.got) fail('echo 3 (kelp) not collected');
  summary.push(['echo 3 (kelp: ' + r.where + ', ' + r.depth + ' m)', report('echo 3', await legsOf())]);

  // echo 4: deep in the Moonpool Caverns. The way in: the Maw, the Glow Garden's spring, then the room the story picked;
  // back the same way, breathing at the spring. Then the two other rooms the riddle can name, the same way.
  const caveRoute = (S, d, arg) => {
    const defs = window.__caveDefs().find((c) => c.name === 'Moonpool Caverns');
    const node = {}; for (const n of defs.nodes) node[n[0]] = n.slice(1, 4);
    const pas = defs.passages.map((p) => ({ a: p[0], b: p[p.length - 1], pts: p.slice(1, -1).map((q) => q.slice(0, 3)) }));
    const route = (a, b) => {   // node to node, through the passages (breadth first)
      const prev = { [a]: null }, q = [a];
      while (q.length) { const u = q.shift(); if (u === b) break; for (const p of pas) { const v = p.a === u ? p.b : p.b === u ? p.a : null; if (v && !(v in prev)) { prev[v] = { u, pts: p.a === u ? p.pts : p.pts.slice().reverse() }; q.push(v); } } }
      const out = []; let v = b; while (prev[v]) { out.unshift(...prev[v].pts, node[v]); v = prev[v].u; } return out;
    };
    const M = node.M, out = Math.hypot(M[0], M[2]);
    const outside = [M[0] + (M[0] / out) * 9, M[1] + 1, M[2] + (M[2] / out) * 9];
    const spring = S.stop('Glow Garden spring');
    const roomNode = { 'Crystal Gallery': 'CG', 'Pearl Hoard': 'PH', 'The Nook': 'NK' }[arg.room];
    const target = arg.target || node[roomNode];
    const res = { room: arg.room };
    S.hop(outside[0], outside[2]);
    res.inMaw = S.path([outside, [...M, 'the Maw'], ...route('M', 'GA')]);
    res.spring1 = S.refillAt(spring);
    // to the room: from the Glow Garden; the Pearl Hoard is beyond the Moon Pool (breathe there on the way)
    let toRoom = route('GA', roomNode);
    res.toRoom = S.path(toRoom.slice(0, -1)) && S.swim(target[0], target[1], target[2], { tol: 1, label: arg.room });
    res.got = arg.story ? d.story.step === 4 : true;
    res.reached = d.P.pos.distanceTo(new d.P.pos.constructor(...target)) < 2.6;
    const back = route(roomNode, 'GA');
    res.back = S.path(back) && S.refillAt(spring);
    res.out = S.path([...route('GA', 'M').slice(1), outside]) && S.up();
    return res;
  };
  const story4 = await page.evaluate(() => { const d = window.__dive; return { where: d.story.where, target: d.story.target.toArray() }; });
  r = await run('echo 4: ' + story4.where, caveRoute, { room: story4.where, target: story4.target, story: true });
  console.log('echo 4', JSON.stringify(r)); if (!r.got) fail('echo 4 (cave: ' + story4.where + ') not collected');
  summary.push(['echo 4 (cave: ' + story4.where + ')', report('echo 4', await legsOf())]);
  for (const room of ['Crystal Gallery', 'Pearl Hoard', 'The Nook'].filter((x) => x !== story4.where)) {
    r = await run('cave room: ' + room, caveRoute, { room, story: false });
    console.log('cave room', JSON.stringify(r)); if (!r.reached) fail('cave room not reached: ' + room);
    summary.push(['(other room the riddle can name: ' + room + ')', report(room, await legsOf())]);
  }

  // echo 5: the shard in the Knotted Halls. From the surface down the Lantern Throat (24 m), through the maze by the
  // shortest swim (worked out from the cave's own def) to the shard's hall, and back up the same way; no stops to fill.
  r = await run('echo 5', (S, d) => {
    const def = window.__caveDefs().find((c) => c.name === 'Knotted Halls'), node = {};
    for (const n of def.nodes) node[n[0]] = n.slice(1, 4);
    const pas = def.passages.map((p) => ({ a: p[0], b: p[p.length - 1], pts: p.slice(1, -1).map((q) => q.slice(0, 3)) }));
    const len = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); return L; };
    const route = (a, b) => {
      const dist = { [a]: 0 }, prev = {}, open = [a];
      while (open.length) { open.sort((x, y) => dist[x] - dist[y]); const u = open.shift(); if (u === b) break;
        for (const p of pas) { const v = p.a === u ? p.b : p.b === u ? p.a : null; if (!v) continue; const pts = p.a === u ? p.pts : p.pts.slice().reverse(); const nd = dist[u] + len([node[u], ...pts, node[v]]); if (!(v in dist) || nd < dist[v]) { if (!(v in dist)) open.push(v); dist[v] = nd; prev[v] = { u, pts }; } } }
      const out = []; let v = b; while (prev[v]) { out.unshift(...prev[v].pts, node[v]); v = prev[v].u; } return out;
    };
    const E = node.E, shard = d.story.target.clone(), res = { shardDepth: +(-shard.y).toFixed(1) };
    S.hop(E[0], E[2] - 3);
    res.throat = S.path([[E[0], -12, E[2]], E]);
    res.toHall = S.path(route('E', 'SH'));
    res.shardPath = S.swim(shard.x, shard.y, shard.z, { tol: 1, label: 'the shard' });
    res.done = d.story.done;
    // the ending card: read it, close it, swim home
    S.wait(2.4);
    res.ending = !document.getElementById('ending').classList.contains('hidden');
    document.getElementById('ending-close').click();
    res.back = S.path(route('SH', 'E')) && S.path([[E[0], -12, E[2]]]);
    res.up = S.up();
    res.saved = JSON.parse(localStorage.getItem('deep-breath-v1')).story;
    return res;
  });
  console.log('echo 5', JSON.stringify(r));
  if (!r.done) fail('the shard was not reached'); if (!r.ending) fail('no ending screen');
  summary.push(['echo 5 (the Knotted Halls, shard ' + r.shardDepth + ' m)', report('echo 5', await legsOf())]);
  await shot('snorkel-after-story');

  // out of air deep down on the snorkel: the rescue still floats you up (from the ruins, a cave room, under an ice flat)
  r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world, out = [];
    const spots = [['ruins floor', d.story.ruins.clone().setY(d.story.ruins.y - 1.5)], ['Knotted Halls (shard hall)', d.story.shardAt.clone()], ['Knotted Halls (back way, 70 m)', new P.pos.constructor(-29.5, -72, 141)], ['Crystal Gallery', w.caves.find((c) => c.name === 'Moonpool Caverns').rooms.find((r) => r.name === 'Crystal Gallery').pos.clone()],
      ['The Nook', w.caves.find((c) => c.name === 'Moonpool Caverns').rooms.find((r) => r.name === 'The Nook').pos.clone()], ['Abyss Warren (Black Pearl Vault)', w.caves.find((c) => c.name === 'Abyss Warren').rooms.find((r) => r.name === 'Black Pearl Vault').pos.clone()],
      ['under ice flat', new P.pos.constructor(-8, -3, -74)], ['canyon 70 m', new P.pos.constructor(5, -68, 150)]];
    window.__sb.bot = false;
    for (const [name, p] of spots) {
      P.pos.copy(p); P.vel.set(0, 0, 0); P.floatUp = false; P.phase = false; P.roofT = 0; P.stunT = 0; P.caveLeft = Infinity; d.input.state.moveY = 0; P.air = 0.02;
      let t = 0, ok = false, was = false, bad = 0;
      while (t < 90) { d.step(1 / 30); t += 1 / 30; was = was || P.floatUp; if (w.solids.dist(P.pos.x, P.pos.y, P.pos.z) < -0.3 && !P.phase) bad++; if (was && !P.floatUp) { ok = true; break; } }
      out.push({ name, ok, secs: +t.toFixed(1), bad, outfit: P.outfit, end: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)) });
    }
    return out;
  });
  for (const x of r) { console.log('rescue', JSON.stringify(x)); if (!x.ok) fail('rescue failed from ' + x.name); }
  const s1 = await page.evaluate(() => { const S = window.__sb; return { minAir: +S.minAir.toFixed(2), floats: S.floats, stings: S.stings, outfitBad: S.outfitBad, bad: S.bad, notes: S.notes, done: window.__dive.story.done, outfit: window.__dive.P.outfit }; });
  console.log('chapter one', JSON.stringify(s1));
  if (!s1.done) fail('chapter one not done');
  if (s1.outfitBad) fail('outfit was not the snorkel for ' + s1.outfitBad + ' frames');
  // (the rescue checks above empty the air on purpose: minAir counts only the swim before them)

  // ---------------- chapter two: the Rime Coast ----------------
  await gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(800);
  await page.evaluate(() => { localStorage.setItem('deep-breath-v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('deep-breath-v1')), outfit: 'snorkel' })); });
  await page.click('#start'); await page.waitForTimeout(500);
  await page.evaluate(async () => { const W = await import('/js/world.js'); window.__fy = W.floorY; });
  await page.evaluate(lib);
  await page.evaluate(() => { document.getElementById('story').classList.add('hidden'); window.__sb.fill(); });
  if ((await page.evaluate(() => window.__dive.P.outfit)) !== 'snorkel') fail('Rime dive not on the snorkel');
  const L = await page.evaluate(() => JSON.parse(JSON.stringify(window.__dive.world.landmarks)));

  // the warning post: its sign, from the shore side
  r = await run('warning post', (S, d, L) => {
    const s = L.warningPost.sign, [x, y, z] = S.free(s.x, s.y, s.z - 2);
    S.hop(x, z - 4);
    const ok = S.swim(x, y, z, { tol: 1.2, label: 'warning post sign' }), dist = d.P.pos.distanceTo(new d.P.pos.constructor(s.x, s.y, s.z));
    S.up(); return { ok, dist: +dist.toFixed(1), depth: +(-y).toFixed(1) };
  }, L);
  console.log('warning post', JSON.stringify(r)); if (!(r.dist < 4)) fail('warning post not reached');
  summary.push(['Rime: warning post (' + r.depth + ' m)', report('warning post', await legsOf())]);

  // the clam ledge (26 m, beside the crowned berg)
  r = await run('clam ledge', (S, d, L) => {
    const c = L.clam, [x, y, z] = S.free(c.x, c.y + 1.6, c.z);
    S.hop(c.x, c.z - 4);
    const ok = S.swim(x, y, z, { tol: 1.2, label: 'clam ledge' }), dist = d.P.pos.distanceTo(new d.P.pos.constructor(c.x, c.y, c.z));
    S.up(); return { ok, dist: +dist.toFixed(1), depth: +(-c.y).toFixed(1) };
  }, L);
  console.log('clam ledge', JSON.stringify(r)); if (!(r.dist < 4)) fail('clam ledge not reached');
  summary.push(['Rime: clam ledge (' + r.depth + ' m)', report('clam ledge', await legsOf())]);

  // the playground (its middle, then down to the rim spring) and the pit's floor (the vent down there), and back up
  r = await run('playground + pit', (S, d, L) => {
    const pg = L.pupsPlayground, pit = pg.pit, sp = S.stop('Rim spring'), w = d.world;
    const pv = w.vents.reduce((b, v) => (!b || Math.hypot(v.x - pit.x, v.z - pit.z) < Math.hypot(b.x - pit.x, b.z - pit.z) ? v : b), null);
    const res = { pitVent: [pv.x, pv.y, pv.z].map((v) => +v.toFixed(1)) };
    S.hop(sp.x, sp.z);
    res.play = S.swim(pg.x, pg.y, pg.z, { tol: 1.5, label: 'playground middle' });
    res.rim = S.refillAt(sp);
    const fl = S.free(pit.x, pit.floor + 1.5, pit.z);
    res.pitFloor = S.swim(fl[0], fl[1], fl[2], { tol: 1.5, label: 'pit floor' });
    res.floorDepth = +(-d.P.pos.y).toFixed(1);
    res.pitVentFill = S.vent(pv.x, pv.y, pv.z);
    res.back = S.refillAt(sp);
    res.up = S.up();
    return res;
  }, L);
  console.log('playground + pit', JSON.stringify(r)); if (!r.play || !r.pitFloor) fail('playground or pit floor not reached');
  summary.push(['Rime: playground (40 m) + pit floor (' + r.floorDepth + ' m)', report('pit', await legsOf())]);

  // the three clue places
  for (const c of L.clues) {
    r = await run('clue ' + c.id, (S, d, c) => {
      const [x, y, z] = S.free(c.x, c.y + (c.kind === 'stone' ? 2.6 : 0), c.z, 1.2);
      S.hop(x, z);
      const ok = S.swim(x, y, z, { tol: 1.2, label: 'clue ' + c.id }), dist = d.P.pos.distanceTo(new d.P.pos.constructor(c.x, c.y, c.z));
      S.up(); return { ok, dist: +dist.toFixed(1), depth: +(-y).toFixed(1) };
    }, c);
    console.log('clue', c.id, JSON.stringify(r)); if (!(r.dist < (c.id === 'wall' ? 6.5 : 5))) fail('clue not reached: ' + c.id);   // (the wall spot is 6.4 m past the map's edge, where the current turns everyone back)
    summary.push(['Rime: clue ' + c.id + ' (' + r.depth + ' m)', report('clue ' + c.id, await legsOf())]);
  }

  // every breathing hole in the sea ice, hole to hole under the ice (and its air pockets)
  r = await run('sea-ice holes', (S, d, L) => {
    const P = d.P, holes = [...L.seaIce.holes.map((h) => ({ ...h, kind: 'hole' })), ...L.seaIce.pockets.map((h) => ({ ...h, kind: 'pocket' }))], res = [];
    let at = { x: L.seaIce.x0 - 6, z: 20 };
    S.hop(at.x, at.z);
    const left = holes.slice();
    while (left.length) {
      left.sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
      const h = left.shift();
      const top = h.kind === 'pocket' ? h.y - 0.4 : -0.4;
      const ok = S.path([[P.pos.x, -8, P.pos.z], [h.x, -8, h.z, 'under ' + h.kind]]) && S.swim(h.x, top, h.z, { tol: 0.8, label: h.kind });
      const src = P.surf, br = S.fill();
      res.push({ [h.kind]: [Math.round(h.x), Math.round(h.z)], ok, breathed: br, surf: src });
    }
    return res;
  }, L);
  for (const x of r) if (!x.ok || !x.breathed) fail('sea-ice hole not reached ' + JSON.stringify(x));
  console.log('holes', JSON.stringify(r));
  summary.push(['Rime: all ' + r.filter((x) => x.hole).length + ' sea-ice holes and ' + r.filter((x) => x.pocket).length + ' air pockets', report('holes', await legsOf())]);

  const s2 = await page.evaluate(() => { const S = window.__sb; return { minAir: +S.minAir.toFixed(2), floats: S.floats, stings: S.stings, outfitBad: S.outfitBad, bad: S.bad, notes: S.notes, outfit: window.__dive.P.outfit }; });
  console.log('rime', JSON.stringify(s2));
  if (s2.minAir <= 0 || s2.floats) fail('Rime: ran out of air ' + JSON.stringify(s2));
  if (s2.outfitBad) fail('Rime: outfit not the snorkel');
  if (s1.minAir <= 0 || s1.floats) fail('chapter one: ran out of air ' + JSON.stringify(s1));
  if (SHOTS) await shot('snorkel-rime-end');

  console.log('\nSUMMARY (longest breath gap per place, snorkel only, 30 s of breath)');
  for (const [k, v] of summary) console.log(`  ${v.toFixed(1).padStart(5)} s  ${k}`);
  console.log('chapter one min air', s1.minAir, 'stings', s1.stings, '| Rime min air', s2.minAir, 'stings', s2.stings);
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  console.log('errors:', errs.length, errs.slice(0, 5).join(' | '));
  if (errs.length) process.exitCode = 1;
  console.log(fails.length ? 'FAILED: ' + fails.length : 'ALL PASS');
};
