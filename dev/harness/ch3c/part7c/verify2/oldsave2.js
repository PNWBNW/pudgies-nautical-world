// Verifier 2: a pre-chapter-3 save (chapter 2 completed, no ch3 block) loads on the reef and Waterville titles
// byte-identical; Dive in on Waterville plays the opening (tapped through), then the folk are out in the water: Ma
// Hattie treading at the top by the pier, a snorkel diver gets her hello there; every chapter 1/2 field of the save is
// unchanged afterwards (only ch3/look/relics/ranch-type additions).
const B = require('../../../ch3b/part3/lib.js');
const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const oldObj = B.ch2Done();
  const old = JSON.stringify(oldObj);
  await B.goto(page, h, old, 'reef');
  await page.waitForTimeout(1500);
  B.check('old save: reef title, save byte-identical', (await B.raw(page)) === old);
  await B.setMap(page, 'waterville');
  await page.waitForTimeout(1000);
  B.check('old save: Waterville title, save byte-identical', (await B.raw(page)) === old);
  await page.evaluate(() => document.getElementById('start').click());
  await B.waitStills(page, 60000);
  await B.tapTo(page, Infinity, 300);
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys && window.__dive.G.mode !== 'cutscene', null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, c3 = window.__ch3, cb = c3.parts.cowboys, w = d.world, f = cb.folk.hattie;
    for (let i = 0; i < 60; i++) d.step(1 / 30);
    const folk = cb.list.filter((x) => x.on).map((x) => ({ id: x.id, pose: x.pose, gap: +(x.pos.y + w.floorDepth(x.pos.x, x.pos.z)).toFixed(2), y: +x.pos.y.toFixed(2) }));
    // swim to Hattie at the top (the stick), as a new arrival would
    d.input.state.enabled = true;
    const tx = f.spot.x, tz = f.spot.z; let k = Math.round(window.__b.swim(new window.__b.V(tx, -0.4, tz), 1, 3.5, 120) * 30);
    for (let i = 0; i < 90 && !c3.parts.story.open; i++) d.step(1 / 30);
    return { folk, step: c3.ch3.s.step, open: c3.parts.story.open, speaker: c3.parts.story.speaker, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent.slice(0, 90), hattieY: +f.mesh.position.y.toFixed(2), py: +P.pos.y.toFixed(2), frames: k };
  });
  console.log(JSON.stringify(r));
  B.check('old save: folk out in water poses (riders sit), middles > 0.8 m over the sand', r.folk.length >= 8 && r.folk.every((f) => (['sunny', 'rosa', 'abe'].includes(f.id) ? f.pose === 'sit' : ['tread', 'twave', 'swim'].includes(f.pose)) && f.gap > 0.8), JSON.stringify(r.folk));
  B.check("old save: swimming at the top from the spawn to Ma Hattie opens her hello (she's at the surface)", r.open && r.speaker === 'hattie' && /Tom Finley/.test(r.text) && Math.abs(r.hattieY) < 0.6, JSON.stringify(r));
  const s = await B.read(page);
  const changed = Object.keys(oldObj).filter((k) => JSON.stringify(oldObj[k]) !== JSON.stringify(s[k]) && !['relics', 'look'].includes(k));
  B.check('old save: every chapter 1/2 field unchanged after the opening and the hello', changed.length === 0 && JSON.stringify(Object.fromEntries(Object.entries(s.relics).filter(([k]) => k in oldObj.relics))) === JSON.stringify(oldObj.relics), changed.join(',') + ' ' + JSON.stringify(s.relics));
  B.summary(h);
};
