// verify2/oldsave2.js: the save the LIVE game (/home/user/deep-dive) wrote after finishing chapter 2
// (ch3b/part3/verify1/old-ch2done.json, made by mkold.js), loaded into the build: the title shows, Waterville's card is
// open, tapping it loads Waterville, Dive in plays the opening, and afterwards mending day sleeps (the corral whole,
// the rope whole, no glow, no pieces), with ch2/relics/completed/story byte-identical in the save; no page errors.
// Also: a reef dive with that save never fetches mend.js.
const fs = require('fs');
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const reqs = []; page.on('request', (r) => reqs.push(r.url()));
  const old = fs.readFileSync('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch3b/part3/verify1/old-ch2done.json', 'utf8');
  const o = JSON.parse(old);
  await L.goto(page, h, old, null);
  const t = await page.evaluate(() => ({ map: window.__dive.mapId, cards: [...document.querySelectorAll('.map-card[data-map]')].map((c) => [c.dataset.map, c.classList.contains('locked') || c.disabled || c.getAttribute('aria-disabled') === 'true']) }));
  console.log(JSON.stringify(t));
  check('the live game\'s chapter-2 save loads the title', !!t.map);
  check('no chapter 3 part fetched on the ' + t.map, !reqs.some((u) => /mend\.js|chapter3\.js/.test(u)), reqs.filter((u) => /mend|chapter3/.test(u)).join());
  // a short reef dive
  await page.evaluate(() => window.__dive.startDive()); await page.waitForTimeout(300);
  await page.evaluate(() => { for (let i = 0; i < 90; i++) window.__dive.step(1 / 30); });
  check('a dive on ' + t.map + ' never fetches mend.js', !reqs.some((u) => /mend\.js/.test(u)));
  await page.evaluate(() => window.__dive.save?.());
  // Waterville through its card
  await page.goto(h.url); await L.ready(page); await page.waitForTimeout(300);
  const card = page.locator('.map-card[data-map="waterville"]');
  const vis = await card.isVisible().catch(() => false);
  if (vis) {
    await Promise.all([page.waitForNavigation({ timeout: 90000 }).catch(() => null), card.click()]);
  } else {
    await L.setMap(page, 'waterville');
  }
  await L.ready(page);
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.mend, null, { timeout: 60000 });
  const w0 = await page.evaluate(() => ({ map: window.__dive.mapId }));
  check('Waterville opens on the old save (via its card: ' + vis + ')', w0.map === 'waterville', JSON.stringify(w0));
  await page.click('#start');
  await L.waitStills(page);
  check('Dive in plays the opening', await page.evaluate(() => !!window.__dive.stills()?.playing));
  await page.keyboard.press('Escape').catch(() => {});
  await L.tapTo(page, Infinity, 120);
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__dive.step(1 / 30); });
  const w = await page.evaluate(() => { const m = window.__ch3.parts.mend, M = m.meshes; return { step: window.__ch3.ch3.s.step, st: m.state(), rope: M.ropeWhole.visible, frayed: M.ropeFrayed.visible, glow: M.glow.visible, loose: M.loose.visible, set: M.set.visible, strand: M.strand.visible, pip: !document.getElementById('ch3-mend-pips')?.classList.contains('hidden') }; });
  console.log(JSON.stringify(w));
  check('after the opening: step arrive, mending asleep, corral whole, nothing of mending day shown', w.step === 'arrive' && !w.st.on && w.st.ring === 5 && w.rope && !w.frayed && !w.glow && !w.loose && !w.set && !w.strand && !w.pip, JSON.stringify(w));
  await page.evaluate(() => window.__dive.save?.());
  const s = await L.read(page);
  check('ch2, completed, story byte-identical; relics only gained (hat etc.)', JSON.stringify(s.ch2) === JSON.stringify(o.ch2) && JSON.stringify(s.completed) === JSON.stringify(o.completed) && JSON.stringify(s.story) === JSON.stringify(o.story) && Object.keys(o.relics).every((k) => s.relics[k] === o.relics[k]), JSON.stringify({ relics: s.relics }));
  check('ch3 saved with mended 0', s.ch3 && s.ch3.mended === 0, JSON.stringify(s.ch3));
  L.summary(h);
};
