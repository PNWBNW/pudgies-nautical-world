// verify3/perf3.js — Waterville's busiest views with part 5 in play (submitted triangles and draw calls per frame,
// counted at the GL calls, the vfy/perf-rime.js way). Views: hidden at each patch with a visitor grazing (ghost on) and
// a pile; each flat; the whole wild herd pulled round a grazing visitor near the pier (the folk there too); the pier and
// the barn; from the surface over each patch. 8 headings x 2 pitches each. Budget 600k / 260.
const L = require('./v3.js');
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
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls, progs: window.__dive.renderer.info.programs.length })); }); }));
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const progs0 = (await perFrame()).progs;
  const at = async (label, x, y, z, setup) => {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.45]) for (let k = 0; k < 8; k++) {
      const yaw = (k / 8) * Math.PI * 2;
      await page.evaluate(([x, y, z, yaw, pitch, setup]) => {
        const d = window.__dive, P = d.P; d.input.state.enabled = false;
        if (setup) window.__setup[setup]();
        for (let i = 0; i < 30; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; if (setup) window.__setup[setup](true); d.step(1 / 30); }
      }, [x, y, z, yaw, pitch, setup || null]);
      await page.waitForTimeout(120);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    console.log(label.padEnd(30), 'worst tri', wt, 'calls', wc);
  };
  const info = await page.evaluate(() => {
    const d = window.__dive, P = d.P, Q = window.__q, c = window.__ch3, g = c.parts.grapes, sn = c.parts.sneak, st = c.parts.stallion, W = c.C.L;
    window.__setup = {};
    const visitAt = (pi) => {
      const lip = g.lips[pi][Math.floor(g.lips[pi].length / 2)];
      for (let i = 0; i < 40 && sn.visit; i++) Q.run(1);
      g.piles.forEach((p) => p && g.clear(p));
      if (c.ch3.s.step !== 'catch') c.ch3.setStep('catch');
      for (let k = 0; k < 3; k++) { P.pos.set(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5); P.vel.set(0, 0, 0); d.step(1 / 30); }
      g.set(6); for (let k = 0; k < 6; k++) g.drop(P);
      for (let k = 0; k < 3; k++) { P.pos.set(lip.x + lip.dx * 40, -0.4, lip.z + lip.dz * 40); d.step(1 / 30); }
      if (!sn.visit) sn.arriveNow(0.05);
      Q.run(16, () => sn.visit && sn.visit.state === 'graze'); Q.run(0.5);
      const Wp = g.patches[pi], ux = Wp.x - lip.x, uz = Wp.z - lip.z, un = Math.hypot(ux, uz);
      return { x: lip.x + ux / un * 4.5, z: lip.z + uz / un * 4.5, lx: lip.x, lz: lip.z, ok: !!(sn.visit && sn.visit.state === 'graze') };
    };
    window.__visitAt = visitAt;
    // keep a grazing visitor from eating up or bolting while we measure
    window.__setup.keep = () => { const v = sn.visit; if (v) { v.alarm = 0; v.eatT = 0; } };
    // pull every free wild stallion round a point (they wander from there)
    window.__setup.herd = (keep) => { const v = sn.visit; if (v) { v.alarm = 0; v.eatT = 0; } if (keep) return; const pt = window.__herdAt; st.wild.forEach((hh, i) => { if (hh.owner) return; const a = (i / 7) * Math.PI * 2; hh.pos.set(pt.x + Math.cos(a) * 6, -2.2, pt.z + Math.sin(a) * 6); }); };
    const folk = c.parts.cowboys && c.parts.cowboys.folk ? Object.keys(c.parts.cowboys.folk) : [];
    return { flats: W.flats.map((f) => [f.x, f.z]), weeds: W.weeds.map((w) => [w.x, w.z]), pier: W.pier ? [W.pier.x, W.pier.z] : null, barn: W.barn ? [W.barn.x, W.barn.z] : null, folk };
  });
  console.log('info', JSON.stringify(info));
  for (let pi = 0; pi < 3; pi++) {
    const v = await page.evaluate((pi) => window.__visitAt(pi), pi);
    await at(`patch ${pi} hidden, visitor`, v.x, -0.35, v.z, 'keep');
    await at(`patch ${pi} 2m deep, visitor`, v.x, -2, v.z, 'keep');
    await page.evaluate((v) => { window.__herdAt = { x: v.lx, z: v.lz }; }, v);
    await at(`patch ${pi} herd of 7 + visitor`, v.x, -0.35, v.z, 'herd');
    await at(`flat ${pi}`, info.flats[pi][0], -0.4, info.flats[pi][1], 'keep');
    console.log('visit ok', v.ok);
  }
  if (info.pier) { await page.evaluate((p) => { window.__herdAt = { x: p[0], z: p[1] - 12 }; }, info.pier); await at('pier, herd pulled near', info.pier[0], -0.4, info.pier[1] - 14, 'herd'); }
  if (info.barn) await at('barn', info.barn[0], -0.4, info.barn[1]);
  const progs1 = (await perFrame()).progs;
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, 'programs', progs0, '->', progs1);
  L.check('busiest Waterville view under 600k triangles', WT < 600000, `${WT} @ ${wtAt}`);
  L.check('busiest Waterville view under 260 draw calls', WC < 260, `${WC} @ ${wcAt}`);
  L.summary(h);
};
