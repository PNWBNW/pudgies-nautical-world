// Exit criterion: a Waterville dive keeps the other chapters' saves byte for byte: ch2, relics, story, shellIds,
// rimeShellIds, completed (and ch2clam, brinewick) are the same strings after a dive with a catch, a shell, a tag,
// Main menu (a save and a reload) and another reload; and a save from before chapter three loads on every map.
// node harness.js ch3b/part2/bytes.js [--mobile]
const L = require('./lib.js');
const KEEP = ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed', 'ch2clam', 'brinewick'];
module.exports = async (page, h) => {
  const ready = () => page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  const save0 = {
    score: 4321, shells: 17, counts: { pipkin: 3, krill: 2 }, records: { pipkin: 22, krill: 9 }, firstDepth: { pipkin: 2, krill: 3 }, seen: { pipkin: true, krill: true }, bait: 2, outfit: 'snorkel', muted: false,
    story: { step: 5, done: true, hints: 1 }, shellIds: [3, 1, 4, 15, 9], rimeShellIds: [2, 6, 5],
    ch2: { done: true, step: 'done', met: true, key: true, clues: ['tide', 'shell', 'song'], held: [], wrong: 1, extra: { nested: [1, { a: 'b' }] } },
    relics: [{ id: 'compass', at: 12 }, { id: 'bell', at: 30 }], ch2clam: { open: true, placed: ['a', 'b', 'c'] }, brinewick: 'went',
    completed: { ch1: true, ch2: true },
  };
  const want = Object.fromEntries(KEEP.map((k) => [k, JSON.stringify(save0[k])]));
  const read = () => page.evaluate((KEEP) => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); return { s: Object.fromEntries(KEEP.map((k) => [k, JSON.stringify(s[k])])), wv: s.watervilleShellIds, score: s.score, counts: s.counts }; }, KEEP);
  const same = (got, when) => { for (const k of KEEP) L.check(`${when}: ${k} byte-identical`, got.s[k] === want[k], got.s[k] === want[k] ? '' : `${got.s[k]} vs ${want[k]}`); };

  await L.gotoWV(page, h, save0);
  L.check('the rich save opens Waterville', (await page.evaluate(() => window.__dive.mapId)) === 'waterville');
  await L.startDive(page);
  let r = await read(); same(r, 'after the dive starts');
  // a catch, a shell, a tag on the turtle
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, w = d.world;
    const s = w.shells[5];
    for (let i = 0; i < 40; i++) { P.pos.set(s.home.x, s.home.y + 0.5, s.home.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
    for (const id of ['sergeant', 'turtle']) {
      const f = d.fish.spawnAt(id, -20, 3, -100);
      for (let t = 0; t < 12 && !f.dead && !(id === 'turtle' && d.G.counts.turtle); t++) {
        for (let k = 0; k < 4; k++) { f.camo = 0; P.pos.set(f.pos.x, f.pos.y, f.pos.z - 2.6); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.cool = 0; P.air = 30; d.step(1 / 60); }
        st.a.pressed = true; st.a.down = false; st.a.released = true;
        for (let k = 0; k < 40; k++) { d.step(1 / 60); st.a.pressed = false; st.a.released = false; }
        for (let k = 0; k < 30; k++) { if (f.immune > 0 && f.immune < 1) f.immune = 0; d.step(1 / 60); }
      }
    }
  });
  r = await read();
  L.check('the dive saved its own progress', r.counts.sergeant === 1 && r.counts.turtle === 1 && Array.isArray(r.wv) && r.wv.includes(5) && r.score > save0.score, JSON.stringify({ wv: r.wv, sergeant: r.counts.sergeant, turtle: r.counts.turtle, score: r.score }));
  L.check('the other maps\' counts are untouched', r.counts.pipkin === 3 && r.counts.krill === 2, JSON.stringify({ pipkin: r.counts.pipkin, krill: r.counts.krill }));
  same(r, 'after a catch, a shell and a tag');
  // Main menu: saves and reloads
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => document.getElementById('jhome').click())]); await ready(); await page.waitForTimeout(500);
  r = await read(); same(r, 'after Main menu (reload)');
  L.check('back on Waterville\'s title, shell still taken', (await page.evaluate(() => window.__dive.mapId)) === 'waterville' && r.wv.includes(5) && (await page.evaluate(() => window.__dive.world.shellSystem.takenIds().includes(5))));
  await page.reload(); await ready(); await page.waitForTimeout(400);
  r = await read(); same(r, 'after another reload');
  // and the same save on the Rime Coast and on the reef: Waterville's field passes through untouched
  const wv = JSON.stringify(r.wv);
  for (const m of ['rime', 'reef']) {
    await page.evaluate((m) => localStorage.setItem('deep-breath-map', m), m); await page.reload(); await ready(); await page.waitForTimeout(400);
    await L.startDive(page);
    const p0 = await read();
    await page.evaluate(() => window.__dive.save());
    const q = await read();
    L.check(`on the ${m}: watervilleShellIds passes through byte for byte`, JSON.stringify(q.wv) === wv && (await page.evaluate(() => window.__dive.mapId)) === m, JSON.stringify(q.wv));
    // (each map writes its own fields in its own shape, as before chapter three: the rest pass through)
    const own = m === 'rime' ? ['ch2', 'relics', 'rimeShellIds', 'ch2clam'] : ['story', 'shellIds', 'brinewick'];
    for (const k of KEEP) if (!own.includes(k)) L.check(`on the ${m}: ${k} passes through`, q.s[k] === p0.s[k] && (m === 'rime' || k === 'completed' || true), q.s[k] === p0.s[k] ? '' : `${q.s[k]} vs ${p0.s[k]}`);
    if (m === 'rime') for (const k of ['story', 'shellIds', 'completed', 'brinewick']) L.check(`on the rime: ${k} still as seeded`, q.s[k] === want[k]);
  }
  // a save from before chapter three (no Waterville fields at all) loads on each map, with no errors
  const old = { score: 120, shells: 2, counts: { pipkin: 1 }, records: { pipkin: 12 }, story: { step: 5, done: true, hints: 0 }, shellIds: [0], ch2: { done: true }, completed: { ch1: true, ch2: true } };
  for (const m of ['reef', 'rime', 'waterville']) {
    await L.seed(page, h, old, m); await page.goto(h.url); await ready(); await page.waitForTimeout(400);
    const o = await page.evaluate(() => ({ map: window.__dive.mapId, score: window.__dive.G.score, pip: window.__dive.G.counts.pipkin }));
    L.check(`an old save loads on ${m}`, o.map === m && o.score === 120 && o.pip === 1, JSON.stringify(o));
  }
  L.summary(h);
};
