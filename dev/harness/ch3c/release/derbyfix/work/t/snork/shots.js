// screenshots of the air stops and a refill, on the snorkel (player camera, 844x390)
const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/next/snorkel/';
const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const view = async (name, sel, back, up, extra = '') => {
    await page.evaluate(([sel, back, up, extra]) => {
      const d = window.__dive, P = d.P, w = d.world;
      const s = sel.startsWith('vent:') ? (() => { const [x, z] = sel.slice(5).split(',').map(Number); const v = w.vents.reduce((b, v) => (!b || Math.hypot(v.x - x, v.z - z) < Math.hypot(b.x - x, b.z - z) ? v : b), null); return { x: v.x, y: v.y, z: v.z }; })() : d.airStops.list.find((s) => s.name === sel);
      let best = null;
      for (let k = 0; k < 24; k++) { const a = k * 0.2618, x = s.x + Math.sin(a) * back, z = s.z + Math.cos(a) * back, y = s.y + up; const c = w.solids.dist(x, y, z); if (!best || c > best.c) best = { x, y, z, a, c }; }
      P.pos.set(best.x, best.y, best.z); P.vel.set(0, 0, 0); P.yaw = best.a + Math.PI + (extra === 'side' ? 0.42 : 0); P.pitch = -0.38; P.air = 22; P.floatUp = false; P.stunT = 0;
      d.G.paused = false;
      for (let i = 0; i < 90; i++) d.step(1 / 60);
      if (extra === 'in') { P.pos.set(s.x, s.y + 3, s.z); P.air = 6; for (let i = 0; i < 40; i++) d.step(1 / 60); }
    }, [sel, back, up, extra]);
    await page.waitForTimeout(400);
    await page.screenshot({ path: OUT + name + '.png' });
    const info = await page.evaluate(() => { const d = window.__dive; return { air: +d.P.air.toFixed(1), depth: +(-d.P.pos.y).toFixed(1), toast: [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '), fill: document.getElementById('air').classList.contains('fill') }; });
    console.log(name, JSON.stringify(info));
  };
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(800);
  await page.screenshot({ path: OUT + 'title-snorkel-card.png' });
  await page.click('#start'); await page.waitForTimeout(500);
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  await view('reef-ruins-spring', 'Ruins spring', 13, 5);
  await view('reef-ruins-spring-side', 'Ruins spring', 10, 2.5, 'side');
  await view('reef-ruins-spring-refill', 'Ruins spring', 9, 3, 'in');
  await view('reef-glow-garden-spring', 'Glow Garden spring', 9, 4);
  await view('reef-glow-garden-spring-side', 'Glow Garden spring', 8, 2, 'side');
  await view('reef-canyon-vent-42m', 'vent:3,108', 8, 3);
  await view('reef-canyon-vent-refill', 'vent:3,108', 8, 3, 'in');
  await gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(800);
  await page.click('#start'); await page.waitForTimeout(500);
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  await view('rime-rim-spring', 'Rim spring', 13, 5);
  await view('rime-rim-spring-side', 'Rim spring', 10, 2.5, 'side');
  await view('rime-rim-spring-refill', 'Rim spring', 9, 3, 'in');
  await view('rime-pit-vent', 'vent:53,30', 8, 3);
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  console.log('errors:', errs.length, errs.slice(0, 3).join(' | '));
};
