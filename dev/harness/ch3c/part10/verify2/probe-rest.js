const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const s = L.seedDone({ talked: [...L.TALKED10] }, {}, 0.27); s.outfit = 'snorkel';
  await L.gotoWV(page, h, s); await L.dive(page, 'snorkel'); await L.setup(page);
  const tap = async (sel) => { const b = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); if (!b) return false; if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); return true; };
  const o = await page.evaluate(() => { const R = window.__ch3.parts.ride; R.energy = 0.27; return { e: R.energy, mode: R.mode, mounted: R.mounted }; });
  console.log('start', JSON.stringify(o));
  // swim to the corral to find the stallion, hop on
  const a = await page.evaluate(() => { const B = window.__b, R = window.__ch3.parts.ride, V = B.V; for (let i = 0; i < 60; i++) B.tick(); const hh = R.h; B.swim(new V(hh.pos.x, -0.45, hh.pos.z), 1, 3.2, 90, 0.35); B.wait(0.4); return { mode: R.mode, pill: !document.getElementById('ch3-mount').classList.contains('hidden'), e: R.energy }; });
  console.log('at stallion', JSON.stringify(a));
  await tap('#ch3-mount'); await page.waitForTimeout(1200);
  const b = await page.evaluate(() => { const B = window.__b, c = window.__ch3, R = c.parts.ride, p = c.parts, wb = c.C.L.wetBarn, P = window.__dive.P, st = window.__dive.input.state;
    for (let i = 0; i < 40; i++) B.tick();
    const T = { on: true, lx: 0, my: 1 }; const poll0 = window.__dive.input.poll; window.__dive.input.poll = (dt) => { poll0(dt); if (T.on) { st.lookX = T.lx; st.lookY = 0; st.moveX = 0; st.moveY = T.my; st.moving = T.my !== 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 2; } };
    const o = { mounted: R.mounted, mode0: R.mode, e0: R.energy };
    const way = [[wb.door.x - 26, wb.door.z - 18], [wb.door.x - 3, wb.door.z]]; let t = 0, wi = 0;
    while (t < 90) { const [tx, tz] = way[wi]; const dd = Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z); if (dd < 3) { if (wi === 0) wi = 1; else break; }
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); T.lx = Math.max(-1, Math.min(1, -df * 2)); B.tick(); t += 1 / 30; if (!R.riding) break; }
    T.on = false; for (let i = 0; i < 30; i++) B.tick();
    o.t = +t.toFixed(1); o.riding = R.riding; o.mode1 = R.mode; o.mounted1 = R.mounted; o.at = [R.h.pos.x, R.h.pos.z]; o.pill = !document.getElementById('ch3-mount').classList.contains('hidden');
    return o; });
  console.log('at door', JSON.stringify(b));
  if (b.mounted1) { await tap('#ch3-mount'); await page.waitForTimeout(1200); }
  const c = await page.evaluate(() => { const B = window.__b, c = window.__ch3, R = c.parts.ride, p = c.parts, wb = c.C.L.wetBarn, V = B.V, C = c.C, st = window.__dive.input.state;
    const o = { mounted: R.mounted, mode: R.mode };
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1, 20, 0.4); B.swim(new V(wb.door.x + 3, -4, wb.door.z), 0.8, 1, 20, 0.4);
    for (let i = 0; i < 30 * 15 && R.mode !== 'stall'; i++) B.tick();
    o.mode2 = R.mode;
    B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(0.4);
    o.words = [C.act.word]; B.press('b'); B.wait(3.3); o.words.push(C.act.word);
    st.b.pressed = true; st.b.down = true; B.tick(); let k = 0; while (!p.care.done.brush && k < 150) { st.b.down = true; B.tick(); k++; } st.b.down = false; st.b.released = true; B.tick();
    o.words.push(C.act.word); B.press('b'); B.wait(0.6);
    o.card = p.story.open && document.getElementById('story-title').textContent; o.text = p.story.open && document.getElementById('story-text').textContent;
    let n = 0; while (p.story.open && n < 8) { B.press('b'); B.wait(0.4); n++; }
    o.e = R.energy; o.pill = !document.getElementById('ch3-mount').classList.contains('hidden'); o.modeEnd = R.mode;
    return o; });
  console.log('rest', JSON.stringify(c));
  const ok = await tap('#ch3-mount'); await page.waitForTimeout(1500);
  const d = await page.evaluate(() => { const R = window.__ch3.parts.ride; for (let i = 0; i < 60; i++) window.__b.tick(); return { mounted: R.mounted, mode: R.mode, at: [R.h.pos.x, R.h.pos.y, R.h.pos.z], e: R.energy }; });
  console.log('hop on in stall', ok, JSON.stringify(d));
  L.summary(h);
};
