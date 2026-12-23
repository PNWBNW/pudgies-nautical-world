// Verifier 2: prefers-reduced-motion (emulated before load). For arrive and mend: every folk out of the saddle keeps
// exactly the same position, rotation and stroke influences over 3 s of game frames AND 1.5 s of the page's own
// frames (requestAnimationFrame), with you near (Hattie turned to you already) and far. A swimmer still comes up to
// talk (you at the top beside their spot) and then floats still; TALK reaches them up there.
// node harness.js ch3c/part7c/verify2/calm2.js [--mobile]
const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let first = true;
  for (const step of ['arrive', 'mend']) {
    const save = step === 'mend' ? L.seed7({ mended: 1 }) : L.seedStep('arrive', { talked: [] });
    if (first) { first = false; await L.gotoWV(page, h, save); } else { await page.evaluate((s) => localStorage.setItem('deep-breath-v1', JSON.stringify(s)), save); await page.reload(); await L.ready(page); await page.waitForTimeout(300); }
    await L.dive(page, 'snorkel');
    await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
    await L.setup(page);
    const calm = await page.evaluate(() => window.__ch3.C.calm());
    L.check(`${step}: C.calm() is on under prefers-reduced-motion`, calm === true);
    const sig = () => page.evaluate(() => Object.fromEntries(window.__ch3.parts.cowboys.list.filter((f) => f.on && !f.rider).map((f) => [f.id, [f.mesh.position.x, f.mesh.position.y, f.mesh.position.z, f.mesh.rotation.x, f.mesh.rotation.y, f.mesh.rotation.z, f.infl[0], f.infl[1], f.pose].map((x) => (typeof x === 'number' ? +x.toFixed(6) : x))])));
    // near Hattie (her turn finishes first), then far
    for (const where of ['near', 'far']) {
      await page.evaluate((where) => { const d = window.__dive, P = d.P, c3 = window.__ch3, f = c3.parts.cowboys.folk.hattie, sp = c3.C.L.spawn;
        const x = where === 'near' ? f.spot.x + 4 : sp.x, z = where === 'near' ? f.spot.z - 2 : sp.z;
        for (let i = 0; i < 240; i++) { P.pos.set(x, -0.4, z); P.vel.set(0, 0, 0); d.step(1 / 30); } if (c3.parts.story.open) c3.parts.story.hide(); }, where);
      const a = await sig();
      await page.evaluate(() => { const d = window.__dive, P = d.P, p = P.pos.clone(); for (let i = 0; i < 90; i++) { P.pos.copy(p); P.vel.set(0, 0, 0); d.step(1 / 30); } });
      const b = await sig();
      await page.waitForTimeout(1500);   // (the page's own frames)
      const c = await sig();
      const moved = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]) || JSON.stringify(a[k]) !== JSON.stringify(c[k]));
      L.check(`${step} (${where}): ${Object.keys(a).length} folk out of the saddle exactly still (position, rotation, strokes) over 3 s game + 1.5 s page frames`, Object.keys(a).length >= 5 && moved.length === 0, moved.map((k) => k + ' ' + JSON.stringify(a[k]) + ' -> ' + JSON.stringify(b[k]) + ' -> ' + JSON.stringify(c[k])).join(' | '));
    }
    // a swimmer comes up to talk and floats still
    const id = step === 'mend' ? 'barnaby' : 'pip';
    const r = await page.evaluate((id) => { const d = window.__dive, P = d.P, c3 = window.__ch3, f = c3.parts.cowboys.folk[id];
      for (let i = 0; i < 150; i++) { P.pos.set(f.spot.x - 1.6, -0.4, f.spot.z - 1.2); P.vel.set(0, 0, 0); d.step(1 / 30); }
      const got = c3.C.act.best === f.row && c3.C.act.word === 'TALK';
      const s = () => [f.mesh.position.x, f.mesh.position.y, f.mesh.position.z, f.mesh.rotation.x, f.mesh.rotation.y, f.mesh.rotation.z, f.infl[0], f.infl[1]].map((x) => +x.toFixed(4)).join(',');
      const a = s(); for (let i = 0; i < 60; i++) { P.pos.set(f.spot.x - 1.6, -0.4, f.spot.z - 1.2); P.vel.set(0, 0, 0); d.step(1 / 30); } const b = s();
      return { got, u: f.u, pose: f.pose, a, b, y: f.mesh.position.y, water: f.water };
    }, id);
    L.check(`${step}: ${id} comes up (u=1, treading) for you at the top, TALK reaches, and floats still up there`, r.got && r.u === 1 && r.pose === 'tread' && r.a === r.b, JSON.stringify(r));
  }
  L.summary(h);
};
