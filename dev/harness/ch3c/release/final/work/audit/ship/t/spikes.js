// Main-thread time of every frame the game draws itself (real frames, no fast stepping), by stage; long tasks; load time
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js'), count = require('./count.js');
const MAP = process.env.MAP || 'reef';
module.exports = async (page, h) => {
  await page.addInitScript(count);
  await page.addInitScript(() => { window.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); });
  await page.setViewportSize({ width: 844, height: 390 });
  const stage = async (name, ms) => {
    await page.waitForTimeout(ms);
    const r = await page.evaluate(() => { const f = window.__ft.sort((a, b) => a - b), lt = window.__lt; window.__ft = []; window.__lt = []; const q = (p) => f.length ? +f[Math.floor((f.length - 1) * p)].toFixed(1) : 0; return { frames: f.length, p50: q(.5), p95: q(.95), p99: q(.99), max: q(1), over50: f.filter((x) => x > 50).length, longtasks: lt.length, longest: Math.max(0, ...lt.map((x) => x[1])), prog: window.__dive.renderer.info.programs.length }; });
    console.log(name.padEnd(28), JSON.stringify(r));
  };
  const save = L.seedDone(); if (MAP === 'reef') save.story = { step: 2, done: false, hints: 0 };
  if (MAP !== 'waterville') save.brinewick = 'later';
  await L.goto(page, h, save, MAP);
  console.log(process.env.GAME_ROOT.split('/').slice(-2).join('/'), MAP, 'ready (ms from navigation)', await page.evaluate(() => Math.round(performance.now())));
  await stage('title', 5000);
  await page.evaluate(() => window.__dive.startDive()); await stage('dive starts', 3000);
  await page.evaluate(() => { const d = window.__dive, st = d.input.state, p0 = d.input.poll; let t = 0; window.__drive = true; d.input.poll = (dt) => { p0(dt); if (!window.__drive) return; t += dt; st.moveY = 1; st.moving = true; st.lookX = Math.sin(t * 0.3) * 0.5; st.lookY = Math.sin(t * 0.17) * 0.2; d.P.air = 200; }; });
  await stage('swimming about', 20000);
  if (MAP !== 'waterville') return;
  await page.evaluate(() => { window.__drive = false; }); await L.setup(page);
  for (const tier of ['reef', 'crown']) {
    await page.evaluate(L.rbInPage); await stage(tier + ': before', 500);
    await page.evaluate((t) => window.__ch3.parts.derby.choose(t), tier); await stage(tier + ': picked on the board', 2500);
    await L.toLine(page, 1); await stage(tier + ': at the line', 2500);
    await page.evaluate(() => { window.__ch3.parts.derby.lineUp(); window.__rb.start({ still: true }); }); await stage(tier + ': 3-2-1 and go', 6000);
    await page.evaluate(() => { window.__rb.start({ seed: 4, help: true }); window.__rbT = setInterval(() => window.__rb.drive(), 25); }); await stage(tier + ': racing', 15000);
    await page.evaluate(() => { clearInterval(window.__rbT); window.__rb.stop(); window.__ch3.parts.derby.end(); window.__ch3.parts.derby.begin(); });
  }
  L.check('no page errors', L.errors(h).length === 0, '');
};
