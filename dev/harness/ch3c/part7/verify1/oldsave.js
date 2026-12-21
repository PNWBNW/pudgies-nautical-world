// verify1/oldsave.js: a save from a completed chapter 2 (no ch3, no ranch, no look), as deep-dive writes it: the title
// loads (reef default), Waterville unlocks and loads, mend sleeps with the corral whole, no page errors; and the
// reef and the Rime Coast never fetch mend.js.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  const reqs = [];
  page.on('request', (r) => reqs.push(r.url()));
  const s0 = L.ch2Done();
  await L.goto(page, h, s0, null);
  const t = await page.evaluate(() => ({ map: window.__dive.mapId, cards: [...document.querySelectorAll('.map-card[data-map]')].map((c) => c.dataset.map + ':' + (c.classList.contains('locked') ? 'locked' : 'open')) }));
  console.log(JSON.stringify(t));
  check('old save: the title loads', !!t.map);
  check('reef/rime never fetch mend.js (first load)', !reqs.some((u) => /mend\.js/.test(u)), reqs.filter((u) => /ch3|mend/.test(u)).join());
  await L.setMap(page, 'rime');
  check('rime never fetches mend.js', !reqs.some((u) => /mend\.js/.test(u)));
  await L.setMap(page, 'waterville');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.mend, null, { timeout: 60000 });
  const w = await page.evaluate(() => { const m = window.__ch3.parts.mend; return { map: window.__dive.mapId, step: window.__ch3.ch3.s.step, mended: window.__ch3.ch3.s.mended, on: m.state().on, rope: m.meshes.ropeWhole.visible, frayed: m.meshes.ropeFrayed.visible }; });
  console.log(JSON.stringify(w));
  check('waterville loads on the old save: step arrive, mended 0, mend asleep, rope whole', w.map === 'waterville' && w.step === 'arrive' && w.mended === 0 && !w.on && w.rope && !w.frayed, JSON.stringify(w));
  check('waterville fetched mend.js', reqs.some((u) => /mend\.js/.test(u)));
  const raw = JSON.parse(await L.raw(page));
  check('old save keys for ch2 untouched on load', JSON.stringify(raw.ch2) === JSON.stringify(s0.ch2) && JSON.stringify(raw.completed) === JSON.stringify(s0.completed) && JSON.stringify(raw.story) === JSON.stringify(s0.story));
  L.summary(h);
};
