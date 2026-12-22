// A whole race with the fish lane's fish in the water and the derby's riders on the list: no fish or little shoal fish in
// a rider or their stallion, nor any glide over them; Barnaby and Jinx count as on a stallion while the derby has them.
const L = require('./lib.js'), E = require('../tests/part8/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, E.seed8()); await L.dive(page, 'snorkel'); await L.setup(page); await page.evaluate(E.rbInPage); await E.toLine(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, F = d.fish, c = window.__ch3, D = c.parts.derby, cb = c.parts.cowboys.list, o = { frames: 0, driven: 0, inRider: 0, inMount: 0, over: 0, ex: [], min: 9 };
    window.__rb.start({ seed: 2, help: true }); window.__rb.ticks(20); D.startNow(); let k = 0;
    while (k < 30 * 200 && !(D.me.done && D.riders.every((x) => x.done))) {
      window.__rb.ticks(1); k++; const dr = cb.filter((f) => f.driven); o.driven = Math.max(o.driven, dr.length); o.frames++;
      const look = (x, y, z, id, fly) => { for (const f of dr) { const h2 = Math.hypot(f.pos.x - x, f.pos.z - z), dd = Math.hypot(h2, f.pos.y - y), dm = Math.hypot(h2, f.pos.y - 0.6 - y); o.min = Math.min(o.min, dd); if (fly) { if (h2 < 1.2) { o.over++; o.ex.push([id, f.id, 'fly']); } continue; } if (dd < 0.7) { o.inRider++; if (o.ex.length < 6) o.ex.push([id, f.id, dd.toFixed(2)]); } else if (dm < 0.7) { o.inMount++; if (o.ex.length < 6) o.ex.push([id, f.id, 'mount', dm.toFixed(2)]); } } };
      for (const f of F.fish) if (!f.dead && f.state !== 'hide') look(f.pos.x, f.pos.y, f.pos.z, f.sp.id, f.state === 'fly');
      F.shoals.each((x, y, z, s, seen) => { if (seen) look(x, y, z, 'little', false); });
    }
    o.min = +o.min.toFixed(2); o.home = D.riders.filter((x) => x.done).length; o.place = D.me.place; return o;
  });
  console.log(JSON.stringify(r));
  L.check('the race ran, five riders driven', r.driven === 5 && r.frames > 2000, `${r.driven} ${r.frames} place ${r.place}`);
  L.check('no fish in a rider, a stallion, or flying through one', r.inRider + r.inMount + r.over === 0, JSON.stringify(r));
  L.summary(h);
};
