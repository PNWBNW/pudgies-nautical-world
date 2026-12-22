// fix1/ring.js: corral #3's ring on mending day. The ring's own corals in the five gaps are taken away (near pool and
// far copy) only while step === 'mend', come back gap by gap as pieces are set, and are all back at 'derby'.
// Shots (penguin hidden): r0 open, r2 two set, r5 derby; far views (35 m, the far copies) fa (open) / fb (derby).
// node harness.js ch3c/part7/fix1/ring.js [--mobile]
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(() => { const d = window.__dive, r0 = d.renderer.render.bind(d.renderer); d.renderer.render = (sc, cam) => { d.penguin.root.visible = false; return r0(sc, cam); }; });
  // what the reef really holds for the 30 gap corals: near matrix scale (0 = hidden) and far vertices folded
  const probe = () => page.evaluate(() => {
    const reef = window.__dive.world.reef, st = window.__ch3.parts.mend.state();
    let near = 0, far = 0, n = 0;
    for (const t of reef.types) { if (!t.matA) continue; }
    // walk the handles through showGap's closure: count via T/matA using the landmark's gaps (+-1 ring step, 2 each)
    const cr = window.__ch3.C.L.corrals.find((k) => k.id === 3);
    for (const name of ['staghorn', 'pillar', 'tubes']) {
      const t = reef.T[name];
      for (let i = 0; i < t.n; i++) {
        const x = t.posA[i * 4], z = t.posA[i * 4 + 2], d = Math.hypot(x - cr.x, z - cr.z);
        if (Math.abs(d - cr.r) > 0.6) continue;
        const a = (Math.atan2(z - cr.z, x - cr.x) + 6.283) % 6.283, step = a / 6.283 * 43;
        const g = cr.gaps.findIndex((gg) => { const s = gg.a / 6.283 * 43; return Math.abs(step - s) < 1.45; });
        if (g < 0) continue;
        n++;
        if (t.matA[i * 16] === 0 && t.matA[i * 16 + 5] === 0) near++;
      }
    }
    return { n, hiddenNear: near, ring: st.ring, on: st.on, filled: st.filled, step: window.__ch3.ch3.s.step };
  });
  const look = async (name, x, y, z, tx, ty, tz) => {
    await page.evaluate(([x, y, z, tx, ty, tz]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; const yaw = Math.atan2(tx - x, tz - z), pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, tx, ty, tz]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${__dirname}/shots/${name}.png` });
  };
  await page.evaluate(() => window.__ch3.parts.story.hide?.());
  let p = await probe();
  console.log(JSON.stringify(p));
  check('mending day: the 30 gap corals are found and all hidden, ring 0 of 5', p.on && p.n >= 26 && p.hiddenNear === p.n && p.ring === 0, JSON.stringify(p));
  await look('r0', 42 - 14, -2.6, -92 + 4, 42, -4.5, -92);
  await look('fa', 42 - 34, -1.2, -92 + 12, 42, -4.5, -92);
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.pickNow(0); m.plantNow(0); window.__ch3.parts.story.hide?.(); m.pickNow(1); m.plantNow(1); window.__ch3.parts.story.hide?.(); for (let i = 0; i < 5; i++) window.__b.tick(); });
  p = await probe();
  check('two set: their gaps whole again (ring 2), the other three still open', p.ring === 2 && p.filled.join() === 'true,true,false,false,false' && p.hiddenNear > 0 && p.hiddenNear < p.n, JSON.stringify(p));
  await look('r2', 42 - 14, -2.6, -92 + 4, 42, -4.5, -92);
  await page.evaluate(() => { const m = window.__ch3.parts.mend; for (let i = 2; i < 5; i++) { m.pickNow(); m.plantNow(); window.__ch3.parts.story.hide?.(); } m.strandNow(); m.giveNow(); for (let i = 0; i < 90; i++) window.__b.tick(); window.__ch3.parts.story.hide?.(); for (let i = 0; i < 10; i++) window.__b.tick(); });
  p = await probe();
  const setVis = await page.evaluate(() => window.__ch3.parts.mend.meshes.set.visible);
  check('derby: every gap coral back, no set piece drawn (the ring as part 2 drew it)', p.step === 'derby' && !p.on && p.hiddenNear === 0 && p.ring === 5 && !setVis, JSON.stringify({ ...p, setVis }));
  await look('r5', 42 - 14, -2.6, -92 + 4, 42, -4.5, -92);
  await look('fb', 42 - 34, -1.2, -92 + 12, 42, -4.5, -92);
  L.summary(h);
};
