// The last of the 8: all found (7 given, Old Wanderer found), Pip and Tumble give you one of Gumdrop's babies. The card
// waits on its name tag: three names to pick from (nothing typed; a tap, a click, or 1/2/3). Then it is in the tank with
// its tag, it waves an eyestalk as you swim past, Pip's snail-shell charm hangs on your saddle, and Tumble and Hollis
// have the last word: "Is the mama lonely out there?" "Nope. She's home." Reload keeps it all.
// node harness.js ch3c/part9/baby.js [--mobile]
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed9({ snailsCarried: ['s7'], talked: [...L.TALKED9, 'hollis', 'mama', 'saddled'], __paid: { snails: ['s1', 's2', 's3', 's4', 's5', 's6'], wanderer: true } }, { snailsGiven: ['s1', 's2', 's3', 's4', 's5', 's6'], wandererFound: true }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  let s = await L.sst(page);
  const sh0 = s.shells;
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  await L.put(page, H.x, -0.3, H.z - 2.2, 0, 0, 30);
  await page.evaluate(() => { window.__b.press('b'); for (let i = 0; i < 6; i++) window.__b.tick(); });
  let pages = await L.readCard(page);
  console.log(JSON.stringify(pages.map((p) => p.title + ': ' + p.text.slice(0, 50))));
  s = await L.sst(page);
  check('the seventh given: named (the kids\' seventh name), +5', pages.some((p) => p.title === 'Marigold') && s.shells === sh0 + 5, `${sh0} -> ${s.shells}`);
  const last = pages[pages.length - 1];
  check('all 8 found: the card comes to one of Gumdrop\'s babies and its name tag, three names', last && last.pick && await page.evaluate(() => document.querySelectorAll('#ch3-baby-pick button').length) === 3, JSON.stringify(last));
  // BUBBLE doesn't skip it
  await page.evaluate(() => { window.__b.press('b'); for (let i = 0; i < 6; i++) window.__b.tick(); });
  check('BUBBLE waits on the pick (the card stays on the names)', await page.evaluate(() => !!document.getElementById('ch3-baby-pick') && window.__ch3.parts.story.open));
  // the buttons: 44 px+ and tapped (touch) or clicked
  const box = await page.evaluate(() => { const r = document.querySelectorAll('#ch3-baby-pick button')[1].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; });
  check('the name buttons are thumb-sized (44 px+)', box[2] >= 44 && box[3] >= 44, JSON.stringify(box));
  if (MOB) await page.touchscreen.tap(box[0], box[1]); else await page.mouse.click(box[0], box[1]);
  await page.waitForTimeout(300);
  s = await L.sst(page);
  check(`${MOB ? 'a tap' : 'a click'} names it: Gumball`, s.baby === 'Gumball' && s.talked.includes('baby-1'), String(s.baby));
  const rest = await L.readCard(page);
  console.log(JSON.stringify(rest.map((p) => p.title + ': ' + p.text.slice(0, 50))));
  check('then its tag in the tank, Pip\'s charm, and the last word, word for word', rest.some((p) => p.text.includes('Gumball')) && rest.some((p) => p.title === 'Tumble' && p.text.includes('Is the mama lonely out there?')) && rest.some((p) => p.title === 'Hollis Quill' && p.text.includes("Nope. She's home.")));
  // the tank from the top of the water: the baby and its tag, and it waves an eyestalk as you swim past
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await L.put(page, -3.5, -2.2, 27, 0, 0, 10);
  await L.put(page, -3.5, -0.3, 27, 0, 0, 2);
  await page.evaluate(() => window.__b.wait(1.0, 0));
  s = await L.sst(page);
  const tag = await page.evaluate(() => window.__ch3.parts.snails.meshes.tag.visible);
  check('in the tank: all 7 kept, the baby, its name tag', s.tank && s.inTank.filter(Boolean).length === 8 && tag, JSON.stringify(s.inTank));
  let waved = false; for (let k = 0; k < 12 && !waved; k++) { await page.evaluate(() => window.__b.wait(0.5, 0)); s = await L.sst(page); waved = s.wave >= 0 || s.log.some((e) => e.what === 'wave'); }
  check('swimming past, the baby waves an eyestalk', waved);
  await page.screenshot({ path: __dirname + '/shots/baby-tank' + (MOB ? '-m' : '') + '.png' });
  // the charm on your saddle (your stallion by you)
  await page.evaluate(() => { const R = window.__ch3.parts.ride, P = window.__dive.P; R.place('near'); R.h.pos.set(P.pos.x + 2.2, -0.5, P.pos.z); for (let i = 0; i < 10; i++) window.__b.tick(); });
  s = await L.sst(page);
  check('Pip\'s snail-shell charm hangs on your saddle', s.charmed && s.charm, JSON.stringify({ charmed: s.charmed, charm: s.charm }));
  // '?' tally
  const goal = await page.evaluate(() => { document.getElementById('quest')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return document.getElementById('story-text')?.textContent || ''; });
  // reload: the name stays
  await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('reload: Gumball stays named, all found', s.baby === 'Gumball' && s.found === 8 && !s.babyDue);
  L.summary(h);
};
