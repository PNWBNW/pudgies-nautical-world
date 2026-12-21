// The derby top-down spike, judged independently: at 16 points round the course (and a few hard spots: the arch, by
// the barn, round Saddle Key), ink on, desktop or phone: tris/calls under budget; the rider's pixels (shown vs hidden)
// make a visible blob; the course's ropes and floats (shown vs hidden) draw a visible lane; clear sea vs normal sea
// differs (the floor shows through). Spike off: camera back behind the diver, sea back to normal. No errors.
const V = require('./vlib.js');
const mob = process.argv.includes('--mobile');
const tag = (mob ? 'm' : 'd') + (process.env.LAND ? 'L' : '');
const shots = __dirname + '/shots/';
module.exports = async (page, h) => {
  await V.installCounter(page);
  if (!mob || process.env.LAND) await page.setViewportSize({ width: 844, height: 390 });   // (LAND=1 --mobile: a phone held sideways, DPR 3)
  await V.load(page, h, V.REAL.save, 'waterville');
  await V.dive(page, 'snorkel');
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  const diff = (a, b) => page.evaluate(async ([a, b]) => {
    const img = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const A = await img(a), B = await img(b), w = A.width, hh = A.height, c = document.createElement('canvas'); c.width = w; c.height = hh;
    const g = c.getContext('2d'); g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, w, hh).data; g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, w, hh).data;
    let n = 0, sx = 0, sy = 0, fg = [0, 0, 0], bgc = [0, 0, 0];
    for (let p = 0, i = 0; p < w * hh; p++, i += 4) { const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); if (d > 60) { n++; sx += p % w; sy += (p / w) | 0; fg[0] += da[i]; fg[1] += da[i + 1]; fg[2] += da[i + 2]; bgc[0] += db[i]; bgc[1] += db[i + 1]; bgc[2] += db[i + 2]; } }
    const L = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return n ? { share: +(n / (w * hh) * 100).toFixed(2), cx: +(sx / n / w).toFixed(2), cy: +(sy / n / hh).toFixed(2), fgL: Math.round(L(fg.map((v) => v / n))), bgL: Math.round(L(bgc.map((v) => v / n))), dist: Math.round(Math.hypot(...fg.map((v, k) => (v - bgc[k]) / n))) } : { share: 0 };
  }, [a.toString('base64'), b.toString('base64')]);
  const N = await page.evaluate(() => window.__dive.world.landmarks.derby.course.length);
  const ats = [...Array(16)].map((_, i) => Math.round(i * N / 16));
  let WT = 0, WC = 0, minRider = 1e9, minLane = 1e9, minClear = 1e9;
  const rows = [];
  for (const at of ats) {
    await page.evaluate((at) => { const d = window.__dive; d.story.spike(true, { at }); for (let i = 0; i < 90; i++) d.step(1 / 30); d.story.spike(true, { at: at + 0.0001 }); }, at);
    // freeze the rider: speed 0 by stepping 0 (the spike moves with dt)
    await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 30; i++) d.step(1 / 30); });
    const pf = []; for (let k = 0; k < 2; k++) pf.push(await V.perFrame(page));
    const tri = Math.max(...pf.map((p) => p.tri)), calls = Math.max(...pf.map((p) => p.calls));
    WT = Math.max(WT, tri); WC = Math.max(WC, calls);
    // pause the game so frames are identical, then toggle things
    await page.evaluate(() => { window.__dive.G.paused = true; });
    const toggle = (what, on) => page.evaluate(([what, on]) => {
      const d = window.__dive, sc = d.scene;
      if (what === 'rider') d.story.rider.visible = on;
      if (what === 'lane') { const nb = d.world.landmarks.derby.buoys.length; let k = 0; sc.traverse((o) => { if (o.isInstancedMesh && (o.count === nb || (o.geometry.parameters && o.geometry.parameters.width === 0.09))) { o.visible = on; k++; } }); window.__laneN = k; }
      if (what === 'clear') d.topside.setClear(on ? 1 : 0);
    }, [what, on]);
    const snap = async () => { await page.waitForTimeout(120); return page.screenshot(); };
    const base = await snap();
    if (at === ats[0] || at === ats[4] || at === ats[8] || at === ats[12]) require('fs').writeFileSync(shots + `spike-${tag}-${at}.png`, base);
    await toggle('rider', false); const noR = await snap(); await toggle('rider', true);
    await toggle('lane', false); const noL = await snap(); await toggle('lane', true);
    await toggle('clear', false); const noC = await snap(); await toggle('clear', true);
    const r = await diff(base, noR), l = await diff(base, noL), c = await diff(base, noC);
    await page.evaluate(() => { window.__dive.G.paused = false; });
    rows.push({ at, tri, calls, rider: r, lane: l.share, clear: c.share });
    minRider = Math.min(minRider, r.share); minLane = Math.min(minLane, l.share); minClear = Math.min(minClear, c.share);
    console.log(`at ${at}: tri ${tri} calls ${calls} rider ${JSON.stringify(r)} lane ${l.share}% clear ${c.share}%`);
  }
  V.check(`spike under budget everywhere on the course (worst ${WT} tris / ${WC} calls)`, WT < 600000 && WC < 260);
  V.check('the rider is a visible blob at every point (>= 0.2% of the screen, ~26x26 px at 844x390, near the middle)', rows.every((x) => x.rider.share >= 0.2 && x.rider.cx > 0.25 && x.rider.cx < 0.75), 'min ' + minRider);
  V.check('the rider stands out from what is round it (colour distance >= 60 or luminance gap >= 25)', rows.every((x) => x.rider.dist >= 60 || Math.abs(x.rider.fgL - x.rider.bgL) >= 25), JSON.stringify(rows.map((x) => [x.rider.dist, x.rider.fgL, x.rider.bgL])));
  V.check('the course lane (ropes + floats) is visible at every point (>= 0.3% of the screen)', minLane >= 0.3, 'min ' + minLane);
  V.check('clear shallows: the sea seen from above differs from the normal sea (floor shows through)', minClear >= 5, 'min ' + minClear);
  // the spike off: back to normal
  const off = await page.evaluate(() => { const d = window.__dive; d.story.spike(false); for (let i = 0; i < 30; i++) d.step(1 / 30); const c = d.camera.position, P = d.P.pos; return { clear: d.topside.clear, dist: c.distanceTo(P), riderVis: d.story.rider.visible }; });
  V.check('spike off: sea back to normal, camera back near the diver, rider hidden', off.clear === 0 && off.dist < 8 && !off.riderVis, JSON.stringify(off));
  await page.screenshot({ path: shots + `spike-${tag}-off.png` });
  console.log('WORST spike tri', WT, 'calls', WC);
  V.summary(h, 'v2-spike ' + tag);
};
