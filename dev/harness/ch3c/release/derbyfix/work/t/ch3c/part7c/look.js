// close looks at the folk in the water (DPR 1): node harness.js ch3c/part7c/look.js
const L = require('../part7/lib.js');
const SH = __dirname + '/shots/';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const step = process.env.STEP || 'arrive';
  await L.gotoWV(page, h, step === 'mend' ? L.seed7() : L.seedStep(step, { talked: step === 'arrive' ? [] : ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  if (process.env.HIDE !== '0') await page.evaluate(() => { window.__hideMe = true; });
  const view = async (name, id, dist, y, side = 0, pitch = -0.05, frames = 40) => {
    const w = await page.evaluate(([id]) => { const f = window.__ch3.parts.cowboys.folk[id]; return { x: f.spot.x, z: f.spot.z, hx: f.home.x, hz: f.home.z }; }, [id]);
    const a = side, x = w.x + Math.sin(a) * dist, z = w.z + Math.cos(a) * dist;
    await page.evaluate(([x, y, z, yaw, pitch, n]) => { const d = window.__dive, P = d.P; if (y > -0.6) { for (let i = 0; i < 6; i++) { P.pos.set(x, -2.5, z); P.vel.set(0, 0, 0); d.step(1 / 30); } } for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; d.step(1 / 30); } if (window.__ch3.parts.story.open) window.__ch3.parts.story.hide(); d.penguin.body.visible = !window.__hideMe; }, [x, y, z, Math.atan2(w.x - x, w.z - z), pitch, frames]);
    await page.waitForTimeout(150);
    await page.screenshot({ path: SH + name + '.png' });
    await L.run(page, 0.25);
    await page.screenshot({ path: SH + name + '-b.png' });
  };
  if (step === 'gallery') {
    // Barnaby and Jinx (swimmers) and Hollis (treading) set out in open water by the spawn, seen from the side
    await page.evaluate(() => { const cb = window.__ch3.parts.cowboys, sp = { x: 30, z: -118 }; window.__sp = sp;
      cb.place('barnaby', { x: sp.x + 30, z: sp.z + 6, yaw: 1.57, hx: sp.x + 6, hy: -2.6, hz: sp.z + 5, wander: 0 });
      cb.place('jinx', { x: sp.x + 30, z: sp.z + 9, yaw: 1.57, hx: sp.x + 6, hy: -2.4, hz: sp.z + 7.4, wander: 0 });
      cb.setIdle('jinx', 'hard');
      const s3 = window.__ch3.ch3.s; s3.step = 'grapes'; s3.talked = s3.talked.filter((t) => t !== 'hello');   // (her wave, with no hello card)
      cb.place('hattie', { x: sp.x + 6, z: sp.z + 10.5, yaw: Math.PI, turn: true }); });
    for (const [nm, dx, dz, y, yaw] of [['g-swim-side', 6.3, 1.2, -2.4, 0], ['g-swim-front', 9.5, 6.2, -2.4, -Math.PI / 2], ['g-swim-above', 6, 2.0, -0.4, 0], ['g-wave', 6.6, 7.6, -0.4, 0]]) {
      await page.evaluate(([dx, dz, y, yaw]) => { const d = window.__dive, P = d.P, sp = window.__sp; for (let i = 0; i < 40; i++) { P.pos.set(sp.x + dx, y, sp.z + dz); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = y > -1 ? -0.5 : 0; d.step(1 / 30); } d.penguin.body.visible = false; }, [dx, dz, y, yaw]);
      await page.waitForTimeout(150); await page.screenshot({ path: SH + nm + '.png' }); await L.run(page, 0.2); await page.screenshot({ path: SH + nm + '-b.png' });
    }
  } else if (step === 'mend') {
    await view('m-hattie', 'hattie', 5, -0.35, 0.4);
    await view('m-dusty-below', 'dusty', 7, -3.2, 2.0, -0.1);
    await view('m-dusty-up', 'dusty', 4.5, -0.35, 2.0);
    await view('m-jinx-below', 'jinx', 6, -3.0, 1.0, -0.15);
    await view('m-kids', 'pip', 6, -2.5, 3.0, -0.05);
  } else {
    await view('hattie', 'hattie', 2.8, -0.35, Math.PI - 0.4);
    await view('hollis', 'hollis', 2.6, -0.35, Math.PI + 0.3);
    await view('kids-up', 'pip', 3.5, -0.35, Math.PI + 0.2, -0.05, 120);
    await view('kids-below', 'tumble', 7, -1.1, Math.PI * 0.5, -0.05);
    await view('dusty-below', 'dusty', 2.2, -4.4, -1.7, 0.0);
    await view('dusty-up', 'dusty', 2.2, -2.75, -1.7, 0.0, 100);
  }
  L.summary(h);
};
