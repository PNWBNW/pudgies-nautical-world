// MAP=reef|rime|waterville AT=x,y,z,yaw SIZE=laptop|land|up CLOUDS=n GLOW=0|1 R=2.3 TAG=name TIMES=0.1,0.3,1,2,3 : the hit and what follows, diver held in the cloud
const L = require('./lib.js'), P = __dirname + '/shots/', E = process.env;
module.exports = async (page, h) => {
  const map = E.MAP || 'reef', size = E.SIZE || 'laptop', tag = E.TAG, at = (E.AT || '0,-10,30,0').split(',').map(Number);
  await page.setViewportSize({ width: L.SIZES[size][0], height: L.SIZES[size][1] });
  await L.seed(page, h, map);
  if (await page.evaluate(() => window.__dive.mapId) !== map) throw new Error('wrong map');
  await page.evaluate(([at, glow, r, n, off]) => {
    const d = window.__dive, { P, G, fx } = d;
    document.body.classList.add('upright-ok');
    G.chosen = 'scuba'; d.startDive(); G.journal = true;   // (the frame loop stands still: this drives it)
    let s = 1; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;   // the same cloud before and after
    window.T = { hold() { P.pos.set(at[0], at[1], at[2]); P.vel.set(0, 0, 0); P.yaw = at[3]; P.pitch = -0.05; P.air = 90; P.stunT = 0; },
      run(t, dt = 1 / 30) { for (let i = 0, c = Math.round(t / dt); i < c; i++) { T.hold(); d.step(dt); T.hold(); } },
      draw() { if (d.ink) d.ink.render(); else d.renderer.render(d.scene, d.camera); },
      hit() { for (let i = 0; i < n; i++) { const a = i * 2.4, q = i ? 2.6 : 0; fx.ink(P.pos.clone().addScaledVector(P.fwd, off).add({ x: Math.cos(a) * q, y: (i % 2) * 0.8, z: Math.sin(a) * q }), P.fwd.clone().multiplyScalar(0.01), r, glow); }
        d.fish.onEvent('ink', { pos: P.pos.clone(), sp: d.ALL_SPECIES[0] }); } };
    T.run(3);
  }, [at, +(E.GLOW || 0), +(E.RAD || 2.3), +(E.CLOUDS || 1), +(E.OFF || 0)]);
  await page.waitForTimeout(3500);   // the opening toasts go
  // twice: with everything on, and the sea alone (for how dark the cloud makes it)
  const shot = async (name, dt = 0, hit = false) => {   // (stepped and drawn in one go, as a frame is)
    await page.evaluate(([dt, hit]) => { document.getElementById('hud').style.visibility = 'hidden'; if (hit) T.hit(); T.run(dt); T.draw(); }, [dt, hit]); await page.waitForTimeout(60);
    await page.screenshot({ path: `${P}${tag}-${name}-sea.png` });
    await page.evaluate(() => { document.getElementById('hud').style.visibility = ''; T.draw(); });
    await page.waitForTimeout(60); await page.screenshot({ path: `${P}${tag}-${name}.png` });
  };
  await page.evaluate(() => { document.getElementById('story').style.display = 'none'; });   // (the clue card, out of the way of the picture)
  await shot('none');
  let was = 0;
  for (const t of (E.TIMES || '0.1,0.3,1,2,3').split(',').map(Number)) {
    await shot(t, t - was, !was); was = t; console.log(tag, t, JSON.stringify(await page.evaluate(() => ({ inkT: +__dive.P.inkT.toFixed(2), k: document.getElementById('inkblind').dataset.k, lock: !!__dive.G.lock, calls: __dive.renderer.info.render.calls, tris: __dive.renderer.info.render.triangles }))));
  }
};
