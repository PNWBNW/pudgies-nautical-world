const V = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  const r = await page.evaluate(async () => {
    const PG = await import('/js/penguin.js');
    const t0 = performance.now(); const ps = [];
    for (let i = 0; i < 10; i++) ps.push(PG.createPenguin({ ...PG.LOOKS.ranchHand, color: 0x7388d8 }));
    const t1 = performance.now();
    const p = ps[0]; p.root.rotation.set(-Math.PI/2+0.05,0,0); for (let i=0;i<60;i++) p.update(1/60,{tread:1}); p.root.updateMatrixWorld(true);
    const ms = []; p.root.traverse(o => { if (o.isMesh || o.isLight) { let v = o.visible, q = o; while (q) { v = v && q.visible; q = q.parent; } ms.push([o.type, o.material?.type, o.material?.customProgramCacheKey?.() , v, o.geometry ? (o.geometry.index ? o.geometry.index.count/3 : o.geometry.attributes.position.count/3) : 0, o.parent?.name||o.parent?.type]); } });
    return { ms: (t1 - t0) / 10, ms2: ms };
  });
  console.log('per penguin ms', r.ms); for (const m of r.ms2) console.log(JSON.stringify(m));
};
