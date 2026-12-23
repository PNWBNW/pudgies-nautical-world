// verify2/replay2.js: "it runs again on Replay", started from the MIDDLE of mending day (mended 3, the rope tied, a
// piece in hand) rather than after it. replayChapter(3) -> the opening (tapped through, not skipped) -> the replayed save
// has no trace of mending day (mended 0, no rope/supper/tip-mend). The replayed save is then carried on to 'care' with a
// new stallion (the earlier parts' outcome), reloaded, and the evening routine's three jobs at the stall front give the
// saddle card -> mending day from zero (5 on the sand, frayed rope, ring 0, Hollis's tip again) -> played with a swimming
// bot -> supper -> 'derby'. Then a second replay from 'derby' resets it again.
const L = require('../lib.js');
const BOT = () => {
  const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, C = c.C;
  const W = window.__w = {};
  W.surfTo = (x, z, r = 1.5, maxT = 90) => B.swim(new V(x, -0.55, z), 1, r, maxT, 0.35);
  W.breathe = () => { B.swim(new V(P.pos.x, -0.4, P.pos.z), 1, 0.4, 6, 0.5); B.wait(0.4); };
  W.all = () => {
    const out = [], wb = C.L.wetBarn;
    B.swim(new V(wb.door.x + 3, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    for (const [x, z] of [[-34, -80], [18, -86]]) W.surfTo(x, z, 2.5, 60);   // round the barn island
    for (let n = 0; n < 5; n++) {
      let bi = -1, bd = 1e9; m.pieces.forEach((q, i) => { if (q.where !== 'sand') return; const dd = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (dd < bd) { bd = dd; bi = i; } });
      const q = m.pieces[bi]; W.surfTo(q.x, q.z, 1.6); B.swim(q.at, 0.8, 0.6, 14, 0.45); B.wait(0.1);
      const st = m.state(); let g = -1; bd = 1e9; m.gaps.forEach((gg, k) => { if (st.filled[k]) return; const dd = Math.hypot(gg.x - P.pos.x, gg.z - P.pos.z); if (dd < bd) { bd = dd; g = k; } });
      W.breathe(); W.surfTo(m.gaps[g].x, m.gaps[g].z, 1.2, 30); B.wait(0.3);
      out.push(C.act.word); B.press('b'); W.breathe();
    }
    const s = m.strandAt; W.surfTo(s.x - 2, s.z - 2, 1.5, 120); B.swim(new V(s.x, s.y + 1.2, s.z), 0.8, 0.8, 12, 0.45); B.wait(0.2); W.breathe();
    const sun = p.cowboys.where('sunny'); W.surfTo(sun.x, sun.z, 2.5, 120); B.wait(0.3);
    let k = 0; while (!p.story.open && k < 150) { B.tick(); k++; }
    return { words: out, mended: c.ch3.s.mended, rope: m.state().rope, card: p.story.open ? document.getElementById('story-title').textContent : '', t: +B.t.toFixed(1), warn: B.warn };
  };
  return true;
};
const vis = (page) => page.evaluate(() => { const m = window.__ch3.parts.mend, M = m.meshes; return { ring: m.state().ring, on: m.state().on, rope: M.ropeWhole.visible, frayed: M.ropeFrayed.visible, glow: M.glow.visible, step: window.__ch3.ch3.s.step, mended: window.__ch3.ch3.s.mended }; });
module.exports = async (page, h) => {
  const { check } = L;
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  // mid-way: mended 3, rope tied, a piece in hand
  await L.gotoWV(page, h, L.seed7({ mended: 3, talked: [...L.TALKED7, 'rope', 'tip-mend'] }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.pickNow(); window.__b.tick(); });
  const pre = await vis(page);
  check('mid-way state before the replay (3 set, rope tied)', pre.on && pre.mended === 3 && pre.rope && pre.ring === 3, JSON.stringify(pre));
  const before = await L.read(page);
  for (let round = 1; round <= 2; round++) {
    await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => window.__dive.replayChapter(3))]);
    await L.ready(page); await page.waitForTimeout(400);
    const s = await L.read(page);
    check(`R${round}: ch3 and ranch gone; shells, relics, ch2, completed kept`, !('ch3' in s) && !('ranch' in s) && s.shells === before.shells && JSON.stringify(s.relics) === JSON.stringify(before.relics) && JSON.stringify(s.ch2) === JSON.stringify(before.ch2), Object.keys(s).join(','));
    await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.mend, null, { timeout: 60000 });
    let v = await vis(page);
    check(`R${round}: title after replay: corral whole, rope whole, mending off`, v.ring === 5 && !v.on && v.rope && !v.frayed && !v.glow && v.step === 'arrive' && v.mended === 0, JSON.stringify(v));
    await page.click('#start');
    await L.waitStills(page);
    const tapped = await L.tapTo(page, Infinity, 120);
    await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
    await page.waitForTimeout(400);
    const c0 = await page.evaluate(() => { const s = window.__ch3.ch3.s; return { step: s.step, mended: s.mended, talked: [...s.talked], traded: s.traded }; });
    check(`R${round}: opening tapped through; fresh ch3 with no trace of mending day`, tapped && c0.step === 'arrive' && c0.mended === 0 && !c0.talked.some((t) => ['rope', 'supper', 'tip-mend'].includes(t)) && c0.traded, JSON.stringify(c0));
    // the replayed story carried on to 'care' with a new stallion (parts 4-6), then a reload
    await page.evaluate(() => window.__dive.save?.());
    const sv = await L.read(page);
    sv.ch3 = { ...sv.ch3, step: 'care', talked: [...sv.ch3.talked, 'hello', 'hattie', 'dusty', 'tip-tame'] };
    sv.ranch = { stallion: { name: 'Pebble', coat: 'lilac', energy: 0.5 }, snailsGiven: [], wandererFound: false, best: {}, tiers: [] };
    await L.gotoWV(page, h, sv); await L.dive(page, 'snorkel'); await L.setup(page);
    v = await vis(page);
    check(`R${round}: at 'care' the corral is whole`, v.ring === 5 && !v.on && v.rope, JSON.stringify(v));
    const a = await page.evaluate((bot) => {
      eval('(' + bot + ')')();
      const P = window.__dive.P, B = window.__b, c = window.__ch3, p = c.parts;
      for (let i = 0; i < 30; i++) { P.pos.copy(p.care.jobPoint); P.vel.set(0, 0, 0); B.tick(); }
      p.care.feedNow(); B.tick(); p.care.brushNow(); B.tick(); p.care.bedNow(); B.tick();
      let k = 0; while (!(c.ch3.s.step === 'mend' && p.story.open) && k < 300) { P.vel.set(0, 0, 0); B.tick(); k++; }
      k = 0; while (p.story.open && k < 10) { B.press('b'); B.wait(0.3); k++; }
      B.t = 0; B.warn = false;
      return { step: c.ch3.s.step, mended: c.ch3.s.mended, ring: p.mend.state().ring, sand: p.mend.pieces.filter((q) => q.where === 'sand').length, frayed: p.mend.meshes.ropeFrayed.visible };
    }, BOT.toString());
    check(`R${round}: the saddle card brings mending day again from zero`, a.step === 'mend' && a.mended === 0 && a.ring === 0 && a.sand === 5 && a.frayed, JSON.stringify(a));
    const r = await page.evaluate(() => { const o = window.__w.all(); o.tips = [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent); return o; });
    console.log(JSON.stringify(r));
    check(`R${round}: played through again by swimming (PLANT x5, rope), supper card`, r.words.every((w) => w === 'PLANT') && r.mended === 5 && r.rope && r.card === 'Supper on the pier', JSON.stringify(r));
    check(`R${round}: under 3 minutes from the saddle card, no air warning`, r.t < 180 && !r.warn, r.t + ' s');
    await page.evaluate(() => { const B = window.__b; for (let k = 0; k < 3; k++) { B.press('b'); B.wait(0.3); } });
    const s2 = await L.read(page);
    check(`R${round}: step derby saved`, s2.ch3.step === 'derby' && s2.ch3.mended === 5 && s2.ch3.talked.includes('supper'), JSON.stringify({ step: s2.ch3.step }));
  }
  L.summary(h);
};
