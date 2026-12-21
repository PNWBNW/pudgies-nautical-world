const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed5('catch'));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const c = window.__ch3, S = c.parts.stallion, THREE_V = window.__dive.P.pos.constructor;
    const hh = S.make('test', { coat: 'coral', saddled: true });
    hh.visible = true; hh.pos.set(0, -3, 0); hh.yaw = 0;
    const out = {};
    for (const [nm, st] of [['calm', {}], ['cruise', { speed: 0.65 }], ['gallop', { speed: 1 }]]) {
      for (let i = 0; i < 60; i++) { hh.group.updateMatrixWorld(true); hh.s.update(1 / 30, st); }
      hh.group.updateMatrixWorld(true);
      const m = hh.s.mesh; m.computeBoundingBox();
      const b = m.boundingBox; const seat = hh.s.seatAnchor.getWorldPosition(new THREE_V()); const mouth = hh.s.mouthAnchor.getWorldPosition(new THREE_V());
      out[nm] = { min: [b.min.x, b.min.y, b.min.z].map((v) => +v.toFixed(2)), max: [b.max.x, b.max.y, b.max.z].map((v) => +v.toFixed(2)), seat: [seat.x, seat.y + 3, seat.z].map((v) => +v.toFixed(2)), mouth: [mouth.x, mouth.y + 3, mouth.z].map((v) => +v.toFixed(2)) };
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
};
