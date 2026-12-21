// A Waterville dive (swim, shells, a catch, the turtle's tags, Main menu) keeps ch2, relics, story, completed, ch2clam,
// shellIds and rimeShellIds byte-identical; then a Rime Coast dive and a reef dive keep watervilleShellIds.
const V = require('./vlib.js');
const mob = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const R0 = V.richSave(), O = JSON.parse(R0);
  const KEEP = ['ch2', 'relics', 'story', 'completed', 'ch2clam', 'shellIds', 'rimeShellIds', 'score_unused'];
  const canon = (v) => JSON.stringify(v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);
  const same = (s, label, loose = []) => {
    for (const k of KEEP) if (k in O || k in s) V.check(`${label}: ${k} ${loose.includes(k) ? 'same content (key order as the live game writes it)' : 'byte-identical'}`, loose.includes(k) ? canon(s[k]) === canon(O[k]) : JSON.stringify(s[k]) === JSON.stringify(O[k]), JSON.stringify(s[k])?.slice(0, 120) + ' vs ' + JSON.stringify(O[k])?.slice(0, 120));
    const order = Object.keys(s).filter((k) => k in O), want = Object.keys(O).filter((k) => k in s);
    V.check(`${label}: old keys keep their order`, order.join() === want.join(), order.join());
    const oldSp = Object.keys(O.counts);
    V.check(`${label}: every old species' count/record/firstDepth/seen unchanged`, oldSp.every((id) => s.counts[id] === O.counts[id] && s.records[id] === O.records[id] && s.firstDepth[id] === O.firstDepth[id] && (s.seen[id] === O.seen[id] || (s.seen[id] === true && label !== 'after Waterville dive'))), JSON.stringify(oldSp.filter((id) => s.seen[id] !== O.seen[id])));   // (Main menu marks fresh pages seen, as the live game does)
  };
  await V.load(page, h, R0, 'waterville');
  V.check('loaded on Waterville', (await page.evaluate(() => window.__dive.mapId)) === 'waterville');
  const onLoad = await V.raw(page);
  V.check('loading the title wrote nothing (or the same bytes)', onLoad === R0, onLoad === R0 ? '' : 'changed on load');
  await V.dive(page, 'snorkel');
  // swim for real with the keys (desktop) for 3 s
  if (!mob) { await page.keyboard.down('w'); await page.waitForTimeout(3000); await page.keyboard.up('w'); }
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, G = d.G, w = d.world, st = d.input.state;
    const out = { shells0: G.shells };
    // two pearl shells
    for (const s of w.shells.slice(0, 2)) { for (let i = 0; i < 25; i++) { P.pos.set(s.home.x, s.home.y + 0.3, s.home.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); } }
    out.shells1 = G.shells; out.taken = w.shellSystem.takenIds();
    // catch a Sergeant Stripe and tag the Old Shellback three times
    const hit = (id) => {
      const sp = d.SPECIES.find((s) => s.id === id), x = -20, z = -100, depth = Math.max(2, sp.band[0] + 0.6);
      const before = G.counts[id], f = d.fish.spawnAt(id, x, depth, z), V3 = P.pos.constructor, dir = new V3();
      for (let t = 0; t < 30 && G.counts[id] === before; t++) {
        dir.set(Math.sin(t * 0.7), 0, Math.cos(t * 0.7));
        for (let k = 0; k < 4; k++) { f.camo = 0; f.reveal = 1; P.pos.copy(f.pos).addScaledVector(dir, -2.6); P.vel.set(0, 0, 0); P.air = 30; P.cool = 0; P.stunT = 0; P.yaw = Math.atan2(dir.x, dir.z); P.pitch = 0; d.step(1 / 60); }
        st.a.pressed = true; st.a.released = true;
        for (let k = 0; k < 40 && G.counts[id] === before; k++) { d.step(1 / 60); st.a.pressed = false; st.a.released = false; }
        for (let k = 0; k < 30; k++) { if (f.immune > 0 && f.immune < 1) f.immune = 0; d.step(1 / 60); }
      }
      return { id, n: G.counts[id] - before, alive: !f.dead, rec: G.records[id] };
    };
    const sc0 = G.score;
    out.sgt = hit('sergeant'); out.sc1 = G.score;
    out.turtle = hit('turtle'); out.sc2 = G.score;
    out.sc0 = sc0;
    d.save();
    return out;
  });
  console.log(JSON.stringify(r));
  V.check('two shells picked up on Waterville', r.shells1 >= r.shells0 + 2 && r.taken.length >= 2, JSON.stringify(r.taken));
  V.check('a Sergeant Stripe caught and scored', r.sgt.n === 1 && r.sc1 > r.sc0 && r.sgt.rec > 0);
  V.check('the Old Shellback: counted after three tags, no points, no record, swims on', r.turtle.n === 1 && r.sc2 === r.sc1 && r.turtle.rec === 0 && r.turtle.alive, JSON.stringify(r.turtle) + ' dscore ' + (r.sc2 - r.sc1));
  let s1 = JSON.parse(await V.raw(page));
  same(s1, 'after Waterville dive');
  V.check('watervilleShellIds saved, Waterville counts saved', JSON.stringify(s1.watervilleShellIds) === JSON.stringify(r.taken) && s1.counts.sergeant === 1 && s1.counts.turtle === 1, JSON.stringify(s1.watervilleShellIds));
  V.check('no chapter-3 keys written in part 2 (ch3, ranch, ch3paid, look)', !('ch3' in s1) && !('ranch' in s1) && !('ch3paid' in s1) && !('look' in s1));
  // Main menu (save + reload on Waterville)
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.evaluate(() => document.getElementById('jhome').click())]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 }); await page.waitForTimeout(500);
  s1 = JSON.parse(await V.raw(page)); same(s1, 'after Main menu');
  const wvIds = JSON.stringify(s1.watervilleShellIds);
  const shellsTaken = await page.evaluate(() => window.__dive.world.shellSystem.takenIds());
  V.check('reloaded Waterville remembers its taken shells', JSON.stringify(shellsTaken) === wvIds, JSON.stringify(shellsTaken));
  // the Rime Coast: dive and save
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click('.map-card[data-map="rime"]')]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 }); await page.waitForTimeout(500);
  await V.dive(page, 'snorkel');
  await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 60; i++) d.step(1 / 30); d.save(); });
  let s2 = JSON.parse(await V.raw(page));
  V.check('Rime dive keeps watervilleShellIds and Waterville counts', JSON.stringify(s2.watervilleShellIds) === wvIds && s2.counts.sergeant === 1 && s2.counts.turtle === 1);
  same(s2, 'after Rime dive', ['relics']);   // (the live game's ch2state rewrites relics in its own key order: v2-compat shows the live game does the same)
  // the reef
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.evaluate(() => document.getElementById('jhome').click())]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click('.map-card[data-map="reef"]')]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 }); await page.waitForTimeout(500);
  await V.dive(page, 'snorkel');
  await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 60; i++) d.step(1 / 30); d.save(); });
  const s3 = JSON.parse(await V.raw(page));
  V.check('reef dive keeps watervilleShellIds', JSON.stringify(s3.watervilleShellIds) === wvIds);
  same(s3, 'after reef dive', ['relics']);
  // and back to Waterville: still open, shells still gone
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.evaluate(() => document.getElementById('jhome').click())]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click('.map-card[data-map="waterville"]')]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  V.check('back on Waterville, shells still taken', (await page.evaluate(() => window.__dive.mapId)) === 'waterville' && JSON.stringify(await page.evaluate(() => window.__dive.world.shellSystem.takenIds())) === wvIds);
  V.summary(h, 'v2-bytes' + (mob ? ' mobile' : ''));
};
