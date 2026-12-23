// Fish contact sheet + story props close-ups, rendered with a second renderer over the game's own scene.
const fs = require('fs');
const D = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/gfx-verify/gallery/';
const TAG = process.env.TAG || 'after';
module.exports = async (page, h) => {
  await page.goto(h.url); await page.waitForTimeout(1000);
  await page.click('#start'); await page.waitForTimeout(800);
  const out = await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.min.js');
    const d = window.__dive, scene = d.world.group.parent;
    const W = 640, H = 420;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace; r.setSize(W, H, false);
    const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 300);
    const fm = scene.children.filter(o => o.isInstancedMesh && o.geometry.attributes.aFx);
    const res = { tris: {}, shots: {} };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3();
    const sheet = document.createElement('canvas'); sheet.width = W * 3; sheet.height = H * 3; const ctx = sheet.getContext('2d');
    const C = new THREE.Vector3(0, -2.6, 16); const sheet2 = document.createElement('canvas'); sheet2.width = W * 3; sheet2.height = H * 3; const ctx2 = sheet2.getContext('2d');
    const saved = fm.map(m => m.count);
    d.SPECIES.forEach((sp, i) => {
      const g = fm[i].geometry; res.tris[sp.id] = (g.index ? g.index.count : g.attributes.position.count) / 3; res.tris[sp.id + '_verts'] = g.attributes.position.count;
      fm.forEach(m => m.count = 0);
      const m = fm[i], sz = sp.size;
      const put = (k, dx, dy, yaw, pitch, wig) => { e.set(pitch, yaw, 0); q.setFromEuler(e); p.set(C.x + dx * sz, C.y + dy * sz, C.z); s.setScalar(sz); m4.compose(p, q, s); m.setMatrixAt(k, m4); m.geometry.attributes.aFx.setXY(k, wig, 1); };
      put(0, -0.62, 0.22, Math.PI / 2, 0, 0.0);          // side on, nose to the right
      put(1, 0.55, -0.28, -0.75, 0.1, 1.2);               // three-quarter front
      put(2, -0.75, -0.5, Math.PI / 2 + 2.3, -0.15, 2.5);  // three-quarter back, small
      m.count = 3; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aFx.needsUpdate = true;
      cam.position.set(C.x, C.y + 0.15 * sz, C.z + 3.1 * sz); cam.lookAt(C.x, C.y - 0.1 * sz, C.z); cam.updateMatrixWorld();
      r.render(scene, cam);
      ctx.drawImage(cv, (i % 3) * W, Math.floor(i / 3) * H);
      cam.position.set(C.x + 0.55 * sz + 0.5 * sz, C.y - 0.2 * sz, C.z + 1.35 * sz); cam.lookAt(C.x + 0.5 * sz, C.y - 0.28 * sz, C.z); cam.updateMatrixWorld();
      r.render(scene, cam); ctx2.drawImage(cv, (i % 3) * W, Math.floor(i / 3) * H);
      ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif'; ctx.fillText(sp.name + '  ' + Math.round(res.tris[sp.id]) + ' tris', (i % 3) * W + 10, Math.floor(i / 3) * H + 24);
    });
    fm.forEach((m, i) => m.count = saved[i]);
    res.shots.fish = sheet.toDataURL('image/png'); res.shots['fish-zoom'] = sheet2.toDataURL('image/png');
    // story props
    const st = d.story;
    const jell = []; scene.traverse(o => { if (o.isGroup && o.userData && o.userData.ph !== undefined) jell.push(o); });
    let jt = 0; if (jell[0]) jell[0].traverse(o => { if (o.isMesh) { const g = o.geometry; jt += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    res.tris.jelly = jt; res.tris.jellies = jell.length;
    const RZ = 118, RX = Math.sin(RZ * 0.035) * 14;
    let ruins = null; scene.children.forEach(o => { if (o.isGroup && Math.abs(o.position.z - RZ) < 0.01 && Math.abs(o.position.x - RX) < 0.01) ruins = o; });
    let rt = 0; ruins.traverse(o => { if (o.isMesh) { const g = o.geometry; rt += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    res.tris.ruins = rt;
    // put the game's own fog/lights where the ruins are
    d.setOutfit('scuba'); d.P.air = 90; d.P.pos.set(RX + 30, ruins.position.y + 4, RZ - 30); for (let i = 0; i < 30; i++) { d.P.pos.set(RX + 30, ruins.position.y + 4, RZ - 30); d.P.air = 90; d.step(1 / 60); }
    const shot = (name, pos, look) => { cam.position.set(...pos); cam.lookAt(...look); cam.updateMatrixWorld(); r.render(scene, cam); res.shots[name] = cv.toDataURL('image/png'); };
    const ry = ruins.position.y;
    shot('ruins-wide', [RX + 2, ry + 5, RZ - 6.5], [RX - 3, ry + 3.2, RZ + 6]);
    shot('ruins-col', [RX + 7.5 + 3.2, ry + 2.2, RZ - 3.2], [RX + 7.5, ry + 1.6, RZ]);
    shot('ruins-dais', [RX + 4.5, ry + 3.2, RZ - 4.5], [RX, ry + 0.8, RZ]);
    jell.sort((a, b) => b.userData.s - a.userData.s);
    const J = jell[0], js = J.userData.s;
    shot('jelly-close', [J.position.x + js * 2.6, J.position.y - js * 0.3, J.position.z - js * 3.4], [J.position.x, J.position.y - js * 1.1, J.position.z]);
    shot('jelly-under', [J.position.x + js * 1.5, J.position.y - js * 3.2, J.position.z - js * 1.5], [J.position.x, J.position.y, J.position.z]);
    const J2 = jell[Math.min(3, jell.length - 1)], s2 = J2.userData.s;
    shot('jelly-2', [J2.position.x - s2 * 3.5, J2.position.y + s2 * 0.6, J2.position.z + s2 * 3.5], [J2.position.x, J2.position.y - s2 * 1.2, J2.position.z]);
    // the echo (step 0: under a floe)
    const t = st.target.clone();
    d.P.pos.set(t.x + 5, t.y, t.z - 5); for (let i = 0; i < 40; i++) { d.P.pos.set(t.x + 5, t.y, t.z - 5); d.step(1 / 60); }
    let echo = null; scene.children.forEach(o => { if (o.isGroup && o.visible && o.children.length >= 2 && Math.abs(o.position.x - t.x) < 0.01 && Math.abs(o.position.z - t.z) < 0.01) echo = o; });
    res.echo = !!echo;
    if (echo) { let et = 0; echo.traverse(o => { if (o.isMesh) { const g = o.geometry; et += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); res.tris.echo = et;
      const ep = echo.position; shot('echo-close', [ep.x + 1.6, ep.y + 0.3, ep.z - 1.6], [ep.x, ep.y, ep.z]); shot('echo-mid', [ep.x + 4, ep.y + 0.6, ep.z - 4], [ep.x, ep.y, ep.z]); }
    return res;
  });
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(D + TAG + '-' + k + '.png', Buffer.from(v.split(',')[1], 'base64'));
  console.log(TAG, JSON.stringify(out.tris), 'echo', out.echo);
  const errs = h.log.filter(l => /^\[(error|pageerror)\]/.test(l)); console.log('errors:', errs.length, errs.slice(0, 5).join(' | '));
};
