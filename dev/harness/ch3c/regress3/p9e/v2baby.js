// verify2: the last snail given, all 8 found: the baby's name page holds the card (BUBBLE and the Next arrow do nothing)
// until a name is picked by a real click (desktop), a real tap (--mobile) or a key (PICK=key: Digit3); the page after the
// pick shows the picked name (no click-through skipping a page); then the charm, Tumble's and Hollis's last lines word
// for word. The tank: 7 kept, the baby and its painted tag; the baby waves as you swim past; the charm on your saddle.
// Reload keeps it all. CALM=1: prefers-reduced-motion (the tank's snails and the slugs hold still, the wave is a raise).
const L = require('../../part9/verify2/v2lib.js');
const MOB = process.argv.includes('--mobile');
const KEYP = process.env.PICK === 'key';
const CALM = process.env.CALM === '1';
const SH = __dirname + '/shots/' + (MOB ? 'm-' : '') + (CALM ? 'calm-' : '');
module.exports = async (page, h) => {
  const { check } = L;
  if (CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  if (!MOB) await page.setViewportSize({ width: 960, height: 540 });
  const six = ['s1', 's2', 's3', 's4', 's5', 's6'];
  await L.gotoWV(page, h, L.seedV('done', { done: true, derbyWon: true, snailsCarried: ['s7'], talked: ['hollis', 'mama', 'ending', 'tip-board'] }, { snailsGiven: six, wandererFound: true }, { snails: six, wanderer: true }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  let s = await L.S(page);
  check('seeded: 6 given, Old Wanderer found, s7 carried, the pip shows', s.given.length === 6 && s.wanderer && s.carried.join() === 's7' && s.pip);
  const sh0 = s.shells;
  const tf = await L.toFolk(page, 'hollis');
  check('by Hollis (chapter done): TALK', tf.word === 'TALK', JSON.stringify(tf));
  await page.evaluate(() => window.__b.press('b'));
  const pages = await L.readAll(page);
  console.log(JSON.stringify(pages.map((p) => [p.title, p.text.slice(0, 50)])));
  check('Marigold named (+5), then the kids with one of Gumdrop\'s babies, then the name page', pages.length === 3 && pages[0].title === 'Marigold' && /\+5 pearl shells/.test(pages[0].text) && pages[1].title === 'Pip and Tumble' && pages[2].title === 'One of Gumdrop\'s babies', JSON.stringify(pages.map((p) => p.title)));
  s = await L.S(page);
  check('+5 for Marigold; all 8 found; the baby due', s.shells === sh0 + 5 && s.found === 8 && s.babyDue);
  const btns = await page.evaluate(() => [...document.querySelectorAll('#ch3-baby-pick button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, top: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b }; }));
  console.log('buttons', JSON.stringify(btns));
  check('three name suggestions, each at least 44 px tall and on top (tappable)', btns.length === 3 && btns.every((b) => b.h >= 44 && b.w >= 44 && b.top), JSON.stringify(btns));
  await page.screenshot({ path: SH + 'b-pick.png' });
  // it holds: BUBBLE x3, the Next arrow
  await page.evaluate(() => { const B = window.__b; for (let k = 0; k < 3; k++) { B.press('b'); for (let i = 0; i < 4; i++) B.tick(); } });
  await page.evaluate(() => document.querySelector('#ch3-nav [data-go="1"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  await page.waitForTimeout(150);
  let c = await L.card(page);
  check('the name page holds: BUBBLE and Next do nothing, nothing named', c && c.title === 'One of Gumdrop\'s babies' && (await page.evaluate(() => !!document.getElementById('ch3-baby-pick'))) && !(await L.S(page)).baby, JSON.stringify(c));
  // the pick, by real input
  let want;
  if (KEYP) { want = 'Sugarplum'; await page.keyboard.press('Digit3'); }
  else if (MOB) { want = 'Gumball'; await page.touchscreen.tap(btns[1].x, btns[1].y); }
  else { want = 'Gumball'; await page.mouse.click(btns[1].x, btns[1].y); }
  await page.waitForTimeout(400);
  c = await L.card(page);
  s = await L.S(page);
  const html = await page.evaluate(() => document.getElementById('story-text').innerHTML);
  console.log('after the pick', JSON.stringify(c), s.baby);
  check(`picked by ${KEYP ? 'the 3 key' : MOB ? 'a tap' : 'a click'}: named ${want}, saved as a talked id`, s.baby === want && s.talked.includes('baby-' + ['Jellybean', 'Gumball', 'Sugarplum'].indexOf(want)), s.baby);
  check('the very next page shows the baby with its name tag (no page skipped by the click)', c && c.title === 'One of Gumdrop\'s babies' && html.includes('>' + want + '<'), JSON.stringify(c));
  await page.screenshot({ path: SH + 'b-named.png' });
  const rest = await L.readAll(page);
  console.log(JSON.stringify(rest.map((p) => [p.title, p.text])));
  const tail = rest.slice(-3);
  check('then the charm (Pip), Tumble "Is the mama lonely out there?", Hollis "Nope. She\'s home." word for word, then shut', tail.length === 3 && tail[0].title === 'Pip' && /charm/.test(tail[0].html) && tail[1].title === 'Tumble' && tail[1].text === '"Is the mama lonely out there?"' && tail[2].title === 'Hollis Quill' && tail[2].text === '"Nope. She\'s home."' && !(await L.S(page)).open, JSON.stringify(rest.map((p) => p.title)));
  // the tank, from the top of the water, close
  const T = await page.evaluate(() => window.__ch3.parts.snails.TANK);
  await page.evaluate(([x, z]) => { const P = window.__dive.P, B = window.__b, d = window.__dive; for (let i = 0; i < 10; i++) { P.pos.set(x + 0.4, -2.0, z - 6.5); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; d.step(1 / 30); } B.swim({ x: x + 0.4, y: -0.25, z: z - 4.2 }, 0.8, 0.3, 6); B.wait(1.0, 0); }, [T.x, T.z]);
  let waved = null;
  for (let k = 0; k < 12 && !waved; k++) { await page.evaluate(() => window.__b.wait(0.5, 0)); s = await L.S(page); if (s.wave >= 0.6 && s.wave < 1.6) waved = s.wave; }
  s = await L.S(page);
  await page.screenshot({ path: SH + 'b-tank-water.png' });
  const tankInfo = await page.evaluate(() => { const m = window.__ch3.parts.snails.meshes; return { tag: m.tag.visible, tank: m.tankGroup.visible }; });
  check('the tank from the water: 7 kept, the baby and its tag shown', s.tank && s.inTank.filter(Boolean).length === 8 && tankInfo.tag, JSON.stringify({ inTank: s.inTank, tankInfo }));
  check('the baby waves an eyestalk as you swim past (within 9 m)', s.log.some((e) => e.what === 'wave'), JSON.stringify(s.log.slice(-4)));
  // stalk motion: two frames apart in a wave
  // the charm on your saddle
  const ch = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, B = window.__b; if (R.mounted) R.dismount(); R.place('near'); R.mount(null, { seated: true }); for (let i = 0; i < 20; i++) B.tick(); const sn = c.parts.snails.state(); return { charm: sn.charm, charmed: sn.charmed, mounted: !!R.mounted }; });
  check('mounted: the snail-shell charm hangs on your saddle', ch.charm && ch.charmed && ch.mounted, JSON.stringify(ch));
  await page.waitForTimeout(300);
  await page.screenshot({ path: SH + 'b-charm.png' });
  await page.evaluate(() => { const R = window.__ch3.parts.ride; if (R.mounted) R.dismount(); });
  // reload keeps it
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel'); await L.v2(page);
  s = await L.S(page);
  check('reload: 7 given, the baby named, nothing carried, nothing due', s.given.length === 7 && s.baby === want && !s.carried.length && !s.babyDue && s.paid.snails.length === 7, JSON.stringify({ g: s.given, b: s.baby }));
  // the tank's snails crawl (or, calm, hold still): sample two positions 3 s apart from the instance matrices
  const crawl = await page.evaluate(([x, z]) => {
    const P = window.__dive.P, B = window.__b, d = window.__dive, m = window.__ch3.parts.snails.meshes.shellMesh, a = new Float32Array(16), b = new Float32Array(16);
    for (let i = 0; i < 10; i++) { P.pos.set(x + 0.4, -2.0, z - 6.5); P.vel.set(0, 0, 0); P.yaw = 0; d.step(1 / 30); }
    B.swim({ x: x + 0.4, y: -0.25, z: z - 4.2 }, 0.8, 0.3, 6); B.wait(0.5, 0);
    const I = 8;   // the first kept one
    a.set(m.instanceMatrix.array.subarray(I * 16, I * 16 + 16)); B.wait(3, 0); b.set(m.instanceMatrix.array.subarray(I * 16, I * 16 + 16));
    const sn = window.__ch3.parts.snails, sl = sn.meshes.slugMesh; let K = 0, kd = 1e9; sn.slugSpots.forEach((q, k) => { const dd = Math.hypot(q.x - x, q.z - z); if (dd < kd) { kd = dd; K = k; } }); const s0 = sl.instanceMatrix.array.slice(K * 16, K * 16 + 16); B.wait(1, 0); const s1 = sl.instanceMatrix.array.slice(K * 16, K * 16 + 16);
    return { tank: Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]), slug: Math.hypot(...[0, 1, 2, 4, 5, 6, 13].map((k) => s0[k] - s1[k])) };
  }, [T.x, T.z]);
  console.log('crawl', JSON.stringify(crawl));
  if (CALM) check('reduced motion: the kept snails and the slugs hold still', crawl.tank < 1e-6 && crawl.slug < 1e-6, JSON.stringify(crawl));
  else check('the kept snails crawl slowly and the slugs sway', crawl.tank > 1e-4 && crawl.slug > 1e-4, JSON.stringify(crawl));
  L.summary(h);
};
