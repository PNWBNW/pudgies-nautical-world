// verify2/steps.js: an OLD save (chapter two finished, never seen Waterville: no ch3, no hat) loads; Dive in plays the
// opening; in the water the arrival beats run: the hello at the open surface by the pier, then Dusty's card (by a real
// tap on the mark) -> step 'grapes'; '?' shows the doc's goal; a reload resumes; the save keeps the doc's ch3 shape and
// leaves ch2, relics' old keys, story, shellIds, rimeShellIds and completed byte-identical. Then the other order
// (Dusty first, then tapping Ma Hattie) also moves the step on.
const V = require('./vlib.js');
const KEYS = ['step', 'seenOpening', 'traded', 'talked', 'grapes', 'trust', 'snailsCarried', 'mended', 'helpedAbe', 'derbyWon', 'tries', 'done'];
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const tap = async (x, y) => { if (mobile) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  const tapSel = async (sel) => { const r = await page.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel); await tap(r.x, r.y); };
  const old = V.ch2Done();   // exactly what a chapter-two-finished player has: no ch3, ranch, look, hat
  await V.gotoWV(page, h, old);
  const raw0 = JSON.parse(await V.raw(page));
  V.check('old save: Waterville title loads with no page error', h.log.filter((l) => /pageerror/.test(l)).length === 0);
  // Dive in -> the opening; tap through it
  await page.waitForTimeout(800);
  await page.click('#start');
  await V.waitStills(page);
  const end = await V.tapTo(page, Infinity, 260);
  await page.waitForFunction(() => window.__dive.G.mode === 'play', null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.__dive.setOutfit('snorkel'); });
  let s = await V.state(page);
  V.check('after the opening: in the water at step arrive, nothing talked yet', s.step === 'arrive' && s.talked.length === 0 && !s.open, JSON.stringify({ step: s.step, talked: s.talked, open: s.open, end }));
  // '?' before the hello: Tom's line and the goal
  await tapSel('#quest'); await page.waitForTimeout(150);
  s = await V.state(page);
  console.log('  ? card:', s.title, '|', s.text);
  V.check("'?' shows the arrival goal (and Tom's line)", s.open && /Tell 'em Tom sent you/.test(s.text), s.text);
  await tapSel('#quest'); await page.waitForTimeout(150);
  V.check("'?' again shuts it", !(await V.state(page)).open);
  // "Tom sent you": does anyone in Waterville answer it? (the doc has no reply line; we only report what shows)
  // up near the pier at the open surface: the hello
  const ha = await V.folk(page, 'hattie');
  await V.put(page, ha.ax - 8, -0.4, ha.az - 6, V.yawTo(ha.ax - 8, ha.az - 6, ha.ax, ha.az), 0, 10);
  await V.run(page, 0.5);
  s = await V.state(page);
  V.check('the hello opens by itself at the pier', s.open && s.kind === 'hello' && s.title === 'Ma Hattie Marlow', JSON.stringify({ open: s.open, kind: s.kind, title: s.title }));
  console.log('  hello page 1:', s.text);
  const helloAny = /Tom/i.test(s.text);
  console.log('  does the hello mention Tom?', helloAny);
  // read it by BUBBLE (3 pages) and it shuts
  for (let i = 0; i < 3; i++) { await tapSel('#btnB'); await page.waitForTimeout(150); }
  s = await V.state(page);
  V.check('BUBBLE reads the hello to its end and shuts it', !s.open, JSON.stringify(s));
  V.check('still arrive until Dusty', s.step === 'arrive' && s.talked.includes('hello'), JSON.stringify(s.talked));
  await tapSel('#quest'); await page.waitForTimeout(150);
  s = await V.state(page);
  console.log('  ? card after hello:', s.text);
  V.check("'?' after the hello points to Dusty", /Dusty/.test(s.text), s.text);
  await tapSel('#quest'); await page.waitForTimeout(100);
  // Dusty: in the barn by the pocket, by a real tap on the mark
  const du = await V.folk(page, 'dusty');
  await V.put(page, du.ax - 3, du.ay, du.az, V.yawTo(du.ax - 3, du.az, du.ax, du.az), 0, 12);
  await V.run(page, 0.3);
  const m = await V.markRect(page, 'Talk to Dusty Reed');
  V.check("Dusty's mark shows in the barn", !!m && m.hit, JSON.stringify(m));
  if (m) await tap(m.x, m.y);
  await page.waitForTimeout(200);
  s = await V.state(page);
  V.check("Dusty's card opens with the doc's grapes speech", s.open && s.speaker === 'dusty' && /^"?Sea grapes\./.test(s.text.trim()), s.text);
  V.check("step moves to grapes once hello and Dusty are both met", s.step === 'grapes' && ['hello', 'hattie', 'dusty'].every((k) => s.talked.includes(k)), JSON.stringify({ step: s.step, talked: s.talked }));
  await tapSel('#story-x'); await page.waitForTimeout(100);
  await tapSel('#quest'); await page.waitForTimeout(150);
  s = await V.state(page);
  V.check("'?' now shows 'Find sea grapes on the flats.'", /Find sea grapes on the flats\./.test(s.text), s.text);
  await tapSel('#quest'); await page.waitForTimeout(100);
  // the save
  await page.evaluate(() => window.__dive.save());
  const sv = JSON.parse(await V.raw(page));
  V.check('ch3 has exactly the doc\'s keys', JSON.stringify(Object.keys(sv.ch3).sort()) === JSON.stringify([...KEYS].sort()), JSON.stringify(Object.keys(sv.ch3)));
  V.check('ch3 values: step grapes, talked [hello, hattie, dusty], seen and traded', sv.ch3.step === 'grapes' && sv.ch3.seenOpening && sv.ch3.traded && sv.ch3.talked.length === 3, JSON.stringify(sv.ch3));
  for (const k of ['ch2', 'story', 'shellIds', 'rimeShellIds', 'completed', 'score']) V.check(`${k} byte-identical to the old save`, JSON.stringify(sv[k]) === JSON.stringify(raw0[k]), JSON.stringify(sv[k]).slice(0, 80));
  V.check('old relics kept, trade adds hat/saddle/bridle (compass kept as won)', Object.keys(raw0.relics).every((k) => sv.relics[k] === raw0.relics[k]) && sv.relics.hat && sv.relics.saddle && sv.relics.bridle, JSON.stringify(sv.relics));
  V.check('no unknown top-level keys added', Object.keys(sv).every((k) => k in raw0 || ['ch3', 'ranch', 'ch3paid', 'look', 'relics', 'watervilleShellIds', 'counts', 'records', 'firstDepth', 'seen', 'bait', 'outfit', 'muted', 'brinewick'].includes(k) || k in V.ch2Done()), JSON.stringify(Object.keys(sv).filter((k) => !(k in raw0))));
  console.log('  new top-level keys:', JSON.stringify(Object.keys(sv).filter((k) => !(k in raw0))));
  // reload: resumes at grapes, no hello
  await page.reload(); await V.ready(page); await page.waitForTimeout(600);
  await V.dive(page, 'snorkel');
  await V.put(page, ha.ax - 8, -0.4, ha.az - 6, 0, 0, 10); await V.run(page, 1);
  s = await V.state(page);
  V.check('reload: step grapes, no hello', s.step === 'grapes' && !s.open, JSON.stringify({ step: s.step, open: s.open }));
  // the other order: Dusty first, then tap Ma Hattie
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await page.waitForTimeout(600);
  await V.dive(page, 'snorkel');
  await V.put(page, du.ax - 3, du.ay, du.az, V.yawTo(du.ax - 3, du.az, du.ax, du.az), 0, 12); await V.run(page, 0.3);
  await tapSel('#btnB'); await page.waitForTimeout(150);
  s = await V.state(page);
  V.check('Dusty first (BUBBLE): card opens, still arrive', s.speaker === 'dusty' && s.step === 'arrive', JSON.stringify({ sp: s.speaker, step: s.step }));
  await tapSel('#story-x'); await page.waitForTimeout(100);
  // under the pier (no hello there), tap Ma Hattie's mark
  await V.put(page, ha.ax + 1, -1.6, ha.az - 3.5, V.yawTo(ha.ax + 1, ha.az - 3.5, ha.ax, ha.az), 0.3, 12); await V.run(page, 0.3);
  s = await V.state(page);
  if (s.open) console.log('  (a card was up under the pier:', s.kind, ')');
  const mh = await V.markRect(page, 'Talk to Ma Hattie Marlow');
  if (mh) await tap(mh.x, mh.y); else await tapSel('#btnB');
  await page.waitForTimeout(200);
  s = await V.state(page);
  V.check('then Ma Hattie by tap: her hello pages, and the step moves on to grapes', s.speaker === 'hattie' && s.step === 'grapes', JSON.stringify({ sp: s.speaker, step: s.step, talked: s.talked, mark: !!mh }));
  V.summary(h);
};
