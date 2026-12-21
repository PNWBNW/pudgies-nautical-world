// Numbers for NOTES.md: draw calls for a derby of six, the bounds over every pose, the cost of update(). node check.js
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const LAB = __dirname, GAME = '/home/user/ch3-build';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
  await ctx.route('http://lab.local/**', (r) => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname);
    const f = p === '/js/stallion.js' ? path.join(LAB, 'stallion.js') : p.startsWith('/js/') || p.startsWith('/vendor/') ? path.join(GAME, p) : path.join(LAB, p);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404 });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto('http://lab.local/viewer.html?auto=1&ink=1');
  await page.waitForFunction(() => window.__lab && window.__lab.ready, null, { timeout: 60000 });
  const out = await page.evaluate(() => {
    const L = window.__lab, T = L.THREE, res = {};
    // six saddled stallions, no riders: draw calls less the floor and the ink's one pass
    const one = L.shot({ items: [{ coat: 'pearl' }], cam: { pos: [0, 12, 0.001], at: [0, 0, 0], up: [0, 0, 1], fov: 62 } }).calls;
    const six = L.shot({ items: [0, 1, 2, 3, 4, 5].map((i) => ({ coat: L.COAT_NAMES[i + 1], saddled: true, x: (i % 3 - 1) * 4, z: i < 3 ? 2.5 : -2.5, state: { speed: 1 } })), cam: { pos: [0, 12, 0.001], at: [0, 0, 0], up: [0, 0, 1], fov: 62 } }).calls;
    res.callsOneBare = one - 2; res.callsSixSaddled = six - 2;
    // off screen: culled
    res.callsSixBehindCamera = L.shot({ items: [0, 1, 2, 3, 4, 5].map((i) => ({ coat: 'pearl', saddled: true, x: i * 4, z: 30 })), cam: { pos: [0, 1, 0], at: [0, 1, -10], fov: 62 } }).calls - 2;
    // the bounds: the furthest any vertex gets from the sphere's centre, in the mesh's own space, over the poses
    const poses = [{}, { speed: 1 }, { speed: 1, turn: 1 }, { tired: 1 }, { spooked: true }, { spooked: true, speed: 1 }, { eating: true }, { alert: 1 }];
    let far = 0; const v = new T.Vector3();
    for (const mood of L.MOOD_NAMES) for (const tell of [null, 'left', 'breach', 'dive']) for (const st of poses) {
      L.shot({ items: [{ coat: 'pearl', saddled: true, mood, tell, state: st, simulate: 1.3 }], cam: { pos: [9, 0, 0] } });
      const s = L.herd[0].s, m = s.mesh, p = m.geometry.getAttribute('position'), c = m.boundingSphere.center;
      for (let k = 0; k < 6; k++) { s.update(0.05, st); s.group.updateMatrixWorld(true); m.skeleton.update(); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); m.applyBoneTransform(i, v); far = Math.max(far, v.distanceTo(c)); } }
      res.radius = m.boundingSphere.radius;
    }
    res.furthestVertex = +far.toFixed(2);
    // ridden: held (1 - uMorph2.w) with a rider shown, hidden (viewer.html's 'none'), and with setRidden overriding
    { L.shot({ items: [{ coat: 'pearl', saddled: true, rider: true, simulate: 2 }], cam: { pos: [9, 0, 0] } });
      const s = L.herd[0].s, r = s.seatAnchor.children[0], held = () => +(1 - s.mesh.material.userData.uniforms.uMorph2.value.w).toFixed(2), run = () => { for (let i = 0; i < 120; i++) s.update(1 / 60, L.herd[0].state); return held(); };
      const shown = held(); r.visible = false; const hidden = run(); s.setRidden(true); const forced = run(); s.setRidden(null); r.visible = true; const back = run();
      res.heldRiderShownHiddenForcedBack = [shown, hidden, forced, back]; }
    // update(): 18 stallions, 600 steps
    L.shot({ items: Array.from({ length: 18 }, (_, i) => ({ coat: L.COAT_NAMES[i % 7], saddled: i % 2 === 0, x: i, state: { speed: (i % 5) / 4 }, simulate: 0 })), cam: { pos: [9, 0, 0] } });
    const t0 = performance.now();
    for (let n = 0; n < 600; n++) for (const h of L.herd) h.s.update(1 / 60, h.state);
    res.updateMsPerStallion = +((performance.now() - t0) / 600 / 18).toFixed(4);
    const s = L.herd[0].s; res.triangles = s.triangles; res.body = s.trianglesBody; res.tack = s.trianglesTack; res.vertices = s.vertices; res.bones = Object.keys(s.bones).length;
    res.programs = L.renderer.info.programs.filter((p) => /tide-stallion/.test(p.cacheKey)).length;
    return res;
  });
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
