// Part 7's exit "it runs again on Replay": a save that has finished mending day (step 'derby', mended 5, rope and supper
// talked). The corral stands whole at the title. Replay chapter three (part 3's replayChapter(3)): ch3 and ranch go, the
// corral still stands whole (it is only broken on mending day), the opening plays (Skip with Escape), and when the
// story reaches 'mend' again the swell has knocked the five pieces loose once more: mended 0, five on the sand, five
// glowing spots, the strand at the kelp, the rope frayed, the ranch turned out. Played through again (pick, PLANT,
// strand, hand it over), the supper card comes again and the step moves to 'derby'. A second replay does it once more.
// node harness.js ch3c/part7/replay.js [--mobile]
const L = require('./lib.js');
const vis = (page) => page.evaluate(() => {
  const m = window.__ch3.parts.mend, M = m.meshes, e = new window.__dive.P.pos.constructor(), mat = new (window.__dive.camera.matrix.constructor)();
  const shown = (mesh, i) => { mesh.getMatrixAt(i, mat); e.setFromMatrixScale(mat); return e.x > 0.01; };
  return { ring: m.state().ring, set: [0, 1, 2, 3, 4].filter((i) => shown(M.set, i)).length, loose: [0, 1, 2, 3, 4].filter((i) => shown(M.loose, i)).length, glow: M.glow.visible, rope: M.ropeWhole.visible, frayed: M.ropeFrayed.visible, strand: M.strand.visible, on: m.state().on, step: window.__ch3.ch3.s.step };
});
async function playThrough(page) {
  // the jobs, through the part's own doors (the bot run in mend.js swims them): five pieces, the strand, Sunny
  const r = await page.evaluate(() => {
    const c = window.__ch3, m = c.parts.mend, B = window.__b, out = [];
    for (let i = 0; i < 5; i++) { m.pickNow(i); B.tick(); m.plantNow(i); out.push(c.ch3.s.mended); c.parts.story.hide?.(); for (let k = 0; k < 4; k++) B.tick(); }
    m.strandNow(); B.tick(); m.giveNow(); for (let k = 0; k < 90; k++) B.tick();
    return out;
  });
  const card = await page.evaluate(() => { const p = window.__ch3.parts; let k = 0; while (!p.story.open && k < 120) { window.__b.tick(); k++; } return p.story.open ? document.getElementById('story-title').textContent : ''; });
  // read it on with BUBBLE (two pages)
  for (let k = 0; k < 3; k++) await page.evaluate(() => { const B = window.__b; B.press('b'); for (let i = 0; i < 12; i++) B.tick(); });
  return { mended: r, card };
}
module.exports = async (page, h) => {
  const { check } = L;
  const done = L.seed7({ mended: 5, talked: [...L.TALKED7, 'rope', 'supper'], seenOpening: true, traded: true }, 'derby');
  await L.gotoWV(page, h, done);
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.mend, null, { timeout: 60000 });
  let v = await vis(page);
  check('title, after mending day: the corral whole, nothing loose, the rope tied', v.ring === 5 && v.set === 0 && v.loose === 0 && !v.glow && v.rope && !v.frayed && !v.on, JSON.stringify(v));
  for (let round = 1; round <= 2; round++) {
    await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => window.__dive.replayChapter(3))]);
    await L.ready(page); await page.waitForTimeout(400);
    const s = await L.read(page);
    check(`replay ${round}: ch3 and ranch gone, back on Waterville`, !('ch3' in s) && !('ranch' in s) && (await page.evaluate(() => window.__dive.mapId)) === 'waterville', Object.keys(s).join(','));
    await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.mend, null, { timeout: 60000 });
    v = await vis(page);
    check(`replay ${round}: before the dive the corral stands whole (only mending day breaks it)`, v.ring === 5 && v.set === 0 && v.loose === 0 && !v.glow && v.rope && !v.on && v.step === 'arrive', JSON.stringify(v));
    await page.click('#start');
    await L.waitStills(page);
    check(`replay ${round}: the opening plays again`, await page.evaluate(() => !!window.__dive.stills()?.playing));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 20000 });
    await page.waitForTimeout(500);
    check(`replay ${round}: Skip ends the opening; the trade happens again`, await page.evaluate(() => window.__ch3.ch3.s.traded && window.__ch3.ch3.s.step === 'arrive'));
    await page.evaluate((o) => window.__dive.setOutfit(o), 'snorkel');
    await L.setup(page);
    // the story moves on to mending day (the earlier parts are proven in their own suites)
    await page.evaluate(() => { const c = window.__ch3; c.parts.story.hide?.(); c.ch3.patchRanch({ stallion: { name: 'Clover', coat: 'coral', energy: 1 } }); c.ch3.setStep('mend'); for (let k = 0; k < 30; k++) window.__b.tick(); c.parts.story.hide?.(); const P = window.__dive.P, cr = c.C.L.corrals.find((k) => k.id === 3); for (let k = 0; k < 10; k++) { P.pos.set(cr.x - 14, -0.6, cr.z); P.vel.set(0, 0, 0); window.__b.tick(); } });
    v = await vis(page);
    const st = await L.mst(page);
    check(`replay ${round}: mending day again from the start: five loose on the sand, five spots glowing, the rope frayed, the strand by the kelp`, v.on && v.ring === 0 && v.set === 0 && v.loose === 5 && v.glow && v.frayed && !v.rope && v.strand && st.mended === 0 && st.filled.every((f) => !f) && !st.rope, JSON.stringify({ v, mended: st.mended }));
    check(`replay ${round}: the ranch turns out again`, Object.values(st.where).every((w) => w === 'mend'), JSON.stringify(st.where));
    const pt = await playThrough(page);
    const s2 = await L.read(page);
    check(`replay ${round}: played through again: mended 1..5, the supper card, step 'derby', rope and supper talked`, pt.mended.join() === '1,2,3,4,5' && pt.card === 'Supper on the pier' && s2.ch3.step === 'derby' && s2.ch3.mended === 5 && s2.ch3.talked.includes('rope') && s2.ch3.talked.includes('supper'), JSON.stringify({ pt, step: s2.ch3.step, mended: s2.ch3.mended }));
    v = await vis(page);
    check(`replay ${round}: the corral whole again`, v.ring === 5 && v.set === 0 && v.loose === 0 && !v.glow && v.rope && !v.on, JSON.stringify(v));
    await page.evaluate(() => window.__dive.save?.());
  }
  L.summary(h);
};
