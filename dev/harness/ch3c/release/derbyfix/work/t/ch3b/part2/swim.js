// Exit criterion (swimmable): on the snorkel, every place the story will use is reachable from the surface above it
// within one breath (<= 6 m, no low-air warning); the Wet Barn's air pocket breathes; pearl shells go into
// saved.watervilleShellIds; each of the nine creatures can be caught (the turtle tagged: counted, no points, no weight,
// it swims on); squid gives bait; the journal has Waterville's part with its three sections.
// node harness.js ch3b/part2/swim.js --mobile
const L = require('./lib.js');
module.exports = async (page, h) => {
  const tag = process.argv.includes('--mobile') ? 'm-' : '';
  await L.gotoWV(page, h);
  await page.waitForTimeout(600);
  await L.startDive(page, 'snorkel');
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  const info = await page.evaluate(() => ({ outfit: window.__dive.P.outfit, air: window.__dive.P.air, chapter: window.__dive.story.chapter }));
  L.check('a snorkel dive on Waterville (chapter three)', info.outfit === 'snorkel' && info.chapter === 3, JSON.stringify(info));

  // ---- 1. the story's places, from the surface straight above, on one breath ----
  const spots = await page.evaluate(() => {
    const L = window.__dive.world.landmarks, out = [];
    const fy = (x, z) => -window.__dive.world.floorDepth(x, z);
    for (const c of L.corrals) out.push(['corral ' + c.id, c.x, fy(c.x, c.z) + 0.9, c.z]);
    for (const w of L.weeds) out.push(['weed ' + w.id, w.x, fy(w.x, w.z) + 1, w.z]);
    for (const f of L.flats) out.push(['flat ' + f.id, f.x, fy(f.x, f.z) + 1, f.z]);
    for (const s of L.snailSpots) out.push(['snail ' + s.id, s.x, s.y + 0.7, s.z]);
    for (const p of L.pools) out.push(['pool', p.x, fy(p.x, p.z) + 0.8, p.z]);
    out.push(['barn stall', L.wetBarn.stall.x, L.wetBarn.stall.y, L.wetBarn.stall.z]);
    out.push(['barn door', L.wetBarn.door.x, L.wetBarn.door.y, L.wetBarn.door.z]);
    out.push(['derby arch', L.derby.arch.x, -2, L.derby.arch.z]);
    out.push(['saddle porch (from below)', L.saddleKey.porch.x, -1, L.saddleKey.porch.z - 4]);
    out.push(['pier board (from below)', L.pier.board.x, -1, L.pier.board.z + 2]);
    return out;
  });
  for (const [name, x, y, z] of spots) {
    const r = await page.evaluate(([x, y, z]) => {
      const d = window.__dive, P = d.P, T = d.TUNE, cruise = T.CRUISE.snorkel;
      d.input.state.enabled = false;
      // breathe at the surface over the spot (outside the barn: its door, for the barn's own spots)
      const inBarn = d.world.surfaceAt({ x, y, z }) < 0;
      const sx = inBarn ? d.world.landmarks.wetBarn.door.x - 2 : x, sz = inBarn ? d.world.landmarks.wetBarn.door.z : z;
      for (let i = 0; i < 90; i++) { P.pos.set(sx, -0.4, sz); P.vel.set(0, 0, 0); d.step(1 / 30); }
      const full = P.air;
      let minAir = P.air, warn = false, deepest = 0, i = 0;
      const legs = [[sx, -0.4, sz], ...(inBarn ? [[sx, y, sz]] : []), [x, y, z]];
      const go = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil((len / cruise) * 30)); for (let k = 1; k <= n; k++) { const t = k / n; P.pos.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); P.vel.set(0, 0, 0); d.step(1 / 30); minAir = Math.min(minAir, P.air); deepest = Math.max(deepest, -P.pos.y); warn = warn || (P.air < 6 && -P.pos.y >= 1); } };
      for (let k = 0; k < legs.length - 1; k++) go(legs[k], legs[k + 1]);
      const there = P.pos.clone(), err = Math.hypot(there.x - x, there.z - z);
      for (i = 0; i < 150; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); minAir = Math.min(minAir, P.air); warn = warn || (P.air < 6 && -P.pos.y >= 1); }   // five seconds there
      const back = [...legs].reverse(); back[0] = [P.pos.x, P.pos.y, P.pos.z];
      for (let k = 0; k < back.length - 1; k++) go(back[k], back[k + 1]);
      return { full: +full.toFixed(1), minAir: +minAir.toFixed(1), warn, deepest: +deepest.toFixed(2), err: +err.toFixed(2), depth: +(-there.y).toFixed(2) };
    }, [x, y, z]);
    L.check(`${name}: on one breath (<= 6 m, no low-air warning)`, r.deepest <= 6.05 && !r.warn && r.minAir >= 6 && r.err < 1.5, JSON.stringify(r));
  }

  // ---- 2. the Wet Barn's air pocket: under the roof, in its pocket, the air comes back ----
  const pocket = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = d.world.landmarks.wetBarn;
    P.air = 8;
    for (let i = 0; i < 120; i++) { P.pos.set(B.x, B.pocket.y + 0.1, B.z); P.vel.set(0, 0.3, 0); d.step(1 / 30); }
    return { air: +P.air.toFixed(1), y: +P.pos.y.toFixed(2), surf: d.world.surfaceAt(P.pos), roof: d.world.solids.dist(B.x, -1.5, B.z) < 0 };
  });
  L.check('the Wet Barn: its pocket fills your air, under a solid roof', pocket.air >= 29 && pocket.surf === -2.5 && pocket.roof && pocket.y < -1.5, JSON.stringify(pocket));

  // ---- 3. pearl shells: into Waterville's own list ----
  const sh = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world;
    const list = w.shells.slice(0, 3);
    const got = [];
    for (const s of list) {
      for (let i = 0; i < 40; i++) { P.pos.set(s.home.x, s.home.y + 0.5, s.home.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
      got.push(s.id ?? w.shells.indexOf(s));
    }
    const saved = JSON.parse(localStorage.getItem('deep-breath-v1'));
    return { got, taken: w.shellSystem.takenIds(), saved: saved.watervilleShellIds, shellIds: saved.shellIds, rime: saved.rimeShellIds, shells: d.G.shells };
  });
  L.check('three shells taken, saved under watervilleShellIds', Array.isArray(sh.saved) && sh.got.every((i) => sh.saved.includes(i)) && JSON.stringify(sh.saved) === JSON.stringify(sh.taken) && sh.shells >= 3 && sh.shellIds === undefined && sh.rime === undefined, JSON.stringify(sh));

  // ---- 4. every creature: catch it (the turtle: tag it three times) ----
  const ids = await page.evaluate(() => window.__dive.SPECIES.map((s) => s.id));
  L.check('nine creatures on Waterville, their ids unique across every map', ids.length === 9 && await page.evaluate(() => { const a = window.__dive.ALL_SPECIES.map((s) => s.id); return new Set(a).size === a.length; }), ids.join(','));
  for (const id of ids) {
    const r = await page.evaluate((id) => {
      const d = window.__dive, P = d.P, G = d.G, st = d.input.state, sp = d.SPECIES.find((s) => s.id === id);
      const V = P.pos.constructor, w = d.world;
      // somewhere open at the right depth, near the corral #1 (sand, a few metres down)
      const x = -20, z = -100, fd = w.floorDepth(x, z), depth = sp.place === 'skim' ? 1 : Math.min(fd - 1.2, Math.max(2, sp.band[0] + 0.5));
      const before = { n: G.counts[id], score: G.score, rec: G.records[id], bait: G.bait };
      const f = d.fish.spawnAt(id, x, depth, z);
      let tries = 0;
      for (; tries < 24 && G.counts[id] === before.n; tries++) {
        if (f.dead) break;
        const dir = new V().subVectors(f.pos, P.pos);
        for (let k = 0; k < 4; k++) {
          f.camo = 0; f.reveal = 1;
          dir.set(Math.sin(tries * 0.7), 0, Math.cos(tries * 0.7));
          P.pos.copy(f.pos).addScaledVector(dir, -2.6); P.vel.set(0, 0, 0); P.air = 30; P.cool = 0; P.stunT = 0; P.inkT = 0;
          P.yaw = Math.atan2(dir.x, dir.z); P.pitch = 0;
          d.step(1 / 60);
        }
        st.a.pressed = true; st.a.down = false; st.a.released = true;
        for (let k = 0; k < 40 && G.counts[id] === before.n; k++) { f.camo = 0; d.step(1 / 60); st.a.pressed = false; st.a.released = false; }
        for (let k = 0; k < 30; k++) { if (f.immune > 0 && f.immune < 1) f.immune = 0; d.step(1 / 60); }
      }
      const saved = JSON.parse(localStorage.getItem('deep-breath-v1'));
      return { id, tries, n: G.counts[id] - before.n, dScore: G.score - before.score, rec: G.records[id], bait: G.bait - before.bait, alive: !f.dead, savedN: saved.counts[id], first: G.firstDepth[id], tagOnly: !!sp.tagOnly };
    }, id);
    if (r.tagOnly) L.check(`${id}: tagged three times, counted, no points, no weight, swims on`, r.n === 1 && r.dScore === 0 && r.rec === 0 && r.alive && r.savedN === 1, JSON.stringify(r));
    else L.check(`${id}: caught`, r.n === 1 && r.dScore > 0 && r.rec > 0 && r.savedN >= 1, JSON.stringify(r));
    if (id === 'wvsquid') L.check('the Sunset Squid gives a bait', r.bait === 1, JSON.stringify(r));
  }

  // ---- 5. the journal: Waterville's part, three sections and Squid; the turtle's page says Tagged ----
  await page.evaluate(() => document.getElementById('menu').click());
  await page.waitForTimeout(500);
  const j = await page.evaluate(() => ({
    maps: [...document.querySelectorAll('#jmaps .jmap')].map((b) => b.dataset.jmap + (b.classList.contains('on') ? '*' : '')),
    tabs: [...document.querySelectorAll('#jtabs .jtab')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()),
    count: document.getElementById('jcount').textContent,
    cards: [...document.querySelectorAll('#jgrid .jcard')].map((c) => c.dataset.id + ':' + [...c.classList].filter((k) => k.startsWith('z-')).join('')),
  }));
  L.check('journal: three maps, Waterville open', j.maps.join() === 'reef,rime,waterville*', JSON.stringify(j.maps));
  L.check('journal: Waterville\'s sections', /Sunny shallows/.test(j.tabs.join()) && /Ranch reef/.test(j.tabs.join()) && /Blue edge/.test(j.tabs.join()) && /Squid/.test(j.tabs.join()), JSON.stringify(j.tabs));
  L.check('journal: nine of nine found', j.count === '9 of 9 found' && j.cards.length === 9 && j.cards.every((c) => /z-(shallows|ranch|blue)$/.test(c)), JSON.stringify(j));
  await page.screenshot({ path: `${__dirname}/shots/swim-${tag}journal.png` });
  await page.evaluate(() => document.querySelector('#jgrid .jcard[data-id=turtle]').click());
  await page.waitForTimeout(500);
  const tp = await page.evaluate(() => document.getElementById('jdetail').innerText.replace(/\s+/g, ' '));
  L.check('the turtle\'s page: tagged, not weighed, no points', /tagged/i.test(tp) && /and swam on/i.test(tp) && !/points each/i.test(tp) && !/record/i.test(tp) && !/ g\b/.test(tp), tp.slice(0, 200));
  await page.screenshot({ path: `${__dirname}/shots/swim-${tag}turtle-page.png` });
  L.summary(h);
};
