// Triangles and draw calls submitted per frame (WebGL calls counted, as vfy/perf-rime.js does) in a real derby: at the
// line (4 headings), the 3-2-1 and Go with six riders on screen, every ~3 s of the race (logging how many riders are in
// view), a pack moment (you held back among them), the finish and Jinx's card; then Waterville's busiest spots on a
// derby-day save (dressing on). Budget: 600k triangles, 260 calls.
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  await page.setViewportSize({ width: 844, height: 390 });
  const frame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => {
    res({ tri: Math.round(window.__tri), calls: window.__calls, progs: window.__dive.renderer.info.programs?.length });
  }); }); }));
  // riders in the camera's view (projected)
  const inView = () => page.evaluate(() => { const c = window.__ch3, cam = window.__dive.camera, D = c.parts.derby; let n = 0; for (const r of D.riders) { if (!r.h) continue; const v = r.h.group.position.clone().project(cam); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1) n++; } return n; });
  let WT = 0, WC = 0, at1 = '', at2 = '';
  const rec = async (label) => { const f = await frame(); const n = await inView(); if (f.tri > WT) { WT = f.tri; at1 = label; } if (f.calls > WC) { WC = f.calls; at2 = label; } console.log(label.padEnd(30), 'tri', f.tri, 'calls', f.calls, 'riders in view', n, 'programs', f.progs); return { ...f, n }; };
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  if (MOB) await page.evaluate(() => { window.__v2.look = true; });
  await V.rideToLine(page, MOB);
  for (const k of [0, 1, 2, 3]) { await page.evaluate((k) => { const V = window.__v2, R = window.__ch3.parts.ride; V.on = true; for (let i = 0; i < 40; i++) { V.my = 0; V.mx = k ? 0.9 : 0; V.tick(); } V.mx = 0; for (let i = 0; i < 20; i++) V.tick(); }, k); await rec('line heading ' + k); }
  const a2 = await V.rideToLine(page, MOB);
  const st = await V.talkStart(page, MOB);
  V.check('the race started (TALK to Ma Hattie)', st.states.includes('race'), JSON.stringify({ a2, st }));
  const progs0 = (await frame()).progs;
  let six = 0;
  for (let i = 0; i < 4; i++) { await page.evaluate(() => { for (let k = 0; k < 8; k++) window.__v2.tick(); }); const r = await rec('go ' + i); if (r.n >= 5) six++; }
  await page.screenshot({ path: __dirname + `/shots/perf${MOB ? '-m' : ''}-go.png` });
  await page.evaluate(() => window.__v2.start({ seed: 4, help: true, chains: 6, react: 1 }));
  // a pack: hold back at 75% stick for the first 25 s (among them), sampling
  for (let i = 0; i < 10; i++) { await page.evaluate(() => { const V = window.__v2; for (let k = 0; k < 75; k++) { V.drive(); V.my = 0.78; V.tick(); } }); const r = await rec('pack ' + i); if (r.n >= 5) six++; if (r.n >= 5 && i === 3) await page.screenshot({ path: __dirname + `/shots/perf${MOB ? '-m' : ''}-pack.png` }); }
  for (let i = 0; i < 40; i++) { const d = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; for (let k = 0; k < 90; k++) { V.drive(); V.tick(); if (D.me.done) return true; } return false; }); const rr = await rec('race ' + i); if (rr.n >= 5) six++; if (d) break; }
  V.check('finished the race while measuring', await page.evaluate(() => window.__ch3.parts.derby.me.done));
  for (let i = 0; i < 30; i++) { const s = await page.evaluate(() => { const c = window.__ch3, V = window.__v2; for (let k = 0; k < 60; k++) V.tick(); return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, step: c.ch3.s.step }; }); if (s.open) { await rec('card ' + s.title); if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE'); } if (s.step === 'done' && !s.open) break; }
  const progs1 = (await frame()).progs;
  console.log(`frames with 5+ riders in view: ${six}`);
  V.check('six riders on screen at least once while measured', six > 0);
  V.check(`derby worst under budget: ${WT} tris (${at1}), ${WC} calls (${at2})`, WT < 600000 && WC < 260);
  V.check(`no shader programs built during the race (${progs0} -> ${progs1})`, progs1 === progs0, `${progs0} -> ${progs1}`);
  V.summary(h);
};
