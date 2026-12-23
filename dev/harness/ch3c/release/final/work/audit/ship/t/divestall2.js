// What the tap on "Dive in" costs the main thread (three goes each), and which functions; CPU slowed 4x with SLOW=4
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 }); const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable');
  for (const [map, st] of [['rime', 0], ['waterville', 'grapes'], ['waterville', 'done']]) for (let k = 0; k < 2; k++) {
    if (process.env.GAME_ROOT.includes('deep-dive') && map === 'waterville') continue;
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const save = st === 'grapes' ? L.seed5('grapes') : st === 'derby' ? L.seed8() : L.seedDone(); save.brinewick = 'later'; await L.goto(page, h, save, map); await page.waitForTimeout(+(process.env.WAIT || 7000));
    if (process.env.SLOW) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW });
    await cdp.send('Profiler.start'); const ms = await page.evaluate(() => { const t = performance.now(); window.__dive.startDive(); const a = Math.round(performance.now() - t); return new Promise((r) => { const lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) lt.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); setTimeout(() => r([a, 'long tasks in the next 3 s: ' + lt.sort((x, y) => y - x).slice(0, 5).join()]), 3000); }); });
    const { profile } = await cdp.send('Profiler.stop'); const self = {}, id = {}; for (const n of profile.nodes) id[n.id] = n; const dt = profile.timeDeltas; profile.samples.forEach((s, i) => { const n = id[s].callFrame, key = n.functionName + ' ' + n.url.split('/').pop() + ':' + (n.lineNumber + 1); self[key] = (self[key] || 0) + dt[i] / 1000; });
    console.log(map, st, 'startDive', ms, 'ms', Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ' ' + v.toFixed(0)).join(' | '));
  }
};
