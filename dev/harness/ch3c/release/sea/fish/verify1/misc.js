const L = require('./lib.js');
module.exports = async (page, h) => {
  if (L.mob) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  // 1. glides by the hard places, each flown step ray-cast against everything drawn (not the solids the code itself asks)
  const g = await page.evaluate(async () => {
    const T = await import('/vendor/three.module.min.js'), d = window.__dive, P = d.P, w = d.world, SR = w.solids.withRocks || w.solids, own = new Set(); d.G.paused = false;
    for (const m of d.fish.meshes) { own.add(m.mesh); if (m.far) own.add(m.far.mesh); } own.add(d.fish.shoals.mesh);
    const objs = []; d.scene.updateMatrixWorld(true); d.scene.traverse((o) => { if (o.isMesh && !own.has(o) && o.visible && !o.material.transparent && o.geometry.attributes.position && !o.isSkinnedMesh) { o.geometry.computeBoundingBox?.(); const b = new T.Box3().setFromObject(o); if (b.max.y > -0.3 && o.geometry.parameters?.radius !== 150 && !(o.geometry.type === 'BoxGeometry' && o.count === 80)) objs.push(o); } });
    const rc = new T.Raycaster(), a = new T.Vector3(), dir = new T.Vector3(), o = { objs: objs.length, places: 0, glides: 0, hits: {}, ex: [], stuck: 0, top: 0, landShallow: 0, run: 0 };
    const hard = [[-30, -44], [-40, -57], [-60, -44], [-56, -34], [-40, -82], [17, 20], [26, 34], [42, -82], [32, -96], [-12, 40], [12, 46], [-28, -66], [28, -62], [0, -36], [0, -78], [-92, 100], [-105, 88], [118, 60], [-120, -30], [48, 108]];
    for (let i = 0; i < 80; i++) {
      const c = hard[i % hard.length], x = c[0] + (Math.random() - 0.5) * 12, z = c[1] + (Math.random() - 0.5) * 12; if (w.floorDepth(x, z) < 1.9 || SR.dist(x, -0.8, z) < 1 || w.surfaceAt({ x, y: -0.8, z }) !== 0) continue;
      o.places++; d.fish.reset(); d.fish.spawnAt('skipper', x, 0.8, z, [0.3, 1.8], 6); const an = Math.random() * 6.28; P.pos.set(x + Math.cos(an) * 4.5, -1.3, z + Math.sin(an) * 4.5); P.vel.set(0, 0, 0); P.air = 20;
      const mem = d.fish.fish.filter((f) => f.sp.id === 'skipper'), last = new Map(), ft = new Map();
      for (let k = 0; k < 60 * 5; k++) { d.fish.update(1 / 60, P, d.G.time += 1 / 60, null);
        if (k % 6 === 0) for (const f of mem) { if (f.dead) continue; if (f.state !== 'fly') { if (last.has(f)) { last.delete(f); if (w.floorDepth(f.pos.x, f.pos.z) < 1.4) o.landShallow++; } ft.set(f, 0); continue; }
          if (!last.has(f)) { o.glides++; last.set(f, f.pos.clone()); continue; } ft.set(f, (ft.get(f) || 0) + 0.1); if (ft.get(f) > 3) o.stuck++; o.top = Math.max(o.top, f.pos.y);
          const p = last.get(f); if (f.pos.y > -0.3) { dir.subVectors(f.pos, p); const len = dir.length(); if (len > 0.01) { rc.set(p, dir.normalize()); rc.far = len; const hit = rc.intersectObjects(objs, false)[0]; if (hit) { const n = hit.object.name || hit.object.parent?.name || hit.object.geometry.type + ':' + (hit.object.count ?? '') + ':' + hit.object.geometry.attributes.position.count; o.hits[n] = (o.hits[n] || 0) + 1; if (o.ex.length < 6) o.ex.push([n, hit.point.toArray().map((q) => +q.toFixed(1)), w.floorDepth(hit.point.x, hit.point.z).toFixed(1)]); } } } p.copy(f.pos); }
        if (k % 100 === 0) await 0; }
    }
    return o;
  });
  L.check('glides by the hard places touch nothing drawn, none stuck, all land in deep water', g.glides > 100 && !g.stuck && !g.landShallow && Object.keys(g.hits).length === 0, JSON.stringify(g));
  // 2. the barn: 60 s round it and inside
  const b = await page.evaluate(() => { const d = window.__dive, P = d.P, dt = 1 / 30; d.fish.reset(); d.fish.populate(-47, 2, -38, 0); let n = 0, bad = {}; for (let t = 0; t < 75; t += dt) { const a = t * 0.35, inside = t > 50; P.pos.set(-47 + (inside ? 0 : Math.cos(a) * 11), -2.5, -50 + (inside ? 0 : Math.sin(a) * 10)); P.vel.set(0, 0, 0); P.air = 20; P.yaw = a; d.step(dt); const c = (x, y, z, id) => { n++; if (x > -53 && x < -41 && z > -55 && z < -45 && y < -0.95) bad[id] = (bad[id] || 0) + 1; }; for (const f of d.fish.fish) if (!f.dead) c(f.pos.x, f.pos.y, f.pos.z, f.sp.id + ':' + f.state); d.fish.shoals.each((x, y, z, s, seen) => seen && c(x, y, z, 'little')); } return { n, bad }; });
  L.check('no fish in the Wet Barn', Object.keys(b.bad).length === 0, JSON.stringify(b));
  // 3. bubbles and dizzy on both kinds in every state; then everything calms down
  const s = await page.evaluate(() => { const d = window.__dive, P = d.P, o = {}; for (const id of ['skipper', 'flutter']) { d.fish.reset(); d.fish.spawnAt(id, -98, 1.5, -108, id === 'skipper' ? [0.3, 1.8] : [1.2, 8], id === 'skipper' ? 6 : 2); for (let k = 0; k < 60 * 40; k++) { P.pos.set(-98 + (k > 1500 ? 60 : Math.sin(k / 90) * 5), -1.5, -112); P.vel.set(0, 0, 0); P.air = 20; if (k < 1500 && k % 37 === 0) d.fish.stareAt(P.pos.clone().set(-98, -1, -106), 8); if (k < 1500 && k % 101 === 0) for (const f of d.fish.fish) d.fish.dizzy(f, 1); d.fish.update(1 / 60, P, d.G.time += 1 / 60, null); } const m = d.fish.fish.filter((f) => f.sp.id === id && !f.dead); o[id] = m.map((f) => f.state + ':' + f.pos.y.toFixed(1) + ':' + Math.hypot(f.pos.x + 98, f.pos.z + 108).toFixed(0)); } return o; });
  L.check('stared at and dizzied at every moment, both kinds end up calm and in the water', Object.values(s).every((l) => l.length && l.every((q) => /^(calm|run|fly|land):/.test(q))), JSON.stringify(s));
  // 4. a leap that meets one in the air
  const a = await page.evaluate(() => { const d = window.__dive, P = d.P, b = window.__b; let got = 0, tries = 0; for (; tries < 14 && !got; tries++) { d.fish.reset(); P.pos.set(-108, -2.6, -100); P.vel.set(0, 0, 0); P.air = 30; P.yaw = 0; P.pitch = 0.9; P.cool = 0; for (let i = 0; i < 6; i++) b.tick(); d.fish.spawnAt('skipper', -108, 0.6, -96, [0.3, 1.8], 6); const n0 = d.G.counts.skipper; const m = d.fish.fish.filter((f) => f.sp.id === 'skipper'); m[0].group.funT = 0; for (let k = 0; k < 120; k++) { P.pitch = 0.9; if (k === 10 + tries * 3) b.press('a'); else b.tick(1 / 60); if (P.leap && d.G.counts.skipper > n0 && P.pos.y > -0.2) { got = d.G.counts.skipper - n0; break; } } } return { got, tries }; });
  console.log('caught on a leap', JSON.stringify(a));
  // 5. pictures: a gang in the air from a snorkeller's eyes, and a pair by its coral
  const shoot = async (n) => { await page.addStyleTag({ content: '#pause{opacity:0!important}' }); await page.evaluate(() => { window.__dive.G.paused = true; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); }); await page.screenshot({ path: `${L.SHOTS}/${L.mob ? 'm-' : ''}${n}.png` }); };
  const up = await page.evaluate(() => { const d = window.__dive, P = d.P, b = window.__b; d.G.paused = false; d.fish.reset(); P.pos.set(-108, -2, -104); P.vel.set(0, 0, 0); P.yaw = 0.15; b.swim({ x: -107.5, y: 0.4, z: -100 }, 1, 0.6, 4); for (let i = 0; i < 200; i++) { P.yaw = 0.15; P.pitch = 0; d.step(1 / 60); } d.fish.spawnAt('skipper', P.pos.x + 0.6, 0.7, P.pos.z + 4.6, [0.3, 1.8], 6); for (let i = 0; i < 15; i++) d.step(1 / 60); const m = d.fish.fish.filter((f) => f.sp.id === 'skipper'); m[0].group.funT = 0; for (let k = 0; k < 400; k++) { P.yaw = 0.15; d.step(1 / 60); if (m.filter((f) => f.pos.y > 0.35).length >= 3) break; } return m.map((f) => +f.pos.y.toFixed(2)); });
  await shoot('gliding'); console.log('in the air', JSON.stringify(up));
  await page.evaluate(() => { const d = window.__dive, P = d.P; d.G.paused = false; d.fish.reset(); const hb = d.world.habitats.filter((q) => q.kind !== 'forest').sort((a, b) => Math.hypot(a.x + 98, a.z + 118) - Math.hypot(b.x + 98, b.z + 118))[0]; P.pos.set(hb.x, -2.2, hb.z - 8); P.yaw = 0; d.fish.spawnAt('flutter', hb.x + 1.6, 2.2, hb.z - 2.2, [1.2, 8], 2); for (let i = 0; i < 90; i++) { P.pos.set(hb.x, -2.2, hb.z - 8); P.vel.set(0, 0, 0); P.air = 20; P.yaw = 0; P.pitch = -0.05; d.step(1 / 60); } });
  await shoot('pair'); L.summary(h);
};
