// Old saves load: a save written before chapter three (chapter two finished: no ch3, no ranch, no look) on Waterville,
// the reef and the Rime Coast; a mid-chapter-three save from before part 8 (step 'mend', no tries/derbyWon fields); and
// a chapter-one-only save. No page errors; ch2 and the relics kept byte for byte after a dive and a save; the derby
// stays off (no riders taken, no course dressing) until derby day.
const V = require('./v3lib.js');
const B = require('../../../ch3b/part3/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const old = B.ch2Done();
  const ch2s = JSON.stringify(old.ch2), rel = JSON.stringify(old.relics);
  for (const map of ['waterville', 'reef', 'rime']) {
    await B.goto(page, h, old, map);
    const mapNow = await page.evaluate(() => window.__dive.mapId);
    await B.startDive(page, 'snorkel');
    await page.waitForTimeout(1500);
    await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 90; i++) d.step(1 / 30); d.save?.(); });
    await page.waitForTimeout(300);
    const raw = await B.read(page);
    const der = await page.evaluate(() => { const D = window.__ch3?.parts?.derby; return D ? { st: D.stateName, out: D.riders.some((r) => r.h?.visible), dressed: D.meshes.some((m) => m.visible) } : null; });
    console.log(map, JSON.stringify({ mapNow, ch3: raw?.ch3 && { step: raw.ch3.step }, der }));
    V.check(`pre-chapter-3 save on ${map}: loads (map ${mapNow}), ch2 byte for byte`, JSON.stringify(raw.ch2) === ch2s, JSON.stringify(raw.ch2));
    V.check(`pre-chapter-3 save on ${map}: relics kept`, Object.entries(JSON.parse(rel)).every(([k, v]) => raw.relics[k] === v), JSON.stringify(raw.relics));
    if (der) V.check(`pre-chapter-3 save on ${map}: the derby off (no riders, no dressing)`, der.st === 'off' && !der.out && !der.dressed, JSON.stringify(der));
  }
  // a mid-chapter-three save from before part 8 (no tries/derbyWon/helpedAbe fields at all), at mending day
  const mid = B.ch2Done({ relics: { ...B.RELICS2, hat: true, saddle: true, bridle: true }, look: { hat: true }, ch3: { step: 'mend', seenOpening: true, traded: true, talked: ['hello', 'hattie', 'dusty'], grapes: 0, trust: 0, mended: 2 }, ranch: { stallion: { name: 'Clover', coat: 'coral', energy: 0.8 }, snailsGiven: [], best: {}, tiers: [] } });
  await B.goto(page, h, mid, 'waterville'); await B.startDive(page, 'snorkel'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 90; i++) d.step(1 / 30); d.save?.(); });
  const raw2 = await B.read(page);
  const der2 = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { st: D.stateName, out: D.riders.some((r) => r.h?.visible), step: window.__ch3.ch3.s.step }; });
  V.check('a pre-part-8 save at mending day loads; the derby off', der2.st === 'off' && !der2.out && der2.step === 'mend' && raw2.ch3.step === 'mend', JSON.stringify({ der2, ch3: raw2.ch3 }));
  // chapter one only: Waterville not open, the reef loads
  const one = { score: 200, shells: 3, story: { ...B.CH1 }, shellIds: [1], completed: { ch1: true } };
  await B.goto(page, h, one, 'waterville');
  const m1 = await page.evaluate(() => window.__dive.mapId);
  V.check('a chapter-one-only save asking for Waterville gets another map', m1 !== 'waterville', m1);
  V.summary(h);
};
