// The Knotted Halls on the snorkel: a bot (the vfy/snorkel.js lib: yaw/pitch at the next point, stick forward) finds its way
// by the cave's own map (shortest swim through the passages, worked out from js/cave.js's def), breathing only where the
// game lets it (surface, vents, bubble springs, air domes) and never stopping to top up inside the maze.
//  A. the deep way: down the canyon to the ruins, in at the Ruin Door, up the back way to the shard (story echo 5) and out again
//  B. the shallow way: from the surface down the Lantern Throat (24 m) to the shard (story echo 5) and back up to the air
//  C. every dead end and the loop, from the shard hall, then out
// Asserts: air never 0, no float-up, never stuck, never inside rock; counts camera frames in rock or with rock between
// camera and diver. node harness.js maze/bot.js [--mobile]
const fs = require('fs');
const libSrc = (() => { const t = fs.readFileSync('/tmp/claude-0/s/926375762468/scratchpad/vfy/snorkel.js', 'utf8'); return t.slice(t.indexOf('function lib()'), t.indexOf('\nmodule.exports')); })();
const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/next/cave/';
module.exports = async (page, h) => {
  const fails = [];
  const fail = (m) => { console.log('FAIL', m); fails.push(m); process.exitCode = 1; };
  await page.setViewportSize({ width: 844, height: 390 });
  const boot = async (step) => {
    await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(600);
    await page.click('#start'); await page.waitForTimeout(400);
    await page.evaluate(async () => { const W = await import('/js/world.js'); window.__fy = W.floorY; const C = await import('/js/cave.js'); window.__caveDefs = C.caveDefs; });
    await page.evaluate(new Function(libSrc + '\nlib();'));
    await page.evaluate((step) => {
      const d = window.__dive, S = window.__sb;
      d.story.load({ step, done: false, hints: 0 }); d.story.begin();
      document.getElementById('story').classList.add('hidden');
      // the camera, every frame: in rock, or rock between it and the diver
      const step0 = d.step; S.cam = { frames: 0, inRock: 0, blocked: 0, worst: 9, firstBad: null, minGap: 9 };
      d.step = (dt) => { step0(dt); const c = d.camera.position, P = d.P, w = d.world; if (!w.inCave(P.pos, 1)) return; S.cam.frames++;
        const cs = w.solidDist(c); S.cam.worst = Math.min(S.cam.worst, cs);
        if (cs < -0.02) { S.cam.inRock++; S.cam.firstBad = S.cam.firstBad || 'rock@' + [c.x, c.y, c.z].map((v) => v.toFixed(1)); }
        else if (w.solids.clearTo(P.pos, c, 0.05) < 0.98) { S.cam.blocked++; S.cam.firstBad = S.cam.firstBad || 'blocked@' + [c.x, c.y, c.z].map((v) => v.toFixed(1)); } };
      S.wait(1);
    }, step);
  };
  const run = (task, fn, arg) => page.evaluate(([task, src, arg]) => { const S = window.__sb; S.task = task; const f = new Function('S', 'd', 'arg', src); return f(S, window.__dive, arg); }, [task, 'return (' + fn.toString() + ')(S, d, arg)', arg]);
  const legsOf = () => page.evaluate(() => window.__sb.legs.splice(0));
  const report = (title, legs) => { let worst = 0, low = 99; for (const l of legs) { worst = Math.max(worst, l.secs); low = Math.min(low, l.minAir); console.log(`   ${l.secs.toFixed(1).padStart(5)} s  (air left ${l.minAir})  ${l.leg}`); } console.log(`  => ${title}: longest breath gap ${worst.toFixed(1)} s, lowest air ${low}`); return worst; };
  // the route finder: the shortest swim through the maze's passages from one node to another, as a list of points
  const ROUTE = (S, d, arg) => {
    const def = window.__caveDefs().find((c) => c.name === 'Knotted Halls'), node = {};
    for (const n of def.nodes) node[n[0]] = n.slice(1, 4);
    const pas = def.passages.map((p) => ({ a: p[0], b: p[p.length - 1], pts: p.slice(1, -1).map((q) => q.slice(0, 3)) }));
    const len = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); return L; };
    window.__route = (a, b) => {
      const dist = { [a]: 0 }, prev = {}, open = [a];
      while (open.length) {
        open.sort((x, y) => dist[x] - dist[y]); const u = open.shift(); if (u === b) break;
        for (const p of pas) { const v = p.a === u ? p.b : p.b === u ? p.a : null; if (!v) continue; const pts = p.a === u ? p.pts : p.pts.slice().reverse(); const nd = dist[u] + len([node[u], ...pts, node[v]]); if (!(v in dist) || nd < dist[v]) { if (!(v in dist)) open.push(v); dist[v] = nd; prev[v] = { u, pts }; } }
      }
      const out = []; let v = b; while (prev[v]) { out.unshift(...prev[v].pts, [...node[v], v]); v = prev[v].u; } return out;
    };
    window.__node = node;
    return Object.keys(node).length;
  };
  const summary = [];

  // ---------- A. the deep way ----------
  await boot(4);
  await run('route', ROUTE);
  let r = await run('A deep way', (S, d) => {
    const P = d.P, w = d.world, fy = window.__fy, N = window.__node, res = {};
    const A = w.vents.reduce((b, v) => (!b || Math.hypot(v.x - 3, v.z - 108) < Math.hypot(b.x - 3, b.z - 108) ? v : b), null);
    const sp = S.stop('Ruins spring');
    S.hop(A.x, A.z);
    res.vent = S.vent(A.x, A.y, A.z);
    const way = []; for (let z = 120; z <= 176; z += 14) way.push([9, Math.max(fy(9, z) + 7, -80), z]);
    res.down = S.path(way) && S.refillAt(sp);
    const X = N.X, out = [X[0] + 6, X[1] + 1.2, X[2] + 1.5];
    res.door = S.path([out, [...X, 'Ruin Door']]);
    res.up = S.path(window.__route('X', 'SH'));
    const t = d.story.target;
    res.shard = S.swim(t.x, t.y, t.z, { tol: 1, label: 'the shard' });
    res.done = d.story.done;
    S.wait(2.4); document.getElementById('ending').classList.contains('hidden') || document.getElementById('ending-close').click();
    res.downAgain = S.path(window.__route('SH', 'X')) && S.path([out]) && S.refillAt(sp);
    res.home = S.path(way.slice().reverse()) && S.vent(A.x, A.y, A.z) && S.up();
    return res;
  });
  console.log('A deep way', JSON.stringify(r));
  if (!r.done) fail('deep way: shard not reached'); for (const k of ['door', 'up', 'downAgain', 'home']) if (!r[k]) fail('deep way: ' + k);
  summary.push(['A. deep way (ruins -> Ruin Door -> back way -> shard -> out)', report('deep way', await legsOf())]);
  let s = await page.evaluate(() => { const S = window.__sb; return { minAir: +S.minAir.toFixed(1), floats: S.floats, bad: S.bad, notes: S.notes, cam: S.cam }; });
  console.log('A stats', JSON.stringify(s));
  if (s.minAir <= 0 || s.floats || s.bad) fail('deep way: air/float/rock ' + JSON.stringify(s));

  // ---------- B. the shallow way, C. the dead ends and the loop ----------
  await boot(4);
  await run('route', ROUTE);
  r = await run('B shallow way', (S, d) => {
    const P = d.P, N = window.__node, res = {}, E = N.E;
    S.hop(E[0], E[2] - 3);
    res.throat = S.path([[E[0], -12, E[2]], [...E, 'the throat']]);
    const way = window.__route('E', 'SH');
    res.way = way.map((p) => p[3] || '.').join(' ');
    res.toHall = S.path(way);
    const t = d.story.target;
    res.shard = S.swim(t.x, t.y, t.z, { tol: 1, label: 'the shard' });
    res.done = d.story.done; res.depth = +(-t.y).toFixed(1);
    S.wait(2.4); document.getElementById('ending').classList.contains('hidden') || document.getElementById('ending-close').click();
    res.back = S.path(window.__route('SH', 'E')) && S.path([[E[0], -12, E[2]]]) && S.up();
    return res;
  });
  console.log('B shallow way', JSON.stringify(r));
  if (!r.done) fail('shallow way: shard not reached'); if (!r.toHall || !r.back) fail('shallow way: stuck');
  summary.push(['B. shallow way (surface -> Lantern Throat 24 m -> shard ' + r.depth + ' m -> surface)', report('shallow way', await legsOf())]);
  r = await run('C nooks and loop', (S, d) => {
    const N = window.__node, res = {}, E = N.E;
    S.hop(E[0], E[2] - 3); S.path([[E[0], -12, E[2]], [...E]]); S.path(window.__route('E', 'AH'));
    const tour = [['AH', 'D1'], ['D1', 'AH'], ['AH', 'L1'], ['L1', 'J3'], ['J3', 'J1'], ['J1', 'HF'], ['HF', 'D2'], ['D2', 'HF'], ['HF', 'M1'], ['M1', 'D3'], ['D3', 'M1'], ['M1', 'SH'], ['SH', 'J3'], ['J3', 'J1'], ['J1', 'AH'], ['AH', 'E']];
    res.legs = [];
    for (const [a, b] of tour) {
      const way = a === 'L1' && b === 'J3' ? [[-26.5, -39.5, 101.5], [...N.J3, 'J3']] : a === 'J3' && b === 'J1' ? [[-32, -40.5, 104], [...N.J1, 'J1']] : window.__route(a, b);
      const ok = S.path(way); res.legs.push(a + '>' + b + (ok ? '' : ' STUCK'));
      if (!ok) break;
    }
    res.up = S.path([[E[0], -12, E[2]]]) && S.up();
    return res;
  });
  console.log('C nooks and loop', JSON.stringify(r));
  if (r.legs.some((l) => l.includes('STUCK')) || !r.up) fail('tour stuck');
  summary.push(['C. the three dead ends and the loop (no stops to fill)', report('tour', await legsOf())]);
  s = await page.evaluate(() => { const S = window.__sb; return { minAir: +S.minAir.toFixed(1), floats: S.floats, bad: S.bad, notes: S.notes, cam: S.cam, outfit: window.__dive.P.outfit, outfitBad: S.outfitBad }; });
  console.log('B+C stats', JSON.stringify(s));
  if (s.minAir <= 0 || s.floats || s.bad || s.outfitBad) fail('shallow way / tour: air/float/rock ' + JSON.stringify(s));
  console.log('SUMMARY'); for (const [t, w] of summary) console.log('  ' + w.toFixed(1).padStart(5) + ' s  ' + t);
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  console.log('errors:', errs.length, errs.slice(0, 3).join(' | ')); if (errs.length) process.exitCode = 1;
  console.log(fails.length ? 'FAILS ' + fails.length : 'ALL PASS');
};
