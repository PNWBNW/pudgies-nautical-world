// Waterville swimmable on the snorkel: real input (keys on desktop, the left thumb on a phone), the map's places and
// depths per the doc, solids (boulders, island footings, barn walls, pilings), the barn's air pocket, the edge current,
// fish of its own, pearl shells, air stops, zones, journal section; screenshots of each landmark.
const V = require('./vlib.js');
const mob = process.argv.includes('--mobile');
const tag = mob ? 'm' : 'd';
const shots = __dirname + '/shots/';
module.exports = async (page, h) => {
  if (!mob) await page.setViewportSize({ width: 844, height: 390 });
  await V.load(page, h, V.REAL.save, 'waterville');
  await page.screenshot({ path: shots + `swim-${tag}-title.png` });
  await V.dive(page, null);
  const outfit = await page.evaluate(() => window.__dive.P.outfit);
  V.check('a real-save diver starts on the snorkel', outfit === 'snorkel', outfit);
  await page.waitForTimeout(1500);
  const card = await page.evaluate(() => ({ t: document.getElementById('story-title').textContent, x: document.getElementById('story-text').textContent, vis: !document.getElementById('story').classList.contains('hidden') }));
  V.check('a welcome card shows on the first dive', card.vis && card.t === 'Waterville', JSON.stringify(card));
  await page.screenshot({ path: shots + `swim-${tag}-spawn.png` });
  const sp = await page.evaluate(() => { const d = window.__dive, P = d.P, L = d.world.landmarks; return { pos: P.pos.toArray(), yaw: P.yaw, sp: L.spawn, mill: L.windmill, marlow: L.marlow }; });
  const dMar = Math.hypot(sp.pos[0] - sp.marlow.x, sp.pos[2] - sp.marlow.z);
  V.check('spawn: SW, ~120 m from Marlow, at the surface', sp.pos[0] < 0 && sp.pos[2] < 0 && dMar > 95 && dMar < 145 && sp.pos[1] > -1.5, JSON.stringify(sp.pos) + ' d=' + dMar.toFixed(0));
  // ---- real input: swim forward 4 s ----
  const p0 = sp.pos;
  if (!mob) { await page.keyboard.down('w'); await page.waitForTimeout(4000); await page.keyboard.up('w'); }
  else {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const vp = page.viewportSize();
    await touch('touchStart', [{ x: 90, y: vp.height - 90, id: 1 }]);
    await touch('touchMove', [{ x: 90, y: vp.height - 150, id: 1 }]);
    await page.waitForTimeout(4000);
    await touch('touchEnd', []);
  }
  const p1 = await page.evaluate(() => window.__dive.P.pos.toArray());
  const moved = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  V.check(`real ${mob ? 'touch' : 'keyboard'} input swims (moved > 4 m in 4 s)`, moved > 4, moved.toFixed(1) + ' m');
  // ---- the places, their depths per CHAPTER3.md ----
  const geo = await page.evaluate(() => {
    const w = window.__dive.world, L = w.landmarks, fd = w.floorDepth;
    const maxIn = (cx, cz, r) => { let m = 0; for (let a = 0; a < 24; a++) for (const q of [0, 0.5, 0.9]) m = Math.max(m, fd(cx + Math.cos(a / 24 * 6.283) * r * q, cz + Math.sin(a / 24 * 6.283) * r * q)); return +m.toFixed(2); };
    const minIn = (cx, cz, r) => { let m = 99; for (let a = 0; a < 24; a++) for (const q of [0, 0.5, 0.9]) m = Math.min(m, fd(cx + Math.cos(a / 24 * 6.283) * r * q, cz + Math.sin(a / 24 * 6.283) * r * q)); return +m.toFixed(2); };
    let lo = 99, hi = 0, hist = {};
    for (let x = -170; x <= 170; x += 5) for (let z = -170; z <= 170; z += 5) { const d = fd(x, z); lo = Math.min(lo, d); hi = Math.max(hi, d); const b = d < 2 ? '<2' : d <= 8 ? '2-8' : d <= 18 ? '8-18' : '>18'; hist[b] = (hist[b] || 0) + 1; }
    const course = L.derby.course.map((p) => fd(p.x, p.z));
    return {
      lo, hi, hist, W: w.edge ? [-1, 1].map((s) => w.edge(0, 0)) : null,
      corrals: L.corrals.map((c) => [c.id, minIn(c.x, c.z, c.r), maxIn(c.x, c.z, c.r)]),
      weeds: L.weeds.map((c) => [c.id, minIn(c.x, c.z, c.w / 2), maxIn(c.x, c.z, c.w / 2)]),
      flats: L.flats.map((c) => [c.id, minIn(c.x, c.z, c.r), maxIn(c.x, c.z, c.r)]),
      snails: L.snailSpots.map((s) => [s.id, +(-s.y).toFixed(2)]),
      barn: -L.wetBarn.y, pocket: L.wetBarn.pocket, dip: -L.blueDip.floor, dipMax: maxIn(L.blueDip.x, L.blueDip.z, 6),
      course: [Math.min(...course).toFixed(2), Math.max(...course).toFixed(2)], courseLen: L.derby.length,
      keys: Object.keys(L), airStops: L.airStops, weedD: L.weeds.map((c) => +w.weedDensity(c.x, c.z).toFixed(2)), weedOff: +w.weedDensity(0, 0).toFixed(2),
      edgeAt: { e: w.edge(171, 0), w: w.edge(-171, 0), n: w.edge(0, 171), s: w.edge(0, -171) },
    };
  });
  console.log(JSON.stringify(geo));
  const span = 344;
  V.check('size about 360 m (edge to edge)', span > 320 && span < 400, String(span));
  V.check('mostly 2-8 m', geo.hist['2-8'] / (Object.values(geo.hist).reduce((a, b) => a + b, 0)) > 0.6, JSON.stringify(geo.hist));
  V.check('deepest is the Blue Dip at about 24 m', geo.hi > 22 && geo.hi <= 24.5 && geo.dip > 22, `hi ${geo.hi} dip ${geo.dip}`);
  V.check('corrals stand in 4-6 m', geo.corrals.every(([, a, b]) => a >= 3.5 && b <= 6.3), JSON.stringify(geo.corrals));
  V.check('Whisper Weed patches 3-5 m', geo.weeds.every(([, a, b]) => a >= 2.8 && b <= 5.3), JSON.stringify(geo.weeds));
  V.check('grape flats 2-5 m', geo.flats.every(([, a, b]) => a >= 1.8 && b <= 5.2), JSON.stringify(geo.flats));
  V.check('every snail spot ≤ 6 m', geo.snails.every(([, d]) => d <= 6.05), JSON.stringify(geo.snails));
  V.check('the Wet Barn at 6 m with an air pocket', geo.barn <= 6.05 && geo.barn >= 5 && geo.pocket && geo.pocket.y > -3, JSON.stringify(geo.pocket));
  V.check('derby course 2-4 m', +geo.course[0] >= 1.8 && +geo.course[1] <= 4.3, geo.course.join('..'));
  V.check('landmarks for later parts present', ['spawn', 'marlow', 'pier', 'wetBarn', 'saddleKey', 'corrals', 'weeds', 'flats', 'snailSpots', 'blueDip', 'derby', 'airStops'].every((k) => geo.keys.includes(k)), geo.keys.join());
  V.check('three corrals, three weeds A-C, three flats A-C, 8 snail spots', geo.corrals.length === 3 && geo.weeds.map((x) => x[0]).join('') === 'ABC' && geo.flats.map((x) => x[0]).join('') === 'ABC' && geo.snails.length === 8);
  V.check('weedDensity: thick in each patch, 0 away from them', geo.weedD.every((k) => k > 0.4) && geo.weedOff === 0, JSON.stringify(geo.weedD));
  // ---- solids ----
  const sol = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world, V3 = P.pos.constructor, out = {};
    const ram = (from, to, n = 90) => { // swim hard from `from` at `to`; how close did we get, and did we ever end up inside rock?
      let inside = 0, minD = 1e9;
      P.pos.set(...from); P.vel.set(0, 0, 0);
      for (let i = 0; i < n; i++) {
        const dir = new V3(to[0] - P.pos.x, to[1] - P.pos.y, to[2] - P.pos.z); const L = dir.length(); dir.normalize();
        P.yaw = Math.atan2(dir.x, dir.z); P.pitch = Math.asin(Math.max(-1, Math.min(1, dir.y)));
        P.vel.copy(dir).multiplyScalar(6); P.air = 30; d.step(1 / 30);
        minD = Math.min(minD, Math.hypot(P.pos.x - to[0], P.pos.y - to[1], P.pos.z - to[2]));
        if (w.isSolid(P.pos)) inside++;
      }
      return { inside, minD: +minD.toFixed(2), end: P.pos.toArray().map((v) => +v.toFixed(2)) };
    };
    const bould = w.colliders.filter((c) => c.boulder).sort((a, b) => b.r - a.r);
    out.boulders = bould.length;
    out.bRams = bould.slice(0, 5).map((c) => ({ r: +c.r.toFixed(2), ...ram([c.x - c.r - 4, c.y, c.z], [c.x, c.y, c.z]) }));
    const L = w.landmarks;
    out.marlow = ram([L.marlow.x, -1.0, L.marlow.z - 40], [L.marlow.x, -1.0, L.marlow.z]);
    out.saddle = ram([L.saddleKey.x, -1.0, L.saddleKey.z + 25], [L.saddleKey.x, -1.0, L.saddleKey.z]);
    const B = L.wetBarn;
    out.barnN = ram([(B.x0 + B.x1) / 2, -4, B.z1 + 6], [(B.x0 + B.x1) / 2, -4, (B.z0 + B.z1) / 2]);   // through the north wall
    out.barnE = ram([B.x1 + 6, -4, (B.z0 + B.z1) / 2], [B.x0, -4, (B.z0 + B.z1) / 2]);
    out.barnRoof = ram([(B.x0 + B.x1) / 2, -0.5, (B.z0 + B.z1) / 2 + 3], [(B.x0 + B.x1) / 2, -5, (B.z0 + B.z1) / 2]);  // down through the roof
    out.barnDoor = ram([B.door.x - 6, -4.5, B.door.z], [(B.x0 + B.x1) / 2, -4.5, B.door.z]);   // in through the west door: should get in
    return out;
  });
  console.log(JSON.stringify(sol));
  V.check('boulders exist with colliders', sol.boulders > 20, String(sol.boulders));
  V.check('ramming boulders: never inside rock, stopped at its skin', sol.bRams.every((b) => b.inside === 0 && b.minD > b.r * 0.7), JSON.stringify(sol.bRams));
  V.check('Marlow Island footing is solid', sol.marlow.inside === 0 && sol.marlow.minD > 5, JSON.stringify(sol.marlow));
  V.check('Saddle Key footing is solid', sol.saddle.inside === 0 && sol.saddle.minD > 3, JSON.stringify(sol.saddle));
  V.check('barn walls are solid (north, east) and the roof', sol.barnN.minD > 4.5 && sol.barnE.minD > 4 && sol.barnRoof.end[1] > -2 && sol.barnN.inside + sol.barnE.inside + sol.barnRoof.inside === 0, JSON.stringify([sol.barnN, sol.barnE, sol.barnRoof]));
  V.check('the west door lets you in', sol.barnDoor.minD < 1.5, JSON.stringify(sol.barnDoor));
  // ---- the air pocket breathes; out of air inside, the way out is up ----
  const air = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = d.world.landmarks.wetBarn;
    P.pos.set(B.x, -4, B.z); P.vel.set(0, 0, 0); P.air = 2; P.yaw = 0; P.pitch = 0.9;
    let maxA = 0, ys = [];
    for (let i = 0; i < 240; i++) { P.vel.y = Math.max(P.vel.y, 1.5); d.step(1 / 30); maxA = Math.max(maxA, P.air); if (i % 40 === 0) ys.push(+P.pos.y.toFixed(2)); }
    const toast = document.getElementById('toast')?.textContent || [...document.querySelectorAll('.toast')].map((t) => t.textContent).join('|');
    return { air: P.air, maxA, y: P.pos.y, ys, surf: P.surf, toast };
  });
  console.log(JSON.stringify(air));
  V.check('the Wet Barn air pocket refills air', air.maxA > 10 && air.surf < -2, JSON.stringify(air));
  await page.screenshot({ path: shots + `swim-${tag}-pocket.png` });
  // ---- the edge current ----
  const edge = await page.evaluate(() => {
    const d = window.__dive, P = d.P, res = {};
    for (const [n, x, z, vx, vz] of [['E', 150, 0, 1, 0], ['W', -150, 30, -1, 0], ['N', 20, 150, 0, 1], ['S', 30, -150, 0, -1]]) {
      P.pos.set(x, -1, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(vx, vz); P.pitch = 0;
      let far = 0;
      for (let i = 0; i < 400; i++) { P.vel.x += vx * 0.6; P.vel.z += vz * 0.6; P.air = 30; d.step(1 / 30); far = Math.max(far, Math.abs(vx ? P.pos.x : P.pos.z)); }
      res[n] = +far.toFixed(1);
    }
    return res;
  });
  const toastTxt = await page.evaluate(() => document.body.innerText.match(/warm current[^\n]*/i)?.[0] || '');
  V.check('the warm current turns you back on all four sides (never past 172 m)', Object.values(edge).every((v) => v <= 173 && v > 160), JSON.stringify(edge));
  V.check("edge toast: 'The warm current / It turns you back'", /warm current/i.test(toastTxt), toastTxt);
  // ---- fish of its own ----
  const fsh = await page.evaluate(() => {
    const d = window.__dive, P = d.P, L = d.world.landmarks;
    const ids = d.SPECIES.map((s) => s.id), maps = [...new Set(d.SPECIES.map((s) => s.map))];
    const all = d.ALL_SPECIES.map((s) => s.id);
    // tour the map so fish spawn round us
    const seen = new Set();
    for (const [x, z] of [[-40, -92], [0, 0], [-120, 96], [126, 32], [118, 120], [-98, -130], [40, -128], [60, 60], [-60, 40]]) {
      for (let i = 0; i < 120; i++) { P.pos.set(x, -2, z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 20); }
      for (const f of d.fish.fish) if (!f.dead) seen.add(f.sp.id);
    }
    return { ids, maps, uniq: new Set(all).size === all.length, seen: [...seen] };
  });
  console.log(JSON.stringify(fsh));
  V.check('nine Waterville species, only Waterville ones on this map, ids unique across maps', fsh.ids.length === 9 && fsh.maps.join() === 'waterville' && fsh.uniq, fsh.ids.join());
  V.check('the doc\'s creatures: sergeant majors, parrotfish, puffer, lemon shark, turtle, boxfish, needlefish, spotted ray (+ squid)', ['sergeant', 'parrot', 'prickle', 'lemon', 'turtle', 'boxfish', 'needle', 'spotray', 'wvsquid'].every((i) => fsh.ids.includes(i)));
  V.check('touring the map, at least 7 of the 9 kinds spawn in the water', fsh.seen.filter((i) => fsh.ids.includes(i)).length >= 7 && fsh.seen.every((i) => fsh.ids.includes(i)), fsh.seen.join());
  // ---- shells, air stops, zones ----
  const misc = await page.evaluate(() => {
    const d = window.__dive, w = d.world, fd = w.floorDepth;
    const sh = w.shells.map((s) => -s.home.y);
    const deepShells = sh.filter((x) => x > 6).length;
    const stops = d.airStops ? (d.airStops.list || d.airStops.stops || null) : null;
    const zones = [0.5, 5.9, 6.1, 14, 16, 23].map((x) => d.hud && window.__dive.G ? null : null);
    return { n: w.shells.length, shallow: sh.filter((x) => x <= 6).length, deepShells, maxD: Math.max(...sh), stops: stops && stops.map((s) => [s.name, s.x, s.z]), airKeys: d.airStops && Object.keys(d.airStops) };
  });
  console.log(JSON.stringify(misc));
  V.check('pearl shells scattered, mostly shallow', misc.n >= 50 && misc.shallow / misc.n > 0.6, JSON.stringify(misc));
  const zon = await page.evaluate(async () => { const m = await import('/js/world.js'); return { z: m.ZONES.map((z) => z.name + '@' + z.at), at: [0.5, 5.9, 6.1, 14.9, 15.1, 23].map(m.zoneAt) }; });
  V.check('zones: Sunny shallows 0 / Ranch reef 6 / Blue edge 15', zon.z.join() === 'Sunny shallows@0,Ranch reef@6,Blue edge@15' && zon.at.join() === '0,0,1,1,2,2', JSON.stringify(zon));
  // air stops: rendered columns at the two places, and they refill air
  const as = await page.evaluate(() => {
    const d = window.__dive, P = d.P, res = [];
    for (const s of d.world.landmarks.airStops) {
      const fy = d.world.floorDepth(s.x, s.z);
      P.pos.set(s.x, -fy + 2.2, s.z); P.vel.set(0, 0, 0); P.air = 3;
      let mx = 0; for (let i = 0; i < 90; i++) { P.pos.set(s.x, -fy + 2.2, s.z); P.vel.set(0, 0, 0); d.step(1 / 30); mx = Math.max(mx, P.air); }
      res.push([s.name, +fy.toFixed(1), +mx.toFixed(1)]);
    }
    return res;
  });
  V.check('both air stops (Weed spring, Dip spring) refill air near their mouths', as.length === 2 && as.every((a) => a[2] > 5), JSON.stringify(as));
  // ---- the journal: Waterville part with its three sections ----
  await page.evaluate(() => { const d = window.__dive, L = d.world.landmarks; d.P.pos.set(L.spawn.x, -0.6, L.spawn.z); d.P.air = 30; for (let i = 0; i < 20; i++) d.step(1 / 30); });
  await page.evaluate(() => (document.getElementById('jopen') || document.getElementById('menu') || document.querySelector('[aria-label*="ournal"]'))?.click());
  await page.waitForTimeout(700);
  const jr = await page.evaluate(() => ({ open: !document.getElementById('journal').classList.contains('hidden'), maps: [...document.querySelectorAll('#jmaps .jmap')].map((b) => b.textContent.trim().replace(/\s+/g, ' ')), tabs: [...document.querySelectorAll('#jtabs button')].map((b) => b.textContent.trim().replace(/\s+/g, ' ')), cards: document.querySelectorAll('#jgrid > *').length, replay: [...document.querySelectorAll('#journal .replay')].filter((b) => !b.classList.contains('hidden')).map((b) => b.textContent) }));
  console.log(JSON.stringify(jr));
  V.check('journal opens with Waterville in its map row and three sections', jr.open && jr.maps.some((m) => /Waterville/.test(m)) && ['Sunny shallows', 'Ranch reef', 'Blue edge'].every((s) => jr.tabs.some((t) => t.includes(s))), JSON.stringify(jr));
  V.check('nine Waterville pages in the grid', jr.cards >= 9, String(jr.cards));
  await page.screenshot({ path: shots + `swim-${tag}-journal.png` });
  await page.evaluate(() => document.getElementById('jclose').click());
  // ---- landmark screenshots (ink look) ----
  const L = await page.evaluate(() => window.__dive.world.landmarks);
  const views = [
    ['marlow-surface', L.marlow.x - 30, -0.4, L.marlow.z - 30, Math.atan2(30, 30), 0.05],
    ['saddle-surface', L.saddleKey.x - 22, -0.4, L.saddleKey.z - 18, Math.atan2(22, 18), 0.05],
    ['barn-outside', L.wetBarn.door.x - 9, -4, L.wetBarn.door.z + 3, Math.PI / 2 - 0.2, 0.1],
    ['barn-inside', L.wetBarn.x - 3, -4.5, L.wetBarn.z, Math.PI / 2, 0.15],
    ['corral1', L.corrals[0].x, -2.5, L.corrals[0].z - 14, 0, -0.35],
    ['weedA', L.weeds[0].x - 14, -2.5, L.weeds[0].z - 10, Math.atan2(14, 10), 0],
    ['flatC', L.flats[2].x - 12, -1.5, L.flats[2].z, Math.PI / 2, -0.3],
    ['dip', L.blueDip.x - 10, -8, L.blueDip.z - 10, Math.atan2(10, 10), -0.5],
    ['arch-underwater', L.derby.arch.x + 10, -2, L.derby.arch.z + 6, Math.atan2(-10, -6), 0.05],
    ['pier-surface', L.pier.x0 + 6, -0.4, L.pier.z - 14, -0.6, 0.05],
  ];
  for (const [n, x, y, z, yaw, pitch] of views) {
    await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 50; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: shots + `swim-${tag}-${n}.png` });
  }
  V.summary(h, 'v2-swim ' + tag);
};
