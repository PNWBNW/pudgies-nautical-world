// MY giving / paying / replay test. Desktop keys only for the verbs (E = BUBBLE/TALK). Step 'grapes', never met Hollis,
// carrying s1, s2, s3. Talk to Hollis: his two first lines verbatim, then Gumdrop, Captain, Sir Slime (+5 each), the kids'
// lines verbatim. Saved. Talk again: nothing more. Reload: kept; the tank seen from the water with 3 in it (a still).
// Replay 3 (the game's replayChapter): ch3, ranch gone; ch3paid, shells, ch2, relics, story, shellIds byte-identical.
// After: s1 again pays 0 (no "+5" on its page), s4 (new) pays 5.
const L = require('./lib.js');
const HOLLIS = ["Kids keep asking for a pet sea snail. Can't say I blame 'em, they're good company and they never talk back.", "But a pet ain't a toy. Bring one by, and we'll learn 'em how to keep it right."];
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('grapes', { snailsCarried: ['s1', 's2', 's3'] }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  let s = await L.sst(page); const sh0 = s.shells;
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  const atHollis = () => page.evaluate((H) => { const B = window.__b; B.swim({ x: H.x, y: -0.3, z: H.z - 2.2 }, 1, 1.0, 60); B.wait(0.6, 0); }, H);
  await atHollis();
  const word = await L.btnB(page);
  // read the whole card with the E key (TALK, then next)
  const readE = async (max = 25) => {
    const seen = [];
    await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
    for (let k = 0; k < max; k++) { const c = await L.cardNow(page); if (!c) break; seen.push(c); if (c.pick) break; await page.keyboard.press('KeyE'); await page.waitForTimeout(220); }
    return seen;
  };
  const pages = await readE();
  for (const p of pages) console.log('  [' + p.title + '] ' + p.text);
  s = await L.sst(page);
  check('BUBBLE reads TALK by Hollis', word === 'TALK', word);
  check("Hollis's first lines verbatim, first", pages[0] && pages[0].text.includes(HOLLIS[0]) && pages[1] && pages[1].text.includes(HOLLIS[1]) && pages[0].title === 'Hollis Quill');
  const titles = pages.map((p) => p.title);
  check('the three named Gumdrop, Captain, Sir Slime in order', titles.indexOf('Gumdrop') < titles.indexOf('Captain') && titles.indexOf('Captain') < titles.indexOf('Sir Slime') && titles.indexOf('Gumdrop') > 1, JSON.stringify(titles));
  check('each named page says +5 pearl shells', ['Gumdrop', 'Captain', 'Sir Slime'].every((n) => (pages.find((p) => p.title === n) || {}).text?.includes('+5 pearl shells')));
  check("Pip: \"Is it a boy snail or a girl snail?\" / Tumble: \"It's a SNAIL snail.\" / \"No sea grapes, those are for the stallions!\"", pages.some((p) => p.title === 'Pip' && p.text === '"Is it a boy snail or a girl snail?"') && pages.some((p) => p.title === 'Tumble' && p.text === '"It\'s a SNAIL snail."') && pages.some((p) => p.text === '"No sea grapes, those are for the stallions!"'));
  check('+15 shells, carried now empty, given s1,s2,s3', s.shells === sh0 + 15 && s.carried.length === 0 && s.given.join() === 's1,s2,s3', `${sh0}->${s.shells}`);
  let sv = await L.read(page);
  check('saved: shells, ch3paid.snails, ranch.snailsGiven', sv.shells === sh0 + 15 && JSON.stringify(sv.ch3paid) === '{"snails":["s1","s2","s3"],"wanderer":false}' && sv.ranch.snailsGiven.join() === 's1,s2,s3', JSON.stringify(sv.ch3paid) + ' ' + sv.shells);
  // again: nothing more
  const again = await readE();
  s = await L.sst(page);
  check('talking again: no snail pages, no pay', s.shells === sh0 + 15 && !again.some((p) => /pearl shells/.test(p.text)), JSON.stringify(again.map((p) => p.title)));
  // the giving card's look (a still): reopen? take a shot of the second time instead; the tank from the water
  await page.evaluate(() => window.__ch3.parts.story.hide());
  // reload
  await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('reload: given and paid kept, their wild spots empty', s.given.join() === 's1,s2,s3' && !s.shown[0] && !s.shown[1] && !s.shown[2] && s.shown[3] && s.shells === sh0 + 15, JSON.stringify({ g: s.given, shown: s.shown }));
  // the tank from the top of the water, 6 m off the porch, facing it
  const T = await page.evaluate(() => window.__ch3.parts.snails.TANK);
  await page.evaluate((T) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 8; i++) { P.pos.set(T.x + 1, -2.4, T.z - 7); P.vel.set(0, 0, 0); P.yaw = 0; B.tick(); } B.swim({ x: T.x + 1, y: -0.2, z: T.z - 6.5 }, 1, 0.4, 10); P.yaw = Math.atan2(T.x - P.pos.x, T.z - P.pos.z); B.wait(1.5, 0); }, T);
  s = await L.sst(page);
  const above = await page.evaluate(() => window.__dive.topside.above);
  check('from the top of the water: the tank shows, 3 kept snails in it', above && s.tank && s.inTank.filter(Boolean).length === 3, JSON.stringify({ above, tank: s.tank, inTank: s.inTank }));
  await page.screenshot({ path: __dirname + '/shots/tank-from-water.png' });
  // Hollis's own spot: can you see the tank from where you give?
  await page.evaluate((H) => { const B = window.__b, P = window.__dive.P; B.swim({ x: H.x, y: -0.2, z: H.z - 2.5 }, 1, 0.6, 40); P.yaw = 0; B.wait(1, 0); }, H);
  await page.screenshot({ path: __dirname + '/shots/hollis-spot.png' });
  // replay chapter three
  const before = await L.read(page);
  await Promise.all([page.waitForNavigation({ timeout: 120000 }), page.evaluate(() => window.__dive.replayChapter(3))]);
  await L.ready(page); await page.waitForTimeout(400);
  sv = await L.read(page);
  const same = ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed', 'ch3paid', 'shells', 'look', 'score'].filter((k) => JSON.stringify(sv[k]) !== JSON.stringify(before[k]));
  check('replay: ch3 and ranch deleted', !('ch3' in sv) && !('ranch' in sv));
  check('replay: ch3paid, shells, ch2, relics, story, shellIds, completed, look, score unchanged', same.length === 0, same.join());
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.snails, null, { timeout: 60000 });
  await page.click('#start');
  await L.waitStills(page); await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
  await page.evaluate((o) => window.__dive.setOutfit(o), 'snorkel'); await page.evaluate(() => { window.__dive.input.state.enabled = true; }); await L.setup(page);
  s = await L.sst(page);
  check('after replay: all 8 back on their rocks, tank empty', s.shown.every(Boolean) && s.given.length === 0 && s.inTank.every((x) => !x) && s.paid.snails.join() === 's1,s2,s3', JSON.stringify(s));
  const sh1 = s.shells;
  // hold still by s1 and s4 (the bot: swim close, let go)
  for (const id of ['s1', 's4']) {
    const r = await page.evaluate((id) => { const B = window.__b, d = window.__dive, P = d.P, S = window.__ch3.parts.snails, sp = S.spots.find((q) => q.id === id), c = S.centre(id);
      const a = { x: c.x + sp.up.x * 0.8, y: Math.min(-0.5, c.y + sp.up.y * 0.8), z: c.z + sp.up.z * 0.8 };
      for (let i = 0; i < 6; i++) { P.pos.set(a.x + sp.up.x * 3, Math.min(-0.5, a.y), a.z + sp.up.z * 3); P.vel.set(0, 0, 0); B.tick(); }
      B.swim(a, 0.6, 0.4, 20); for (let k = 0; k < 3 && !S.state().carried.includes(id); k++) { B.wait(2.2, 0); if (!S.state().carried.includes(id)) B.swim(c, 0.25, 0.9, 2); }
      return S.state().carried.includes(id); }, id);
    check(`after replay: ${id} found again by holding still`, r);
  }
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await atHollis();
  const p2 = await readE();
  for (const p of p2) console.log('  [' + p.title + '] ' + p.text);
  s = await L.sst(page);
  const g1 = p2.find((p) => p.title === 'Gumdrop'), g2 = p2.find((p) => p.title === 'Captain');
  check('after replay: s1 (Gumdrop again) shows no +5; s4 (Captain) shows +5', g1 && !g1.text.includes('+5') && g2 && g2.text.includes('+5'));
  check('after replay: shells +5 only', s.shells === sh1 + 5, `${sh1}->${s.shells}`);
  sv = await L.read(page);
  check('saved: ch3paid s1,s2,s3,s4; given s1,s4', JSON.stringify(sv.ch3paid.snails) === '["s1","s2","s3","s4"]' && sv.ranch.snailsGiven.join() === 's1,s4' && sv.shells === sh1 + 5);
  L.summary(h);
};
