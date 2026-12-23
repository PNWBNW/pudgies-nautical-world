// verify2: part 5's worst views, counted the way ch3c/part3b/perf-waterville.js counts (every draw call, triangles
// incl. instances, one frame). At each patch: a pile, a stallion grazing (the ghost on: hiding in the weed), the whole
// wild herd of 7 pulled in round it, the penguin hidden 3 m off (the view leans in), 8 headings x 2 pitches, surface and
// under. Plus the same herd pulled to the pier with the cowboys (part 4's busiest place). Budget 600k / 260.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'scuba');
  await L.setup(page);
  let WT = 0, WC = 0, wAt = '';
  const progs0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  for (let pi = 0; pi < 3; pi++) {
    const info = await page.evaluate((pi) => {
      const d = window.__dive, P = d.P, v = window.__v, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak, st = parts.stallion;
      for (let k = 0; k < 300 && sn.visit; k++) v.run(1);
      for (const p of g.piles) if (p) g.clear(p);
      const lip = g.lips[pi][0];
      for (let k = 0; k < 6; k++) { P.pos.set(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); P.vel.set(0, 0, 0); d.step(1 / 30); }
      g.set(6); for (let k = 0; k < 4; k++) g.drop(P);
      if (!sn.visit) sn.arriveNow(0.05);
      v.run(16, () => sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1);
      const hh = sn.visit && sn.visit.h;
      // the herd round it, all in view
      st.wild.forEach((w, i) => { if (w === hh) return; const a = i * 0.9; w.pos.set(lip.x + lip.dx * 7 + Math.sin(a) * 6, -2, lip.z + lip.dz * 7 + Math.cos(a) * 6); w.tgt.copy(w.pos); });
      return { graze: !!hh && sn.visit.state, lip: [lip.x, lip.z, lip.dx, lip.dz] };
    }, pi);
    for (const depth of [-0.35, -2.2]) for (const pitch of [0, -0.45]) for (let k = 0; k < 8; k++) {
      await page.evaluate(([lip, depth, pitch, k]) => {
        const d = window.__dive, P = d.P, sn = window.__ch3.parts.sneak, st = window.__ch3.parts.stallion;
        const [x, z, dx, dz] = lip, yaw = Math.atan2(dx, dz) + (k - 4) * 0.785 / 2;
        for (let i = 0; i < 40; i++) {
          P.pos.set(x - dx * 3, depth, z - dz * 3); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250;
          if (sn.visit) sn.visit.alarm = 0;
          for (const w of st.wild) if (!w.owner) { w.vel.set(0, 0, 0); }
          d.step(1 / 30);
        }
      }, [info.lip, depth, pitch, k]);
      await page.waitForTimeout(120);
      const r = await perFrame();
      if (r.tri > WT) { WT = r.tri; wAt = `patch ${pi} depth ${depth} pitch ${pitch} k ${k}`; } WC = Math.max(WC, r.calls);
    }
    const g = await page.evaluate(() => { const sn = window.__ch3.parts.sneak; return { visit: sn.visit && sn.visit.state, ghost: !!sn.look(window.__dive.P)?.ghost, vis: window.__ch3.parts.stallion.wild.filter((w) => w.group.visible).length }; });
    console.log(`patch ${pi}`, JSON.stringify(info), JSON.stringify(g), 'worst so far', WT, WC);
  }
  // the pier, the herd pulled in front of the cowboys
  const pier = await page.evaluate(() => window.__dive.world.landmarks.pier);
  for (const yaw of [0, 1.57, 3.14, 4.71]) {
    await page.evaluate(([pier, yaw]) => {
      const d = window.__dive, P = d.P, st = window.__ch3.parts.stallion;
      for (let i = 0; i < 40; i++) {
        P.pos.set(pier.x, -0.35, pier.z - 6); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 250;
        st.wild.forEach((w, j) => { if (w.owner) return; w.pos.set(pier.x + Math.sin(yaw + (j - 3) * 0.25) * 9, -2, pier.z - 6 + Math.cos(yaw + (j - 3) * 0.25) * 9); w.vel.set(0, 0, 0); w.tgt.copy(w.pos); });
        d.step(1 / 30);
      }
    }, [pier, yaw]);
    await page.waitForTimeout(120);
    const r = await perFrame();
    if (r.tri > WT) { WT = r.tri; wAt = `pier yaw ${yaw}`; } WC = Math.max(WC, r.calls);
  }
  const progs1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wAt, 'calls', WC, 'programs', progs0, '->', progs1);
  L.check('part 5 busiest views within 600k triangles', WT <= 600000, `${WT} @ ${wAt}`);
  L.check('part 5 busiest views within 260 draw calls', WC <= 260, `${WC}`);
  L.check('no shader program compiled after the dive started (ghost, shimmer, bait warmed at the title)', progs1 === progs0, `${progs0} -> ${progs1}`);
  L.summary(h);
};
