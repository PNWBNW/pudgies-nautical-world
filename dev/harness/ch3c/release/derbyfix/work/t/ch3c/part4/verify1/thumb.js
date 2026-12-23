// One thumb can talk (real taps on the BUBBLE button / mark, real frames), talking never moves the penguin or camera,
// no air spent, no bubble ring, the step moves on. Desktop: mouse on the mark and the E key. Shots in shots/.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), tag = mobile ? 'm' : 'd';
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await V.dive(page, 'snorkel');
  // in the Wet Barn's air pocket, facing Dusty, still
  const hold = async (x, y, z, yaw, pitch = -0.2) => { await V.put(page, x, y, z, yaw, pitch, 30); };
  const d = await V.who(page, 'dusty');
  const yaw = Math.atan2(d.x - (-47), d.z - (-51.5));
  await hold(-47, -2.6, -51.5, yaw);
  await page.waitForTimeout(1500);
  let s = await V.st(page);
  V.check('near Dusty: BUBBLE reads TALK', s.btn === 'TALK' && s.word === 'TALK', JSON.stringify(s));
  V.check('a speech mark shows', s.marks.length >= 1, s.marks.join(','));
  await page.screenshot({ path: __dirname + `/shots/thumb-${tag}-mark.png` });
  // baseline drift with nothing open over 2 s
  const p0 = await V.pp(page), c0 = await V.cam(page);
  await page.waitForTimeout(2000);
  const p0b = await V.pp(page), c0b = await V.cam(page);
  console.log('idle drift (no card): pos', V.dist(p0, p0b).toFixed(3), 'cam', V.dist(c0, c0b).toFixed(3), 'q', V.qdiff(c0, c0b).toExponential(2));
  const p1 = await V.pp(page), c1 = await V.cam(page);
  const btnB = await V.center(page, '#btnB');
  if (mobile) await V.tap(page, btnB, true); else { await page.keyboard.down('KeyE'); await page.waitForTimeout(120); await page.keyboard.up('KeyE'); }
  await page.waitForTimeout(400);
  s = await V.st(page); let c = await V.card(page);
  V.check('BUBBLE/E opens Dusty\'s card', s.open && s.speaker === 'dusty' && c && /Dusty/.test(c.title), JSON.stringify(c));
  await page.screenshot({ path: __dirname + `/shots/thumb-${tag}-card.png` });
  await page.waitForTimeout(3000);
  const p2 = await V.pp(page), c2 = await V.cam(page);
  console.log('with card 3.4 s: pos', V.dist(p1, p2).toFixed(3), 'cam', V.dist(c1, c2).toFixed(3), 'q', V.qdiff(c1, c2).toExponential(2), 'air', p1.air.toFixed(2), '->', p2.air.toFixed(2), 'cd', p2.cd);
  V.check('card open: penguin did not move (<5 cm)', V.dist(p1, p2) < 0.05, V.dist(p1, p2).toFixed(3));
  V.check('card open: camera did not move', V.dist(c1, c2) < 0.05 && V.qdiff(c1, c2) < 1e-4, `${V.dist(c1, c2).toFixed(3)} ${V.qdiff(c1, c2)}`);
  V.check('card open: yaw/pitch unchanged', Math.abs(p1.yaw - p2.yaw) < 1e-3 && Math.abs(p1.pitch - p2.pitch) < 1e-3);
  V.check('no bubble ring fired (cooldown untouched)', p2.cd <= 0, String(p2.cd));
  // page through with the same thumb
  const titles = [];
  for (let i = 0; i < 6; i++) {
    c = await V.card(page); if (!c) break; titles.push(c.text.slice(0, 30));
    if (mobile) await V.tap(page, btnB, true); else { await page.keyboard.down('KeyE'); await page.waitForTimeout(100); await page.keyboard.up('KeyE'); }
    await page.waitForTimeout(350);
  }
  c = await V.card(page);
  V.check('pressing again pages through and then closes', !c && titles.length === 3, titles.join(' | '));
  const p3 = await V.pp(page), c3 = await V.cam(page);
  V.check('after the whole talk: penguin still within 10 cm', V.dist(p1, p3) < 0.1, V.dist(p1, p3).toFixed(3));
  V.check('after the whole talk: camera within 10 cm', V.dist(c1, c3) < 0.1, V.dist(c1, c3).toFixed(3));
  s = await V.st(page);
  V.check('Dusty remembered and step -> grapes', s.talked.includes('dusty') && s.step === 'grapes', JSON.stringify(s));
  const saved = await V.read(page);
  V.check('saved ch3 has the doc\'s keys only', JSON.stringify(Object.keys(saved.ch3).sort()) === JSON.stringify(['step', 'seenOpening', 'traded', 'talked', 'grapes', 'trust', 'snailsCarried', 'mended', 'helpedAbe', 'derbyWon', 'tries', 'done'].sort()), Object.keys(saved.ch3).join(','));
  V.check('saved step grapes', saved.ch3.step === 'grapes');
  // the mark: a tap opens the card and starts no stick
  await page.waitForTimeout(600);
  const mk = await V.center(page, '#ch3-marks .ch3-mark:not(.hidden)');
  V.check('mark is >= 44 px', mk && mk.w >= 44 && mk.h >= 44, JSON.stringify(mk));
  if (mk) {
    await V.tap(page, mk, mobile);
    await page.waitForTimeout(300);
    const inp = await page.evaluate(() => { const i = window.__dive.input.state; return { mx: i.moveX, my: i.moveY, lx: i.lookX, ly: i.lookY, dx: i.lookDX, dy: i.lookDY, op: getComputedStyle(document.querySelector('#stick') || document.body).opacity }; });
    c = await V.card(page);
    V.check('tapping the mark opens the card', !!c && /Dusty/.test(c.title), JSON.stringify(c));
    V.check('tapping the mark started no stick/look', inp.mx === 0 && inp.my === 0 && inp.lx === 0 && inp.ly === 0 && !inp.dx && !inp.dy, JSON.stringify(inp));
    const mk2 = await V.center(page, '#ch3-marks .ch3-mark:not(.hidden)');
    V.check('marks hide while a card is open', !mk2);
    const x = await V.center(page, '#story-x');
    V.check('close X is >= 44 px', x && x.w >= 44 && x.h >= 44, JSON.stringify(x));
    await V.tap(page, x, mobile); await page.waitForTimeout(300);
    V.check('X closes the card', !(await V.card(page)));
  }
  const p4 = await V.pp(page);
  V.check('whole scenario: penguin within 15 cm of where it was', V.dist(p1, p4) < 0.15, V.dist(p1, p4).toFixed(3));
  V.summary(h);
};
