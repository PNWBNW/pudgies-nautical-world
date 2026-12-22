const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  let s = await L.dst(page);
  console.log('initial', JSON.stringify({ state: s.state, LEN: s.LEN, step: s.step, energy: s.energy, riders: s.riders.map(r => [r.id, r.x, r.z, r.mode]) }));
  const info = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { kelp: D.kelpCount, lanes: D.LANES.map(l => ({ id: l.id, ch: l.ch.toFixed(1), f0: l.f0.toFixed(2), f1: l.f1.toFixed(2) })), line: D.lineSpot, grid: D.gridAt, hattie: (() => { const f = window.__ch3.parts.cowboys.folk.hattie; return [f.pos.x.toFixed(1), f.pos.y.toFixed(1), f.pos.z.toFixed(1), f.on, f.shown]; })() }; });
  console.log(JSON.stringify(info));
  const t = await L.toLine(page);
  console.log('toLine', JSON.stringify(t));
  await page.screenshot({ path: __dirname + '/shots/probe-line.png' });
  // talk to Hattie
  const r = await page.evaluate(() => { const c = window.__ch3, B = window.__b; B.press('b'); for (let i = 0; i < 4; i++) B.tick(); return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, word: c.C.act.word }; });
  console.log('talk', JSON.stringify(r));
  await page.evaluate(() => { const B = window.__b; for (let i = 0; i < 40; i++) B.tick(); });
  s = await L.dst(page); console.log('after talk', s.state, s.prog, JSON.stringify(s.riders.map(r => [r.id, r.x, r.z])));
  await page.screenshot({ path: __dirname + '/shots/probe-count.png' });
  await page.evaluate(() => { const B = window.__b; for (let i = 0; i < 100; i++) B.tick(); });
  s = await L.dst(page); console.log('race?', s.state, s.raceT, s.prog);
  // drive forward 6 s
  await page.evaluate(() => { const d = window.__dive, st = d.input.state, B = window.__b; const p0 = d.input.poll; d.input.poll = (dt) => { p0(dt); st.moveY = 1; }; for (let i = 0; i < 180; i++) B.tick(); d.input.poll = p0; });
  s = await L.dst(page); console.log('ran', s.state, s.prog, s.lat, s.d, JSON.stringify(s.riders.map(r => [r.id, r.prog, r.lat, r.v])));
  await page.screenshot({ path: __dirname + '/shots/probe-race.png' });
  L.summary(h);
};
