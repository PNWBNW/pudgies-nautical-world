// verify1/replay.js: Mending day runs again on Replay (replayChapter(3)). From a save past mending day (derby), replay;
// the opening plays (Skip); the corral is whole until mending day; the story is brought to 'care' and the evening's last
// job at the stall front (care's doors) starts mending day again: 0 set, all pieces back, the rope frayed, the strand
// back, the ranch out; a swim bot picks one piece and plants it with E; the rest through mend's doors; supper; derby.
// Bytes of chapters 1/2 kept across the replay. Twice.
const L = require('./lib.js');
const vis = (page) => page.evaluate(() => {
  const m = window.__ch3.parts.mend, M = m.meshes, e = new window.__dive.P.pos.constructor(), mat = new (window.__dive.camera.matrix.constructor)();
  const shown = (mesh, i) => { mesh.getMatrixAt(i, mat); e.setFromMatrixScale(mat); return e.x > 0.01; };
  const st = m.state();
  return { ring: st.ring, set: [0, 1, 2, 3, 4].filter((i) => shown(M.set, i)).length, sand: m.pieces.filter((p) => p.where === 'sand').length, glow: M.glow.visible, rope: M.ropeWhole.visible, frayed: M.ropeFrayed.visible, strand: M.strand.visible, on: st.on, mended: st.mended, step: window.__ch3.ch3.s.step, where: st.where };
});
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  const done = L.seed7({ mended: 5, talked: [...L.TALKED7, 'rope', 'supper', 'tip-mend'] }, 'derby');
  done.relics.ribbon = true;
  await L.gotoWV(page, h, done);
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.mend, null, { timeout: 60000 });
  const before = JSON.parse(await L.raw(page));
  for (let round = 1; round <= 2; round++) {
    await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => window.__dive.replayChapter(3))]);
    await L.ready(page); await page.waitForTimeout(400);
    await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.mend, null, { timeout: 60000 });
    const s = JSON.parse(await L.raw(page));
    const keep = ['ch2', 'story', 'completed', 'shellIds', 'rimeShellIds'];
    check(`R${round} replay keeps ch2, story, completed, shells; ch3 and ranch gone`, keep.every((k) => JSON.stringify(s[k]) === JSON.stringify(before[k])) && !s.ch3 && !s.ranch, keep.filter((k) => JSON.stringify(s[k]) !== JSON.stringify(before[k])).join());
    let v = await vis(page);
    check(`R${round} title: corral whole`, v.ring === 5 && v.set === 0 && v.rope && !v.on, JSON.stringify(v));
    await page.click('#start');
    await L.waitStills(page);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 20000 });
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__dive.setOutfit('snorkel'));
    await L.setup(page);
    v = await vis(page);
    check(`R${round} after the opening, at arrive: corral whole, mend asleep`, v.step === 'arrive' && v.ring === 5 && v.set === 0 && !v.on && v.mended === 0, JSON.stringify(v));
    // bring the story to 'care' (earlier parts are proven elsewhere), then the evening's last job at the stall
    const a = await page.evaluate(() => {
      const c = window.__ch3, p = c.parts, P = window.__dive.P, B = window.__b;
      p.story.hide?.();
      c.ch3.patch({ talked: [...new Set([...c.ch3.s.talked, 'hello', 'hattie', 'dusty', 'tip-tame'])] });
      c.ch3.patchRanch({ stallion: { name: 'Pebble', coat: 'teal', energy: 0.5 } });
      for (const st of ['grapes', 'catch', 'tame', 'rideback', 'care']) c.ch3.setStep(st);
      return c.ch3.s.step;
    });
    // a fresh page so the stallion sits in its stall (the care step's resume rule), then the jobs
    const sv = await L.read(page);
    await L.gotoWV(page, h, sv); await L.dive(page, 'snorkel'); await L.setup(page);
    const b = await page.evaluate(() => {
      const c = window.__ch3, p = c.parts, P = window.__dive.P, B = window.__b;
      for (let i = 0; i < 30; i++) { P.pos.copy(p.care.jobPoint); P.vel.set(0, 0, 0); B.tick(); }
      p.care.feedNow(); B.tick(); p.care.brushNow(); B.tick(); p.care.bedNow(); B.tick();
      let k = 0; while (c.ch3.s.step !== 'mend' && k < 300) { P.vel.set(0, 0, 0); B.tick(); k++; }
      k = 0; while (p.story.open && k < 10) { B.press('b'); B.wait(0.4); k++; }
      return { step: c.ch3.s.step };
    });
    check(`R${round} the saddle card starts mending day again`, a === 'care' && b.step === 'mend', JSON.stringify([a, b]));
    // swim to the corral (away from everyone's sight lines) and look
    await page.evaluate(() => { const B = window.__b, V = B.V, wb = window.__ch3.C.L.wetBarn; B.swim(new V(wb.door.x + 3, -3.6, wb.door.z), 1, 1, 20, 0.45); B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45); B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45); for (const [x, z] of [[-34, -80], [18, -86]]) B.swim(new V(x, -0.55, z), 1, 2.5, 60, 0.35); });
    v = await vis(page);
    check(`R${round} mending day from zero: 0 set, 5 on the sand, glows, rope frayed, strand back, the ranch out`, v.on && v.ring === 0 && v.set === 0 && v.sand === 5 && v.glow && v.frayed && !v.rope && v.strand && v.mended === 0 && Object.values(v.where).every((w) => w === 'mend'), JSON.stringify(v));
    if (round === 1) await page.screenshot({ path: __dirname + '/shots/replay-mend.png' });
    // one piece by swimming + E, the rest through the doors
    await page.evaluate(() => { const B = window.__b, V = B.V, m = window.__ch3.parts.mend, q = m.pieces[1], g = m.gaps[1]; B.swim(new V(q.x, -0.55, q.z), 1, 1.5, 30, 0.35); B.swim(q.at, 0.8, 0.6, 12, 0.45); B.wait(0.1); B.swim(new V(g.x, g.y + 2.4, g.z), 0.8, 0.9, 12, 0.45); B.wait(0.2); });
    await page.keyboard.press('e'); await page.waitForTimeout(150);
    const one = await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__b.tick(); return window.__ch3.ch3.s.mended; });
    check(`R${round} swim + E planted one`, one === 1, String(one));
    const r = await page.evaluate(() => {
      const c = window.__ch3, m = c.parts.mend, B = window.__b;
      for (let i = 0; i < 4; i++) { m.pickNow(); m.plantNow(); c.parts.story.hide?.(); B.tick(); }
      m.strandNow(); B.tick(); m.giveNow(); let k = 0; while (!c.parts.story.open && k < 120) { B.tick(); k++; }
      return { title: document.getElementById('story-title').textContent, step: c.ch3.s.step, mended: c.ch3.s.mended };
    });
    check(`R${round} supper again, derby`, r.title === 'Supper on the pier' && r.step === 'derby' && r.mended === 5, JSON.stringify(r));
    await page.evaluate(() => { window.__ch3.parts.story.hide?.(); window.__dive.save?.(); });
  }
  L.summary(h);
};
