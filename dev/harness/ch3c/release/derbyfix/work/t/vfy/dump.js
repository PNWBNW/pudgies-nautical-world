module.exports = async (page, h) => {
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  const r = await page.evaluate(async () => {
    const d = window.__dive, w = d.world, R = await import('/js/rime.js');
    const L = w.landmarks;
    const tr = []; for (let x = -210; x <= 210; x += 20) { const t = w.trenchAt(x); tr.push([x, +t.z.toFixed(0), +t.half.toFixed(0), +t.floor.toFixed(0)]); }
    return { mapId: d.mapId, spawn: L.spawn, crown: { x: L.crownBerg.x, z: L.crownBerg.z, r: L.crownBerg.r }, pit: L.pupsPlayground.pit, ice: { x0: L.seaIce.x0, x1: L.seaIce.x1, holes: L.seaIce.holes.map(h => [h.x|0, h.z|0, h.r]), pockets: L.seaIce.pockets.map(h => [h.x|0, h.y, h.z|0]) }, beds: w.forests, bergs: w.colliders.filter(c => c.kind !== 'rock').map(c => [c.kind, c.x|0, c.z|0, c.r|0, c.bottom]), vents: w.vents.length, tr, clam: L.clam, post: { x: L.warningPost.x, z: L.warningPost.z }, grottos: L.pupsPlayground.grottos.map(g => [g.name, g.inside.toArray().map(v=>v|0)]) };
  });
  console.log(JSON.stringify(r, null, 0));
};
