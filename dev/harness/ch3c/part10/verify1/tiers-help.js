// verify1 (part 10): the harder derbies' tangle when YOU get there first and HELP (Jinx turned back already), and a
// rider who sits still in the Tidal Crown: every race ends (all six home, the result read, back to 'done'), Jinx rides
// home with Abe, nothing is stuck, and the story's fields (helpedAbe, tries) are never touched.
const L = require('../lib.js');
const { check } = L;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const runs = [['reef', { seed: 1, help: true, react: 0.3, rings: 0.8 }], ['crown', { seed: 2, help: true, react: 0.3, rings: 0.8 }], ['reef', { seed: 3, help: true, react: 1.5, rings: 0.6 }], ['crown', { still: true }]];
  for (const [tier, o] of runs) {
    await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
    const r = await L.raceTier(page, tier, o, 600);
    const end = await page.evaluate(() => {
      const c = window.__ch3, D = c.parts.derby, B = window.__b, seen = [];
      let i = 0; for (; i < 30 * 90; i++) { if (c.parts.story.open) { seen.push(document.getElementById('story-text').textContent); B.press('b'); for (let k = 0; k < 6; k++) B.tick(); } else B.tick(); if (D.stateName === 'done' && !c.parts.story.open && i > 30) break; }
      for (let k = 0; k < 30 * 40; k++) B.tick();
      const st = D.state();
      return { st: st.state, t: +(i / 30).toFixed(1), seen, modes: st.riders.map((x) => x.id + ':' + x.mode + (x.done ? '/home' : '')), ch3: { helpedAbe: c.ch3.s.helpedAbe, tries: c.ch3.s.tries }, best: c.ch3.ranch.best[D.tierNow] || null, night: D.nightK };
    });
    console.log('RUN', tier, JSON.stringify(o), JSON.stringify({ place: r.place, time: r.time, tangle: r.tangle, T: r.T, end }));
    const label = `${tier} ${o.still ? 'sitting still' : 'HELP seed ' + o.seed}`;
    check(`${label}: the race ended and everyone went home (state done)`, r.done !== false && end.st === 'done', JSON.stringify(end));
    if (o.help) check(`${label}: Abe freed (by you or by Jinx), no rider left detouring`, (r.tangle.by === 'you' || r.tangle.by === 'jinx') && !end.modes.some((m) => /detour|freeing|escort/.test(m)), JSON.stringify({ tangle: r.tangle, modes: end.modes }));
    if (o.still) check(`${label}: last (6th), no best recorded, kind words`, r.place === 6 && end.best === null && end.seen.every((x) => !/\b(fail|wrong|lost)\b/i.test(x)), JSON.stringify({ place: r.place, best: end.best, seen: end.seen }));
    check(`${label}: the story's helpedAbe and tries untouched`, end.ch3.helpedAbe === true && end.ch3.tries === 1, JSON.stringify(end.ch3));
    check(`${label}: the day back after (40 s on)`, end.night === 0);
  }
  L.summary(h);
};
