// Ten map changes and three replays through the page's own buttons (each is a page load); then, inside one load of each
// map: rounds of roam + journal + cards + races. Heap after a forced clean-up, DOM nodes, listeners, GPU objects.
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js'), count = require('./count.js');
module.exports = async (page, h) => {
  await page.addInitScript(count); await page.setViewportSize({ width: 844, height: 390 });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
  const m = async (name) => {
    await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
    const p = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const g = await page.evaluate(() => { const i = window.__dive.renderer.info, c = {}; window.__dive.scene.traverse(() => { c.o = (c.o || 0) + 1; }); return { map: window.__dive.mapId, gpu: window.__gpu, geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, scene: c.o }; });
    const r = { heapMB: +(p.JSHeapUsedSize / 1048576).toFixed(1), docs: p.Documents, frames: p.Frames, nodes: p.Nodes, listeners: p.JSEventListeners, ...g };
    console.log(name.padEnd(26), JSON.stringify(r)); return r;
  };
  const ready = async () => { await page.waitForFunction(() => window.__dive && window.__dive.G && document.readyState === 'complete', null, { timeout: 60000 }); await page.waitForTimeout(4500); };
  if (process.env.PART !== '2') {
    await L.goto(page, h, L.seedDone(), 'reef'); await ready(); await m('start');
    const path = ['rime', 'waterville', 'reef', 'waterville', 'rime', 'reef', 'rime', 'waterville', 'rime', 'reef'];
    for (const to of path) { await page.evaluate((t) => { window.__old = 1; document.querySelector(`.map-card[data-map="${t}"]`).click(); }, to); await page.waitForFunction(() => !window.__old, null, { timeout: 60000 }).catch(() => {}); await ready(); await m('-> ' + to); }
    for (const n of [3, 3, 3]) { await page.evaluate((n) => { window.__old = 1; window.__dive.replayChapter(n); }, n); await page.waitForFunction(() => !window.__old, null, { timeout: 60000 }); await ready(); await m('replay ' + n); const s = L.seedDone(); await page.evaluate((s) => localStorage.setItem('deep-breath-v1', JSON.stringify(s)), s); await page.evaluate(() => { window.__old = 1; location.reload(); }); await page.waitForFunction(() => !window.__old); await ready(); }
  } else {
    for (const map of (process.env.MAPS || 'reef,rime,waterville').split(',')) {
      const save = L.seedDone(); if (map === 'reef') save.story = { step: 2, done: false, hints: 0 };
      await L.goto(page, h, save, map); await L.dive(page, 'scuba'); if (map === 'waterville') { await L.setup(page); await page.evaluate(L.rbInPage); } await page.waitForTimeout(2500); await m(map + ' dive');
      for (let r = 1; r <= +(process.env.ROUNDS || 5); r++) {
        await page.evaluate(async (map) => {
          const d = window.__dive, P = d.P, fl = (await import('/js/world.js')).floorDepth; d.input.state.enabled = false;
          for (let k = 0; k < 40; k++) { const x = Math.sin(k * 2.4) * (30 + k * 3), z = Math.cos(k * 2.4) * (30 + k * 3), f = fl(x, z); if (!(f > 3)) continue; for (let i = 0; i < 20; i++) { P.pos.set(x, -Math.min(f * .5, 40), z); P.air = 200; d.step(1 / 30); } if (k % 4 === 0) await window.__perFrame(); }
          for (let i = 0; i < 40; i++) { d.fx.bubbles(P.pos, 6, .3, 1); d.fx.ink?.(P.pos.clone(), P.vel.clone(), 2); d.hud.toast('one ' + i); if (i % 8 === 0) d.step(1 / 30); }
          d.input.state.enabled = true;
        }, map);
        for (let j = 0; j < 4; j++) { await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(120); await page.evaluate(() => { for (const b of document.querySelectorAll('#jtabs button')) b.click(); document.querySelector('.jcard:not(.unknown)')?.click(); }); await page.waitForTimeout(150); await page.evaluate(() => { document.getElementById('jdback')?.click(); document.getElementById('jclose').click(); }); await page.waitForTimeout(80); }
        if (map === 'waterville') for (const tier of ['coral', 'reef', 'crown']) await page.evaluate((t) => { const D = window.__ch3.parts.derby, B = window.__b; D.end(); D.begin(); D.choose(t); }, tier).then(() => L.toLine(page, 1)).then(() => page.evaluate(() => { window.__ch3.parts.derby.lineUp(); window.__rb.start({ seed: 3, help: true }); window.__rb.ticks(900); window.__rb.stop(); const D = window.__ch3.parts.derby; D.end(); D.begin(); const R = window.__ch3.parts.ride; if (R.mounted) R.dismount(); for (let i = 0; i < 30; i++) window.__b.tick(); }));
        await page.waitForTimeout(3500); await m(`${map} round ${r}`);
      }
    }
  }
  L.check('no page errors', L.errors(h).length === 0, L.errors(h).slice(0, 2).join('|'));
  const w = h.log.filter((l) => /context/i.test(l)); L.check('no lost or crowded WebGL contexts', w.length === 0, w[0] || '');
};
