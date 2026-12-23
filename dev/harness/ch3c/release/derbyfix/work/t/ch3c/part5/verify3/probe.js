const L = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed('grapes'));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, c = window.__ch3, g = c.parts.grapes, st = c.parts.stallion, sn = c.parts.sneak, W = c.C.L;
    return { spawn: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), air: P.air, outfit: P.outfit, tune: { cruise: d.TUNE.CRUISE || d.TUNE.SWIM_SPEED, dash: d.TUNE.DASH_SPEED, cool: d.TUNE.DASH_COOLDOWN },
      flats: (W.flats || []).map((f) => [f.x, f.z, f.r].map((v) => +(+v).toFixed(1))), weeds: (W.weeds || []).map((w) => [w.x, w.z, w.w, w.h, w.yaw].map((v) => +(+v).toFixed(2))),
      clusters: g.clusters.length, ripe: g.ripe(), young: g.clusters.filter((x) => x.young).length, cy: g.clusters.map((x) => +x.y.toFixed(1)),
      lips: g.lips.map((l) => l.length), wild: st.wild.map((h) => h.coat + ':' + h.home), parts: Object.keys(c.parts).filter((k) => c.parts[k]),
      tris: st.wild[0].s.mesh.geometry.index ? st.wild[0].s.mesh.geometry.index.count / 3 : null, tuneKeys: Object.keys(d.TUNE).filter((k) => /SPEED|CRUISE|DASH|AIR/.test(k)).map((k) => k + '=' + d.TUNE[k]).join(' ') };
  });
  console.log(JSON.stringify(r, null, 1));
  L.summary(h);
};
