// verify1 (exit 3): from the hiding spot, the visiting stallion's ghost is tinted toward its coat: measurably nearer the
// coat than white, for EVERY coat (the visitor's coat is switched in place, the ghost must follow), on screen. On-screen
// colour: the frame held still, the ghost on vs off; its own colour unmixed from the blend in linear light (the ink's
// target blends linear), then compared in sRGB with the coat's body colour and with white.
const V5 = require('../../part5/verify1/vlib.js');
const L = require('../lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const pi = +(process.env.PATCH || 1);
  await V5.gotoWV(page, h, V5.seedV('catch', { grapes: 3, talked: ['hello', 'hattie', 'dusty', 'tip-creep'] }));
  await V5.dive(page, 'snorkel'); await V5.setup(page);
  const s0 = await page.evaluate((pi) => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V;
    B.seedRand(31 + pi); B.parts.stallion.reroll(1300 + pi);
    const Wp = g.patches[pi];
    for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
    for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
    const pile = g.piles[pi]; if (!pile) return { err: 'no pile' };
    let H = null, best = -1;
    for (let a = 0; a < 48; a++) { const x = pile.x + Math.cos(a / 48 * 6.283) * 6.5, z = pile.z + Math.sin(a / 48 * 6.283) * 6.5, dd = w.weedDensity(x, z); if (dd > best) { best = dd; H = new V(x, -0.35, z); } }
    B.go(H, 0.5, 0.5, 15, 0.4);
    let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 40) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
    if (!(sn.visit && sn.visit.state === 'graze')) return { err: 'no graze' };
    const hb = sn.visit.h;
    for (let i = 0; i < 45; i++) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.face(hb.pos, 0.3); B.tick(); }
    window.__H = H;
    return { coat: hb.coat, hidden: sn.isHidden(P), k: sn.look(P).ghost };
  }, pi);
  console.log(JSON.stringify(s0));
  if (s0.err) { L.check('set up', false, s0.err); L.summary(h); return; }
  L.check(`hidden in the weed, ghost on (k ${s0.k})`, s0.hidden && s0.k > 0.9);
  const coats = await page.evaluate(() => import('./js/stallion.js').then((m) => Object.fromEntries(Object.entries(m.COATS).map(([k, v]) => [k, [(v.body >> 16) & 255, (v.body >> 8) & 255, v.body & 255]]))));
  const realCoat = s0.coat;
  const order = [realCoat, ...Object.keys(coats).filter((c) => c !== realCoat)];
  for (const coat of order) {
    // switch the visitor's coat (the ghost must re-tint on its own), run a few frames held at the hiding spot
    const m = await page.evaluate((coat) => {
      const d = window.__dive, P = d.P, B = window.__v, sn = B.parts.sneak, hb = sn.visit && sn.visit.h;
      if (!hb) return { err: 'visit gone' };
      hb.coat = coat;
      for (let i = 0; i < 6; i++) { P.pos.copy(window.__H); P.vel.set(0, 0, 0); P.air = 30; B.face(hb.pos, 0.3); B.tick(); }
      const gh = d.scene.getObjectByName('ch3-stallion-ghost');
      const c = gh.material.color.clone().convertLinearToSRGB();
      return { mat: [c.r, c.g, c.b].map((v) => Math.round(v * 255)), op: gh.material.opacity, vis: gh.visible, state: sn.visit.state };
    }, coat);
    if (m.err) { L.check(`${coat}: still visiting`, false, m.err); break; }
    await L.freeze(page);
    const A = await L.canvasShot(page);
    await page.evaluate(() => { window.__dive.scene.getObjectByName('ch3-stallion-ghost').visible = false; });
    const N = await L.canvasShot(page);
    await page.evaluate((hex) => { const g = window.__dive.scene.getObjectByName('ch3-stallion-ghost'); g.visible = true; window.__kc = g.material.color.clone(); g.material.color.setRGB(hex[0] / 255, hex[1] / 255, hex[2] / 255, 'srgb'); }, coats[coat]);
    const Cc = await L.canvasShot(page);
    await page.evaluate(() => { const g = window.__dive.scene.getObjectByName('ch3-stallion-ghost'); g.material.color.setRGB(1, 1, 1, 'srgb'); });
    const Cw = await L.canvasShot(page);
    await page.evaluate(() => { const g = window.__dive.scene.getObjectByName('ch3-stallion-ghost'); g.material.color.copy(window.__kc); });
    await L.redraw(page);
    if (coat === realCoat || coat === 'midnight' || coat === 'sunpatch' || coat === 'mist') require('fs').writeFileSync(`${__dirname}/shots/ghost2-${coat}${mobile ? '-m' : ''}.png`, A);
    await L.thaw(page);
    const r = await page.evaluate(async ([a, nb, op, cc, cw]) => {
      const load = async (b64) => { const res = await fetch('data:image/png;base64,' + b64); const bm = await createImageBitmap(await res.blob()); const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return g.getImageData(0, 0, bm.width, bm.height); };
      const [A, N, CC, CW] = await Promise.all([a, nb, cc, cw].map(load));
      const sm = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const srgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
      let n = 0; const s = [0, 0, 0];
      for (let i = 0; i < A.data.length; i += 4) {
        if (Math.max(Math.abs(A.data[i] - N.data[i]), Math.abs(A.data[i + 1] - N.data[i + 1]), Math.abs(A.data[i + 2] - N.data[i + 2])) <= 10) continue;
        n++; for (let k = 0; k < 3; k++) { const g = (A.data[i + k] - (1 - op) * N.data[i + k]) / op; s[k] += Math.max(0, Math.min(255, g)); sm[0][k] += A.data[i + k]; sm[1][k] += CC.data[i + k]; sm[2][k] += CW.data[i + k]; sm[3][k] += N.data[i + k]; }
      }
      return { n, ghost: s.map((v) => Math.round(v / Math.max(1, n))), comp: sm.map((q) => q.map((v) => Math.round(v / Math.max(1, n)))) };
    }, [A, N, Cc, Cw].map((b) => b.toString('base64')).concat([]).slice(0, 2).concat([m.op]).concat([Cc.toString('base64'), Cw.toString('base64')]));
    const body = coats[coat], W = [255, 255, 255], dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const dc = dist(r.ghost, body), dw = dist(r.ghost, W), mc = dist(m.mat, body), mw = dist(m.mat, W);
    const [cA, cC, cW, cN] = r.comp, ec = dist(cA, cC), ew = dist(cA, cW);
    console.log(JSON.stringify({ coat, body, mat: m.mat, op: +m.op.toFixed(2), px: r.n, screen: r.ghost, dc: +dc.toFixed(0), dw: +dw.toFixed(0), composite: cA, asCoat: cC, asWhite: cW, behind: cN, ec: +ec.toFixed(0), ew: +ew.toFixed(0) }));
    L.check(`${coat}: on screen the blend is nearer a coat-coloured ghost's than a white ghost's (${ec.toFixed(0)} vs ${ew.toFixed(0)})`, ec < ew);
    L.check(`${coat}: the ghost draws (${r.n} px)`, r.n > 100);
    L.check(`${coat}: material nearer its coat than white (${mc.toFixed(0)} vs ${mw.toFixed(0)})`, mc < mw);
    // (the 50% unmix is info only: the ghost overlaps itself, so the blend is stronger than one 50% layer)
  }
  L.summary(h);
};
