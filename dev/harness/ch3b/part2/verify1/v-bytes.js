// Exit criterion: a Waterville dive keeps ch2 and relics (and every other chapter's field) byte-identical, using a
// REAL save left by playing chapter two to the end on the live game (realsave-live.json). Then the same save on the
// Rime Coast and the reef after the Waterville dive; and the old (pre-chapter-three) save written by this build on
// each map compared with what the live game writes from it (TAG=live / TAG=ch3 dumps; compare.js diffs them).
const fs = require('fs');
const V = require('./vlib.js');
const OTHER = ['ch2', 'relics', 'ch2clam', 'story', 'completed', 'shellIds', 'rimeShellIds', 'brinewick', 'muted'];
module.exports = async (page, h) => {
  const TAG = process.env.TAG || 'ch3', ONLY_DUMP = TAG === 'live';
  const R = V.REAL, want = Object.fromEntries(OTHER.map((k) => [k, JSON.stringify(R[k])]));
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  const dumps = {};
  // 1. the old save, just loaded and saved once on each map (what a returning player's first save writes)
  for (const m of ['reef', 'rime']) {
    await V.open(page, h, R, m);
    await page.evaluate(() => window.__dive.save());
    dumps['title-' + m] = await read();
    await V.dive(page, 'snorkel');
    await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 30; i++) d.step(1 / 30); d.save(); });
    const s = await read();
    dumps['dive-' + m] = s;
    if (!ONLY_DUMP) V.check(`old save loads on the ${m}: map, score, story intact`, (await page.evaluate(() => window.__dive.mapId)) === m && s.score === R.score && JSON.stringify(s.story) === want.story, JSON.stringify({ score: s.score }));
  }
  fs.writeFileSync(__dirname + `/dump-${TAG}.json`, JSON.stringify(dumps, null, 1));
  if (ONLY_DUMP) { console.log('dumped', Object.keys(dumps)); return; }

  // 2. a Waterville dive from the real save
  await V.open(page, h, R, 'waterville');
  V.check('the real save opens Waterville', (await page.evaluate(() => window.__dive.mapId)) === 'waterville');
  let s = await read();
  for (const k of OTHER) V.check(`Waterville title: ${k} byte-identical`, JSON.stringify(s[k]) === want[k], JSON.stringify(s[k]));
  await V.dive(page, 'snorkel');
  const got = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, w = d.world, out = { caught: {}, shells: [] };
    d.input.state.enabled = false;
    // two shells by swimming onto them, and the one in the Wet Barn's stall
    const barn = w.shells.find((x) => x.home.x < -40 && x.home.x > -53 && x.home.z > -55 && x.home.z < -45);
    for (const sh of [w.shells[0], w.shells[11], barn]) {
      for (let i = 0; i < 40; i++) { P.pos.set(sh.home.x, sh.home.y + 0.5, sh.home.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
    }
    out.taken = w.shellSystem.takenIds(); out.G = { shells: d.G.shells, score: d.G.score };
    for (const id of ['sergeant', 'lemon', 'turtle']) {
      const f = d.fish.spawnAt(id, 30, 3.5, -100);
      const s0 = d.G.score;
      for (let t = 0; t < 16 && !f.dead && !(id === 'turtle' && d.G.counts.turtle); t++) {
        for (let k = 0; k < 4; k++) { P.pos.set(f.pos.x, f.pos.y, f.pos.z - 2.6); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.cool = 0; P.air = 30; P.stunT = 0; d.step(1 / 60); }
        st.a.pressed = true; st.a.down = false; st.a.released = true;
        for (let k = 0; k < 40; k++) { d.step(1 / 60); st.a.pressed = false; st.a.released = false; }
        for (let k = 0; k < 30; k++) { if (f.immune > 0) f.immune = 0; d.step(1 / 60); }
      }
      out.caught[id] = { n: d.G.counts[id], dead: f.dead, dScore: d.G.score - s0, rec: d.G.records[id] };
    }
    return out;
  });
  V.check('three shells taken on Waterville (one in the Wet Barn)', got.taken.length === 3, JSON.stringify(got.taken));
  V.check('a sergeant major and the lemon shark caught, the turtle tagged (no points)', got.caught.sergeant.n === 1 && got.caught.lemon.n === 1 && got.caught.turtle.n === 1 && got.caught.turtle.dScore === 0 && !got.caught.turtle.dead && got.caught.lemon.dScore > 0, JSON.stringify(got.caught));
  s = await read();
  V.check('saved under watervilleShellIds', JSON.stringify(s.watervilleShellIds) === JSON.stringify(got.taken), JSON.stringify(s.watervilleShellIds));
  for (const k of OTHER) V.check(`after the dive: ${k} byte-identical`, JSON.stringify(s[k]) === want[k], JSON.stringify(s[k]));
  // every count/record from before is unchanged; only the new species' keys are new
  for (const f of ['counts', 'records', 'firstDepth', 'seen']) {
    const bad = Object.keys(R[f]).filter((k) => JSON.stringify(R[f][k]) !== JSON.stringify(s[f][k]));
    V.check(`${f}: every old key keeps its value`, bad.length === 0, bad.join());
  }
  // Main menu (save + reload), then reload again
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => document.getElementById('jhome').click())]); await V.ready(page); await page.waitForTimeout(500);
  const afterMenu = await page.evaluate(() => ({ map: window.__dive.mapId, taken: window.__dive.world.shellSystem.takenIds() }));
  V.check('Main menu from Waterville: back on Waterville\'s title, shells still taken', afterMenu.map === 'waterville' && afterMenu.taken.length === 3, JSON.stringify(afterMenu));
  s = await read();
  for (const k of OTHER) V.check(`after Main menu: ${k} byte-identical`, JSON.stringify(s[k]) === want[k]);
  const wvBytes = JSON.stringify(s.watervilleShellIds);
  // 3. that save on the Rime Coast and the reef: a dive and a save each
  for (const m of ['rime', 'reef']) {
    await page.evaluate((m) => localStorage.setItem('deep-breath-map', m), m); await page.reload(); await V.ready(page); await page.waitForTimeout(400);
    await V.dive(page, 'snorkel');
    await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 30; i++) d.step(1 / 30); d.save(); });
    const q = await read();
    V.check(`on the ${m} after Waterville: watervilleShellIds passes through, ch2 and relics byte-identical`, JSON.stringify(q.watervilleShellIds) === wvBytes && JSON.stringify(q.ch2) === want.ch2 && JSON.stringify(q.relics) === want.relics && JSON.stringify(q.ch2clam) === want.ch2clam, JSON.stringify({ wv: q.watervilleShellIds, relics: q.relics }));
    V.check(`on the ${m}: Waterville's catches kept`, q.counts.sergeant === 1 && q.counts.turtle === 1 && q.counts.lemon === 1);
  }
  V.summary(h, 'v-bytes');
};
