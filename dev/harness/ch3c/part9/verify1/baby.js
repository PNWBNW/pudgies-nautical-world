// MY baby / charm / wave / slugs test. 6 given + Old Wanderer found (paid), carrying s7. Talk to Hollis: Marigold (+5),
// then the baby's pages: the name page holds (E pressed 3 times stays), 44 px buttons, a real tap/click picks Gumball,
// then the tag, the charm, Tumble's and Hollis's last lines verbatim. The tank: 7 kept + the baby + its tag; the wave as
// you swim past; the charm by your saddle when you ride. Reload keeps it. Stills of the cards and the tank.
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('done', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'mama', 'saddled'], snailsCarried: ['s7'], done: true }, { snailsGiven: ['s4', 's2', 's1', 's3', 's5', 's6'], wandererFound: true }, { snails: ['s1', 's2', 's3', 's4', 's5', 's6'], wanderer: true }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  let s = await L.sst(page); const sh0 = s.shells;
  check('seeded: 6 in the tank, s7 carried, not all found yet', s.given.length === 6 && s.carried.join() === 's7' && s.found === 7 && !s.babyDue);
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  await page.evaluate((H) => { const B = window.__b; B.swim({ x: H.x, y: -0.3, z: H.z - 2.2 }, 1, 1.0, 60); B.wait(0.6, 0); }, H);
  const tapAt = async (sel) => { const r = await page.evaluate((sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, sel); if (MOB) await page.touchscreen.tap(r[0], r[1]); else await page.mouse.click(r[0], r[1]); await page.waitForTimeout(250); };
  // TALK with the real BUBBLE button (tap/click), then the card's own Next button
  await tapAt('#btnB');
  const seen = [];
  for (let k = 0; k < 20; k++) {
    const c = await L.cardNow(page); if (!c) break; seen.push(c);
    if (c.title === 'Marigold') await page.screenshot({ path: __dirname + '/shots/give-marigold' + (MOB ? '-m' : '') + '.png' });
    if (c.pick) break;
    await tapAt('#ch3-nav button[data-go="1"]');
  }
  for (const p of seen) console.log('  [' + p.title + '] ' + p.text);
  s = await L.sst(page);
  check('Marigold given, +5; all 8 found; baby due', seen.some((p) => p.title === 'Marigold' && p.text.includes('+5')) && s.found === 8 && s.babyDue && s.shells === sh0 + 5, `${sh0}->${s.shells}`);
  const last = seen[seen.length - 1];
  check('the name page asks (3 buttons)', last && last.pick, JSON.stringify(last));
  await page.screenshot({ path: __dirname + '/shots/baby-pick' + (MOB ? '-m' : '') + '.png' });
  const btns = await page.evaluate(() => [...document.querySelectorAll('#ch3-baby-pick button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent, w: r.width, h: r.height, inView: r.bottom <= innerHeight && r.top >= 0 }; }));
  check('3 name buttons, 44 px+, on screen', btns.length === 3 && btns.every((b) => b.w >= 44 && b.h >= 44 && b.inView), JSON.stringify(btns));
  // the page holds: Next (E / the button) does nothing until a name is picked
  await page.keyboard.press('KeyE'); await page.waitForTimeout(150); await tapAt('#ch3-nav button[data-go="1"]');
  const still = await L.cardNow(page);
  check('the name page holds until a name is picked', still && still.pick, JSON.stringify(still));
  await tapAt('#ch3-baby-pick button[data-i="1"]');
  s = await L.sst(page);
  check('picked Gumball by a ' + (MOB ? 'tap' : 'click'), s.baby === 'Gumball' && s.talked.includes('baby-1'), s.baby);
  const rest = [];
  for (let k = 0; k < 10; k++) { const c = await L.cardNow(page); if (!c) break; rest.push(c); if (c.title === 'Pip') await page.screenshot({ path: __dirname + '/shots/charm-card' + (MOB ? '-m' : '') + '.png' }); await tapAt('#ch3-nav button[data-go="1"]'); }
  for (const p of rest) console.log('  [' + p.title + '] ' + p.text);
  check('last words verbatim: Tumble "Is the mama lonely out there?" then Hollis "Nope. She\'s home."', rest.length >= 2 && rest[rest.length - 2].title === 'Tumble' && rest[rest.length - 2].text === '"Is the mama lonely out there?"' && rest[rest.length - 1].title === 'Hollis Quill' && rest[rest.length - 1].text === '"Nope. She\'s home."', JSON.stringify(rest.slice(-2)));
  check('a charm page (Pip)', rest.some((p) => p.title === 'Pip'));
  // tank: 7 + baby + tag, from the water near the porch; the wave
  const T = await page.evaluate(() => window.__ch3.parts.snails.TANK);
  await page.evaluate((T) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 8; i++) { P.pos.set(T.x + 3, -2.4, T.z - 6); P.vel.set(0, 0, 0); B.tick(); } B.swim({ x: T.x + 1, y: -0.2, z: T.z - 5 }, 1, 0.4, 10); P.yaw = Math.atan2(T.x - P.pos.x, T.z - P.pos.z); }, T);
  let waved = false;
  for (let k = 0; k < 12 && !waved; k++) { await page.evaluate(() => window.__b.wait(0.5, 0)); s = await L.sst(page); waved = s.wave >= 0 || s.log.some((e) => e.what === 'wave'); }
  check('tank: 7 kept + the baby, its tag shown, seen from the water', s.tank && s.inTank.filter(Boolean).length === 8 && await page.evaluate(() => window.__ch3.parts.snails.meshes.tag.visible), JSON.stringify(s.inTank));
  check('the baby waves an eyestalk as you swim past', waved);
  // a close still of the tank (camera placed by the glass, game paused)
  await page.evaluate((T) => { const d = window.__dive; d.G.paused = true; d.camera.position.set(T.x + 0.2, T.y + 0.7, T.z - 1.6); d.camera.lookAt(T.x, T.y + 0.3, T.z); d.camera.updateMatrixWorld(); d.topside?.update?.(0, d.camera, null); }, T);
  await page.waitForTimeout(300); await page.screenshot({ path: __dirname + '/shots/tank-close' + (MOB ? '-m' : '') + '.png' });
  await page.evaluate(() => { window.__dive.G.paused = false; });
  // the charm when riding (corral #1's stallion, saddled)
  const ch = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, B = window.__b; R.place?.('near'); R.mount(null, { seated: true }); for (let i = 0; i < 30; i++) B.tick(); const st = c.parts.snails.state(); return { mounted: R.mounted, charm: st.charm, charmed: st.charmed, tack: R.h && R.h.tack }; });
  console.log('charm', JSON.stringify(ch));
  check('the snail-shell charm on your saddle while riding', ch.mounted && ch.charm, JSON.stringify(ch));
  await page.screenshot({ path: __dirname + '/shots/charm-ride' + (MOB ? '-m' : '') + '.png' });
  await page.evaluate(() => { const R = window.__ch3.parts.ride; R.dismount(); for (let i = 0; i < 5; i++) window.__b.tick(); });
  // reload keeps it
  await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('reload: baby Gumball, 7 given, wanderer, no baby card again', s.baby === 'Gumball' && s.given.length === 7 && s.wanderer && !s.babyDue);
  // talk to Hollis again: no baby pages
  await page.evaluate((H) => { const B = window.__b; B.swim({ x: H.x, y: -0.3, z: H.z - 2.2 }, 1, 1.0, 60); B.wait(0.6, 0); }, H);
  await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
  const c3 = await L.cardNow(page);
  check('after: Hollis has his own words, no snail pages', c3 && c3.title !== 'Pip and Tumble' && !/Gumdrop/.test(c3.title), JSON.stringify(c3));
  L.summary(h);
};
