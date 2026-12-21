// The Waterville map, checked against the design doc (CHAPTER3.md "The Waterville map") by measuring the world:
// size, depths, every place, the zones, the fish, the shells, the air (pocket, springs), solid things, the edge, the
// snorkel; then a tour of screenshots for the eye.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.open(page, h, V.REAL, 'waterville');
  await V.dive(page, 'snorkel');
  const M = await page.evaluate(async () => {
    const d = window.__dive, w = d.world, L = w.landmarks, W = await import('/js/world.js');
    const fd = (x, z) => w.floorDepth(x, z);
    const o = { map: d.mapId, keys: Object.keys(L), WORLD: W.WORLD, zones: W.ZONES.map((z) => z.name + '@' + z.at), zoneAt: [1, 5, 6.5, 10, 15, 20].map((x) => W.zoneAt(x)) };
    // the swimmable square and its depths
    const e = W.WORLD; o.size = [e.east - e.west, e.north - e.south];
    let n = 0, in28 = 0, lag = 0, lag28 = 0, max = 0, deepLag = 0;
    for (let x = e.west + 2; x < e.east; x += 4) for (let z = e.south + 2; z < e.north; z += 4) {
      const dd = fd(x, z); n++; if (dd >= 2 && dd <= 8) in28++; max = Math.max(max, dd);
      const inner = Math.max(Math.abs(x), Math.abs(z)) < 130 && Math.hypot(x - L.blueDip.x, z - L.blueDip.z) > L.blueDip.r * 1.7;
      if (inner) { lag++; if (dd >= 1 && dd <= 8) lag28++; deepLag = Math.max(deepLag, dd); }
    }
    o.depth = { all28: +(in28 / n).toFixed(2), lagoon1to8: +(lag28 / lag).toFixed(2), lagoonMax: +deepLag.toFixed(1), max: +max.toFixed(1), edge: [fd(160, 0), fd(-160, 40), fd(0, 160), fd(20, -160)].map((v) => +v.toFixed(1)), dip: +fd(L.blueDip.x, L.blueDip.z).toFixed(1) };
    // the derby lagoon along the course
    const cd = L.derby.course.map((p) => fd(p.x, p.z));
    o.course = { n: L.derby.course.length, len: L.derby.length, min: +Math.min(...cd).toFixed(1), max: +Math.max(...cd).toFixed(1), buoys: L.derby.buoys.length, arch: L.derby.arch };
    // story places all <= 6 m
    const story = { pier: [L.pier.x, L.pier.z], barnFloor: [L.wetBarn.x, L.wetBarn.z], saddleKey: [L.saddleKey.x + L.saddleKey.r + 3, L.saddleKey.z],
      ...Object.fromEntries(L.corrals.map((c) => ['corral' + c.id, [c.x, c.z]])), ...Object.fromEntries(L.weeds.map((c) => ['weed' + c.id, [c.x, c.z]])), ...Object.fromEntries(L.flats.map((c) => ['flat' + c.id, [c.x, c.z]])),
      ...Object.fromEntries(L.snailSpots.map((c) => ['snail' + c.id, [c.x, c.z]])) };
    o.story = Object.fromEntries(Object.entries(story).map(([k, [x, z]]) => [k, +fd(x, z).toFixed(2)]));
    // each flat and weed patch over its whole area: the range of depths (doc: flats 2 to 5 m, weed 3 to 5 m)
    const area = (c, r) => { let lo = 99, hi = 0; for (let a = 0; a < 6.283; a += 0.4) for (let q = 0; q <= 1; q += 0.25) { const v = fd(c.x + Math.cos(a) * r * q, c.z + Math.sin(a) * r * q); lo = Math.min(lo, v); hi = Math.max(hi, v); } return [+lo.toFixed(1), +hi.toFixed(1)]; };
    o.flatRange = L.flats.map((f) => [f.id, ...area(f, f.r)]); o.weedRange = L.weeds.map((q) => [q.id, ...area(q, Math.min(q.w, q.h) * 0.5)]);
    const ci = cd.indexOf(Math.max(...cd)); o.courseDeepAt = L.derby.course[ci]; o.courseOver4 = cd.filter((v) => v > 4.2).length;
    o.counts = { corrals: L.corrals.length, weeds: L.weeds.length, flats: L.flats.length, snails: L.snailSpots.length, airStops: L.airStops.length, pools: (L.pools || []).length };
    o.weed = L.weeds.map((q) => [+w.weedDensity(q.x, q.z).toFixed(2), +w.weedDensity(q.x + q.w * 2, q.z + q.h * 2).toFixed(2)]);
    o.kelpTops = (() => { const tops = w.kelpSpots.filter((k) => L.weeds.some((q) => Math.hypot(k.x - q.x, k.z - q.z) < q.w)); return { n: tops.length, nearTop: tops.filter((k) => k.top > -0.6).length }; })();
    o.places = { marlow: L.marlow, saddle: { x: L.saddleKey.x, z: L.saddleKey.z }, windmill: L.windmill, spawn: L.spawn, spawnToIslands: Math.round(Math.hypot(L.spawn.x - L.marlow.x, L.spawn.z - L.marlow.z)) };
    // the species of the map, and the shells
    o.species = d.SPECIES.map((s) => s.id);
    o.allUnique = new Set(d.ALL_SPECIES.map((s) => s.id)).size === d.ALL_SPECIES.length;
    o.shells = { n: w.shells.length, ids: new Set(w.shells.map((s) => s.id)).size, shallow: w.shells.filter((s) => -s.home.y < 7).length, values: w.shells.map((s) => s.value).reduce((a, v) => ((a[v] = (a[v] || 0) + 1), a), {}) };
    o.tris = w.triangles();
    return o;
  });
  console.log(JSON.stringify(M));
  V.check('Waterville is a map of its own', M.map === 'waterville');
  V.check('size about 360 m (300 to 400 m square)', M.size.every((s) => s >= 300 && s <= 400), JSON.stringify(M.size));
  V.check('zones Sunny shallows 0 / Ranch reef 6 / Blue edge 15', M.zones.join() === 'Sunny shallows@0,Ranch reef@6,Blue edge@15' && M.zoneAt.join() === '0,0,1,1,2,2', JSON.stringify([M.zones, M.zoneAt]));
  V.check('mostly 2 to 8 m (lagoon >= 85 % between 1 and 8 m)', M.depth.lagoon1to8 >= 0.85, JSON.stringify(M.depth));
  V.check('edge drops to about 15 to 18 m', M.depth.edge.every((v) => v >= 13 && v <= 19.5), JSON.stringify(M.depth.edge));
  V.check('the Blue Dip reaches about 24 m', M.depth.dip >= 22 && M.depth.dip <= 24.5, String(M.depth.dip));
  V.check('the derby lagoon 2 to 4 m along the course', M.course.min >= 1.5 && M.course.max <= 4.6, JSON.stringify(M.course));
  const deep = Object.entries(M.story).filter(([, v]) => v > 6.05);
  V.check('nothing the story needs is deeper than 6 m', deep.length === 0, JSON.stringify(deep) + ' ' + JSON.stringify(M.story));
  console.log('flats', JSON.stringify(M.flatRange), 'weeds', JSON.stringify(M.weedRange), 'course deepest at', JSON.stringify(M.courseDeepAt), 'points > 4.2 m', M.courseOver4);
  V.check('grape flats 2 to 5 m (each flat over its area, 1.5 to 5.5 allowed)', M.flatRange.every(([, lo, hi]) => lo >= 1.5 && hi <= 5.5), JSON.stringify(M.flatRange));
  V.check('Whisper Weed patches 3 to 5 m (2.5 to 5.5 allowed)', M.weedRange.every(([, lo, hi]) => lo >= 2.5 && hi <= 5.5), JSON.stringify(M.weedRange));
  V.check('three corrals, three weed patches, three flats, 8 snail spots, 2 air stops', M.counts.corrals === 3 && M.counts.weeds === 3 && M.counts.flats === 3 && M.counts.snails === 8 && M.counts.airStops === 2, JSON.stringify(M.counts));
  V.check('weed density baked: thick in each patch, 0 well outside', M.weed.every(([a, b]) => a > 0.4 && b === 0), JSON.stringify(M.weed));
  V.check('Whisper Weed fronds reach the surface', M.kelpTops.n > 100 && M.kelpTops.nearTop / M.kelpTops.n > 0.5, JSON.stringify(M.kelpTops));
  V.check('you arrive at the SW reef edge, ~120 m from the islands', M.places.spawn.x < 0 && M.places.spawn.z < M.places.marlow.z && M.places.spawnToIslands >= 90 && M.places.spawnToIslands <= 150, JSON.stringify(M.places));
  V.check('Marlow Island south of Saddle Key (mid-lagoon)', M.places.marlow.z < M.places.saddle.z && Math.abs(M.places.saddle.x) < 40, JSON.stringify(M.places));
  V.check('nine species of its own (8 + squid), ids unique on every map', M.species.length === 9 && M.allUnique, M.species.join());
  V.check('pearl shells with their own field: mostly shallow', M.shells.n >= 40 && M.shells.ids === M.shells.n && M.shells.shallow / M.shells.n > 0.6, JSON.stringify(M.shells));

  // ---- the air, on the snorkel ----
  const air = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world, B = w.landmarks.wetBarn, out = {};
    d.input.state.enabled = false;
    const hold = (x, y, z, n, a) => { if (a !== undefined) P.air = a; let min = 99; for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); d.step(1 / 30); min = Math.min(min, P.air); } return { air: +P.air.toFixed(1), min: +min.toFixed(1), surf: w.surfaceAt(P.pos), y: +P.pos.y.toFixed(2) }; };
    out.outfit = P.outfit;
    out.barnFloor = hold(B.x, -5.2, B.z, 90, 25);
    out.pocket = hold(B.pocket.x, -2.3, B.pocket.z, 90, 5);
    // let the diver float freely in the barn: does it go up through the roof?
    P.pos.set(B.x, -3, B.z); P.vel.set(0, 3, 0); P.air = 30;
    for (let i = 0; i < 90; i++) { P.vel.y = 3; d.step(1 / 30); }
    out.roofY = +P.pos.y.toFixed(2);
    for (const s of d.airStops.list || []) out['stop ' + s.name] = hold(s.x, s.y + 2, s.z, 90, 5);
    out.stops = (d.airStops.list || []).map((s) => s.name);
    out.openWater = hold(-80, -4, 60, 120, 30);
    out.surface = hold(-80, -0.3, 60, 60, 3);
    return out;
  });
  console.log(JSON.stringify(air));
  V.check('a snorkel dive', air.outfit === 'snorkel');
  V.check('at the Wet Barn floor (6 m) the breath runs down', air.barnFloor.air < 25, JSON.stringify(air.barnFloor));
  V.check('the Wet Barn air pocket fills the breath', air.pocket.air > 20 && air.pocket.surf === -2.5, JSON.stringify(air.pocket));
  V.check('the barn roof holds you under it', air.roofY < -1.5, String(air.roofY));
  V.check('two air stops: Weed spring and Dip spring', air.stops.join() === 'Weed spring,Dip spring', air.stops.join());
  for (const n of air.stops) V.check(`${n} fills the breath`, air['stop ' + n].air > 20, JSON.stringify(air['stop ' + n]));
  V.check('open water at 4 m uses breath; the surface fills it', air.openWater.air < 30 && air.surface.air > 20, JSON.stringify([air.openWater, air.surface]));

  // ---- solid things ----
  const sol = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world, B = w.landmarks.wetBarn, out = {};
    const tryAt = (x, y, z) => { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; for (let i = 0; i < 6; i++) d.step(1 / 30); return { moved: +Math.hypot(P.pos.x - x, P.pos.y - y, P.pos.z - z).toFixed(2), sd: +w.solidDist(P.pos).toFixed(2) }; };
    const bould = w.colliders.filter((c) => c.boulder).sort((a, b) => b.r - a.r);
    out.boulders = bould.length;
    out.boulder = bould.slice(0, 4).map((c) => ({ r: +c.r.toFixed(2), ...tryAt(c.x, c.y, c.z), inside: +w.solidDist({ x: c.x, y: c.y, z: c.z }).toFixed(2) }));
    out.barnWall = tryAt(B.x1 - 0.15, -4, B.z);          // in the east wall
    out.barnWallS = tryAt(B.x, -4, B.z0 + 0.15);
    out.marlow = tryAt(w.landmarks.marlow.x, -1.5, w.landmarks.marlow.z);
    out.saddle = tryAt(w.landmarks.saddleKey.x, -1.4, w.landmarks.saddleKey.z);
    // swim straight at the barn's north wall from outside: stopped at it
    P.pos.set(B.x, -4, B.z1 + 4); P.yaw = Math.PI; P.pitch = 0; P.vel.set(0, 0, 0);
    for (let i = 0; i < 120; i++) { P.vel.set(0, 0, -5); P.air = 30; d.step(1 / 30); }
    out.swimIntoWall = { z: +P.pos.z.toFixed(2), wall: B.z1 };
    // through the west door: in
    P.pos.set(B.x0 - 5, -4.5, -50); P.vel.set(0, 0, 0);
    for (let i = 0; i < 90; i++) { P.vel.set(4, 0, 0); P.air = 30; d.step(1 / 30); }
    out.throughDoor = { x: +P.pos.x.toFixed(2), x0: B.x0, inBarn: w.surfaceAt(P.pos) !== 0 };
    // a piling of the pier
    return out;
  });
  console.log(JSON.stringify(sol));
  V.check('boulders have colliders', sol.boulders >= 20, String(sol.boulders));
  V.check('a diver dropped into a boulder is pushed out', sol.boulder.every((b) => b.moved > 0.4 && b.sd > -0.05), JSON.stringify(sol.boulder));
  V.check('the barn walls are solid', sol.barnWall.moved > 0.2 && sol.barnWallS.moved > 0.2, JSON.stringify([sol.barnWall, sol.barnWallS]));
  V.check('the island footings are solid', sol.marlow.moved > 0.5 && sol.saddle.moved > 0.5, JSON.stringify([sol.marlow, sol.saddle]));
  V.check('swimming into the barn\'s north wall stops at it', sol.swimIntoWall.z > sol.swimIntoWall.wall - 0.1, JSON.stringify(sol.swimIntoWall));
  V.check('the west door lets you in', sol.throughDoor.inBarn && sol.throughDoor.x > sol.throughDoor.x0 + 1, JSON.stringify(sol.throughDoor));

  // ---- the edge: the warm current turns you back, on all four sides ----
  const edge = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world, out = {}, e = { E: [150, 0, Math.PI / 2], W: [-150, 0, -Math.PI / 2], N: [0, 150, 0], S: [40, -150, Math.PI] };
    for (const [k, [x, z, yaw]] of Object.entries(e)) {
      P.pos.set(x, -3, z); P.yaw = yaw; P.pitch = 0; P.vel.set(0, 0, 0);
      let far = 0;
      for (let i = 0; i < 400; i++) { d.input.state.moveY = 1; d.input.state.moveX = 0; P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); far = Math.max(far, Math.abs(k === 'E' || k === 'W' ? P.pos.x : P.pos.z)); }
      d.input.state.moveY = 0;
      out[k] = +far.toFixed(1);
    }
    out.toast = document.getElementById('toast')?.textContent || [...document.querySelectorAll('.toast')].map((t) => t.textContent).join('|');
    return out;
  });
  V.check('the warm current turns you back on all four sides (never past 172 m)', ['E', 'W', 'N', 'S'].every((k) => edge[k] <= 172.5), JSON.stringify(edge));
  V.check('its toast says so', /warm current/i.test(edge.toast), edge.toast);

  // ---- fish that live here turn up on their own ----
  const seen = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world, L = w.landmarks, seen = {};
    const spots = [[L.spawn.x, -2, L.spawn.z], [L.corrals[0].x, -3, L.corrals[0].z + 10], [L.flats[1].x, -1, L.flats[1].z], [L.weeds[0].x, -2, L.weeds[0].z], [-150, -12, 120], [140, -14, -40], [L.blueDip.x, -12, L.blueDip.z], [0, -1, 70], [60, -3, -90]];
    for (const [x, y, z] of spots) for (let i = 0; i < 600; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; P.yaw += 0.01; d.step(1 / 20); if (i % 20 === 0) for (const f of d.fish.fish) seen[f.sp.id] = (seen[f.sp.id] || 0) + 1; }
    return { seen, maps: [...new Set(d.fish.fish.map((f) => f.sp.map))] };
  });
  console.log(JSON.stringify(seen));
  const missing = M.species.filter((id) => !seen.seen[id]);
  V.check('every Waterville species turns up on its own while swimming round', missing.length === 0, 'missing ' + missing.join());
  V.check('no reef or Rime fish on Waterville', seen.maps.every((m) => m === 'waterville'), seen.maps.join());

  // ---- the tour, for the eye ----
  const tour = [
    ['spawn', null], ['barn-door', 'door'], ['barn-inside', 'inside'], ['corral1', 'corral'], ['weedA', 'weed'], ['flatB', 'flat'], ['dip', 'dip'], ['marlow-surface', 'marlow'], ['saddle-surface', 'saddle'], ['edge', 'edge'],
  ];
  for (const [name, k] of tour) {
    await page.evaluate((k) => {
      const d = window.__dive, P = d.P, L = d.world.landmarks, B = L.wetBarn;
      const at = { door: [B.x0 - 7, -4.2, -50, Math.PI / 2, 0.05], inside: [B.x0 + 1.5, -3.6, B.z, Math.PI / 2, -0.15], corral: [L.corrals[0].x, -2.2, L.corrals[0].z - 14, 0, -0.25],
        weed: [L.weeds[0].x - 16, -2, L.weeds[0].z - 8, 1.1, 0], flat: [L.flats[1].x - 12, -1.6, L.flats[1].z, Math.PI / 2, -0.3], dip: [L.blueDip.x - 18, -4, L.blueDip.z - 18, 0.78, -0.45],
        marlow: [-30, -0.3, -95, 0.7, 0.12], saddle: [-20, -0.3, 15, 0.6, 0.1], edge: [120, -6, -20, Math.PI / 2, -0.1] }[k] || [L.spawn.x, L.spawn.y, L.spawn.z, L.spawn.yaw, 0.05];
      d.input.state.enabled = false;
      for (let i = 0; i < 70; i++) { P.pos.set(at[0], at[1], at[2]); P.vel.set(0, 0, 0); P.yaw = at[3]; P.pitch = at[4]; P.air = 30; d.step(1 / 30); }
    }, k);
    await page.waitForTimeout(400);
    await page.screenshot({ path: V.SHOTS + `tour-${mobile ? 'm-' : ''}${name}.png` });
  }
  V.summary(h, 'v-map');
};
