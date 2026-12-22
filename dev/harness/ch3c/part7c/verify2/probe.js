const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: [] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  const r = await page.evaluate(async () => {
    const d = window.__dive, sc = d.scene || d.renderer && null; const c3 = window.__ch3; const cb = c3.parts.cowboys;
    const scene = c3.C.scene;
    const out = { keysDive: Object.keys(d), keysC: Object.keys(c3.C), L: Object.keys(c3.C.L), world: Object.keys(d.world), topside: Object.keys(d.topside||{}) };
    const kids = []; scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) { const g = o.geometry; kids.push([o.type, o.name, g && g.attributes.position ? g.attributes.position.count : 0, o.material && (o.material.transparent ? 'T' : '') + (o.material.type||''), o.isInstancedMesh ? o.count : 0, o.frustumCulled, o.parent === scene ? 'top' : (o.parent && o.parent.name)]); } });
    out.n = kids.length; out.big = kids.filter((k) => k[2] > 2000).slice(0, 60);
    out.folk = cb.list.map((f) => ({ id: f.id, kind: f.kind, rest: f.mesh.geometry.attributes.position.count, near: f.near.geometry.attributes.position.count, near_idx: f.near.geometry.index.count, on: f.on, pose: f.pose, spot: f.spot, water: f.water }));
    out.L2 = { pier: c3.C.L.pier, wetBarn: c3.C.L.wetBarn, saddleKey: c3.C.L.saddleKey };
    out.calm = c3.C.calm();
    return out;
  });
  console.log(JSON.stringify(r, null, 0));
  L.summary(h);
};
