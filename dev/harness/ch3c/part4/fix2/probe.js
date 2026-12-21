const V = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  const r = await page.evaluate(async () => {
    const d = window.__dive, c = window.__ch3.parts.cowboys;
    const b = new (d.camera.position.constructor)(); 
    const box = { min: 1e9, max: -1e9 }; d.penguin.root.updateMatrixWorld(true);
    const pr = d.penguin.root; const sv = pr.rotation.clone(); 
    return { folk: c.list.map(f => [f.id, f.top.toFixed(3), f.h, (f.top*f.h).toFixed(2)]) };
  });
  console.log(JSON.stringify(r));
};
