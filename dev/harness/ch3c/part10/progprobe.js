const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(2000);
  await page.evaluate(() => { window.__p0 = new Set(window.__dive.renderer.info.programs); });
  await page.evaluate(L.rbInPage);
  const tier = process.env.T || 'reef';
  await page.evaluate((t) => window.__ch3.parts.derby.choose(t), tier);
  const chk = async (label) => { await page.waitForTimeout(200); console.log(label, await page.evaluate(() => {
    const r = window.__dive.renderer, sc = window.__ch3.C.scene, nw = r.info.programs.filter((p) => !window.__p0.has(p));
    const out = [];
    sc.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) { const pr = r.properties.get(m).currentProgram; if (pr && nw.includes(pr)) out.push((o.name || o.type) + ':' + m.type + ':' + (o.parent?.name || '') + ':' + o.visible); } });
    for (const p of nw) window.__p0.add(p);
    return JSON.stringify({ n: nw.length, out: [...new Set(out)].slice(0, 8) });
  })); };
  await chk('chosen');
  await L.toLine(page, 1); await chk('at line');
  await page.evaluate(() => { window.__ch3.parts.derby.lineUp(); window.__rb.start({ still: true }); window.__rb.ticks(150); }); await chk('lineup');
  await page.evaluate(() => window.__rb.start({ seed: 4, help: true, rings: 0.8 }));
  for (let k = 0; k < 12; k++) { await page.evaluate(() => window.__rb.ticks(300)); await chk('race ' + k); }
};
