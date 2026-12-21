const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('grapes'));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__v.parts.grapes, Lm = d.world.landmarks, st = window.__v.parts.stallion;
    return { spawn: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), Gtime: d.G.time,
      weeds: Lm.weeds.map((w) => ({ id: w.id, x: w.x, z: w.z, w: w.w, h: w.h, floor: w.floor })),
      flats: Lm.flats.map((f) => ({ id: f.id, x: f.x, z: f.z, r: f.r, y: f.y })),
      lips: g.lips.map((l) => l.length), clusters: g.clusters.length, ripe: g.ripe(), young: g.clusters.filter((c) => c.young).length,
      perFlat: [0, 1, 2].map((f) => g.ripe(f)), homes: st.homes.map((hm) => [Math.round(hm.x), Math.round(hm.z), hm.n]),
      coats: st.wild.map((h) => h.coat), tris: st.wild[0].group ? (() => { let n = 0, m = 0; st.wild[0].group.traverse((o) => { if (o.isMesh) { m++; const gg = o.geometry; n += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } }); return [n, m]; })() : null,
      clusterTris: (() => { const gg = g.clusters && d.scene.getObjectByName('ch3-grapes').geometry; return (gg.index ? gg.index.count : gg.attributes.position.count) / 3; })(),
    };
  });
  console.log(JSON.stringify(r, null, 0));
  L.summary(h);
};
