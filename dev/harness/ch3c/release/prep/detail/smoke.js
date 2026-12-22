const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  console.log(JSON.stringify(await page.evaluate(() => { const l = window.__ch3.parts.life; if (!l) return null; return { chunks: l.chunks.filter((c) => !/find/.test(c.name)).map((c) => [c.name, Math.round(c.tris), +c.x.toFixed(), +c.z.toFixed(), +c.r.toFixed(1)].join(' ')), total: l.tris, verts: l.verts, shown: l.shown, kinds: Object.values(l.kinds).map((k) => `${k.name} ${k.list.length} of cap ${k.cap}, ${k.tris} tris`), anchors: l.anchors.length, nan: l.anchors.filter((a) => !Number.isFinite(a.x + a.y + a.z)).length, glows: l.glows.length }; }), null, 1));
  L.summary(h);
};
