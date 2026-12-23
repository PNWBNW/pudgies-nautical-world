module.exports = async (page, h) => {
  const map = process.env.MAP || 'reef';
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, map);
  await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  const r = await page.evaluate(() => {
    const d = window.__dive, w = d.world, R = (v) => v && [+v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1)];
    const o = { map: d.mapId, spawn: w.landmarks.spawn, vents: w.vents.map(R), keys: Object.keys(d) };
    o.caves = (w.caves || []).map((c) => ({ name: c.name, kind: c.kind, mouth: R(c.mouth), inside: R(c.inside), vent: R(c.vent), pockets: c.pockets, rooms: (c.rooms || []).map((r) => ({ name: r.name, pos: R(r.pos), floor: R(r.floor), vent: R(r.vent) })), mouths: c.mass && c.mass.mouths && c.mass.mouths.map((m) => ({ name: m.name, at: R(m.at), kind: m.kind })), mpockets: c.mass && c.mass.pockets && c.mass.pockets.map((p) => ({ name: p.name, pos: R(p.pos), y: p.y, r: p.r })) }));
    o.colliders = w.colliders.filter((c) => c.kind !== 'rock').map((c) => ({ k: c.kind, x: +c.x.toFixed(1), z: +c.z.toFixed(1), r: +c.r.toFixed(1), b: c.bottom && +c.bottom.toFixed(1) }));
    o.forests = w.forests;
    if (d.story && d.story.ruins) o.ruins = R(d.story.ruins);
    if (w.mapId === 'rime') o.L = JSON.parse(JSON.stringify(w.landmarks));
    return o;
  });
  console.log(JSON.stringify(r, null, 1));
};
