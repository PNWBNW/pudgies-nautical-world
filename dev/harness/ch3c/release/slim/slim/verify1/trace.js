// the same thumbs on the base and on the lab build: where you go, what you bump, air, talk word, folk, the ride. OUT=<file>
const L = require('../../../../part7/lib.js'), fs = require('fs');
module.exports = async (page, h) => {
  await page.addInitScript(() => { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__hold ? 0 : r((t) => { if (!window.__hold) f(t); })); });
  await page.setViewportSize({ width: 844, height: 390 });
  const out = {}, info = {};
  const hold = () => page.evaluate(() => { window.__hold = true; let a = 4242; Math.random = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; const d = window.__dive; d.fish.setRandom && d.fish.setRandom(Math.random); d.fish.reset && d.fish.reset(); });
  const legs = async (name, start, list) => { out[name] = await page.evaluate(([s, list]) => { const d = window.__dive, P = d.P, st = d.input.state, poll = d.input.poll, T = []; let c = {}; d.input.poll = (dt) => { poll(dt); st.moveY = c.y || 0; st.moveX = c.x || 0; st.moving = !!(c.y || c.x); st.lookX = 0; st.lookY = 0; st.lookDX = c.lx || 0; st.lookDY = c.ly || 0; };
      st.enabled = true; for (let i = 0; i < 30; i++) { P.pos.set(...s); P.vel.set(0, 0, 0); P.yaw = s[3] || 0; P.pitch = 0; d.step(1 / 30); } let n = 0, bumps = 0; const V = P.pos.clone();
      for (const [secs, k] of list) { c = k; if (k.yaw != null) P.yaw = k.yaw; if (k.pitch != null) P.pitch = k.pitch; if (k.a) { st.a.pressed = true; st.a.down = true; } for (let i = 0; i < secs * 30; i++) { if (k.hold != null) P.pitch = k.hold; d.step(1 / 30); if (k.a && i === (k.a - 1)) { st.a.down = false; st.a.released = true; } if (++n % 5 === 0) T.push([P.pos.x, P.pos.y, P.pos.z, P.air, P.vel.length(), d.G.surfK || 0, d.G.leapK || 0].map((x) => +x.toFixed(4))); } }
      d.input.poll = poll; const c3 = window.__ch3; const o = { T }; if (c3 && c3.parts && c3.parts.cowboys) o.folk = Object.fromEntries(c3.parts.cowboys.list.map((f) => [f.id, [f.pos.x, f.pos.y, f.pos.z, f.water || 0, f.pose].map((x) => (typeof x === 'number' ? +x.toFixed(4) : x))])); return o; }, [start, list]); };
  // an old save: chapter 2 done, no ch3
  const old = L.ch2Done({}); delete old.ch3; delete old.ranch;
  await L.goto(page, h, old, 'reef'); info.reef = await page.evaluate(() => window.__dive.mapId); await L.startDive(page, 'snorkel'); await hold();
  const sp = await page.evaluate(() => { const P = window.__dive.P; return [P.pos.x, P.pos.z]; });
  const A = [[4, { y: 1 }], [2, { y: 1, a: 1 }], [2, { y: 1, x: 0.5, a: 20 }], [5, { y: 1, hold: -0.9 }], [3, { y: 1, a: 1 }], [5, { y: 1, hold: 0.9, yaw: 2 }], [2, { y: 1, a: 15, hold: 0.9 }], [4, {}]];
  await legs('reef snorkel', [sp[0], -4, sp[1], 0], A); await legs('reef other way', [sp[0], -6, sp[1], 3.6], A);
  await page.evaluate(() => { window.__hold = false; }); await L.setMap(page, 'rime'); info.rime = await page.evaluate(() => window.__dive.mapId); await L.startDive(page, 'scuba'); await hold();
  const rp = await page.evaluate(() => { const P = window.__dive.P; return [P.pos.x, P.pos.z]; });
  await legs('rime scuba', [rp[0], -5, rp[1], 0], A); await legs('rime other way', [rp[0], -9, rp[1], 2.5], A);
  await L.setMap(page, 'waterville'); info.wv = await page.evaluate(() => ({ map: window.__dive.mapId, step: window.__ch3 && window.__ch3.ch3.s.step })); console.log(JSON.stringify(info));
  await L.gotoWV(page, h, L.seedStep('arrive')); await L.dive(page, 'snorkel'); await hold();
  const f = await page.evaluate(() => { const F = window.__ch3.parts.cowboys.folk; return Object.fromEntries(Object.entries(F).map(([k, v]) => [k, [v.pos.x, v.pos.y, v.pos.z]])); });
  await legs('waterville pier', [f.hattie[0] + 9, -1.2, f.hattie[2] + 2, -1.7], A); await legs('waterville porch', [f.hollis[0], -1.5, f.hollis[2] - 9, 0], A);
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-care', 'fed'] }, L.STAL('Pickle', 'coral', 1))); await L.dive(page, 'snorkel'); await hold();
  await page.evaluate(() => { const R = window.__ch3.parts.ride, d = window.__dive; if (R.riding) R.dismount(); R.place('near'); R.h.pos.set(-150, -1.48, -150); R.h.yaw = 0.4; R.mount(null, { seated: true }); });
  out.ride = await page.evaluate(() => { const d = window.__dive, st = d.input.state, R = window.__ch3.parts.ride, poll = d.input.poll, T = []; let c = {}; d.input.poll = (dt) => { poll(dt); st.moveY = c.y || 0; st.moveX = c.x || 0; st.moving = true; st.lookDX = 0; st.lookDY = 0; }; for (const [secs, k] of [[1, {}], [4, { y: 1 }], [3, { y: 1, x: 0.6, a: 1 }], [4, { y: 1, x: -0.6 }], [6, { y: 1, a: 1 }], [2, {}]]) { c = k; for (let i = 0; i < secs * 30; i++) { if (k.a) st.a.down = true; d.step(1 / 30); if (i % 5 === 0) T.push([R.h.pos.x, R.h.pos.y, R.h.pos.z, R.h.yaw, d.penguin.root.position.y - R.h.pos.y, d.penguin.root.position.x - R.h.pos.x, d.P.pos.y].map((x) => +x.toFixed(4))); } st.a.down = false; } d.input.poll = poll; return { T, riding: R.riding }; });
  await page.screenshot({ path: __dirname + '/shots/ride-now.png' });
  fs.writeFileSync(process.env.OUT, JSON.stringify({ out, info }));
  L.check('all three maps loaded from the old save', info.reef === 'reef' && info.rime === 'rime' && info.wv.map === 'waterville' && info.wv.step === 'arrive', JSON.stringify(info));
  console.log('console problems', JSON.stringify(h.log.filter((l) => /pageerror|\[error\]|\[warning\]/.test(l) && !/GL Driver|GPU stall/.test(l)).slice(0, 5)));
  L.summary(h);
};
