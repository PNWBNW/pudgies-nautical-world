// part 7c copy: the folk swim now (docs/CHAPTER3.md 'Decided' 10); a swimmer (Dusty, the kids) comes up to the surface
// to talk once you are by them, so this waits for that (about a second) where the original talked at once.
// Part 4: the arrival beats. '?' keeps the goal; hello then Dusty -> step 'grapes', talked holds hello, hattie, dusty;
// a reload resumes there with no second hello; Dusty first, then the hello, gets there too; an old save loads.
// node harness.js ch3c/part4/steps.js [--mobile]
const L = require('../../../part4/lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const tap = async (sel) => { const [x, y] = await page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); await (mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)); await page.waitForTimeout(250); };
  const quest = () => page.evaluate(() => { const q = document.getElementById('quest'), r = q.getBoundingClientRect(); return { shown: getComputedStyle(q).display !== 'none', w: r.width, h: r.height, label: q.getAttribute('aria-label') }; });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')).ch3);
  const near = async (id, dz = -3) => { const f = await L.who(page, id); await L.put(page, f.ax, Math.min(-0.4, f.ay + 0.6), f.az + dz, 0); if (['dusty', 'pip', 'tumble'].includes(id)) await L.run(page, 2); };

  await L.gotoWV(page, h);
  L.check('before the dive there is no \'?\'', !(await quest()).shown);
  await L.dive(page);
  let q = await quest();
  L.check('\'?\' shows on Waterville, 44 px, labelled', q.shown && q.w >= 44 && q.h >= 44 && q.label === 'Show the goal', JSON.stringify(q));
  let s = await L.st(page);
  L.check('the dive starts with no card (the arrival is a toast)', !s.open && s.step === 'arrive', JSON.stringify(s));
  await tap('#quest');
  let c = await L.card(page);
  L.check('\'?\' at the start: Tom sent you, and the goal', c && c.title === 'Waterville' && /Tell 'em Tom sent you\./.test(c.text) && /Explore, meet the cowboys\./.test(c.text), JSON.stringify(c));
  await tap('#quest');
  L.check('\'?\' again puts it away', !(await L.st(page)).open);

  // the hello, then '?' points at Dusty
  await near('hattie', -10);
  s = await L.st(page);
  L.check('Ma Hattie\'s hello', s.kind === 'hello' && s.talked.join() === 'hello,hattie' && s.step === 'arrive', JSON.stringify(s));
  await tap('#story-x'); await tap('#quest');
  c = await L.card(page);
  L.check('\'?\' after the hello: her pointer to Dusty', c && /Dusty down at the Wet Barn can tell you what they can't resist\./.test(c.text), JSON.stringify(c));
  await tap('#quest');
  // Dusty
  await near('dusty', -2.5);
  s = await L.st(page);
  L.check('by Dusty: TALK', s.word === 'TALK' && s.marks.includes('Talk to Dusty Reed'), JSON.stringify(s));
  await tap('#btnB');
  s = await L.st(page); c = await L.card(page);
  L.check('Dusty\'s card: sea grapes', s.speaker === 'dusty' && c && c.title === 'Dusty Reed' && /^"Sea grapes\./.test(c.text), JSON.stringify(c));
  L.check('step is \'grapes\'; talked holds hello, hattie, dusty', s.step === 'grapes' && ['hello', 'hattie', 'dusty'].every((k) => s.talked.includes(k)), JSON.stringify(s));
  let sv = await saved();
  L.check('and it is saved', sv && sv.step === 'grapes' && ['hello', 'hattie', 'dusty'].every((k) => sv.talked.includes(k)) && sv.traded === true && sv.seenOpening === true, JSON.stringify(sv));
  L.check('\'?\' glows: the goal has changed', await page.evaluate(() => document.getElementById('quest').classList.contains('near')));
  await tap('#story-x'); await tap('#quest');
  c = await L.card(page);
  L.check('\'?\' now: "Find sea grapes on the flats."', c && c.text === 'Find sea grapes on the flats.', JSON.stringify(c));
  await tap('#quest');

  // a reload resumes
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page);
  s = await L.st(page);
  L.check('after a reload: still \'grapes\', nothing forgotten', s.step === 'grapes' && s.talked.length === 3 && !s.open, JSON.stringify(s));
  await near('hattie', -10); await L.run(page, 3);
  L.check('no second hello', !(await L.st(page)).open);
  await tap('#quest'); c = await L.card(page);
  L.check('\'?\' still holds the goal', c && c.text === 'Find sea grapes on the flats.', JSON.stringify(c));
  await tap('#quest');

  // Dusty first, then the hello: the same place
  await L.gotoWV(page, h); await L.dive(page);
  await near('dusty', -2.5); await page.keyboard.press('KeyE'); await page.waitForTimeout(250);
  s = await L.st(page);
  L.check('Dusty before the hello: his card, and the step waits for Ma Hattie', s.speaker === 'dusty' && s.step === 'arrive' && s.talked.join() === 'dusty', JSON.stringify(s));
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await near('hattie', -10);
  s = await L.st(page);
  L.check('then the hello: \'grapes\'', s.kind === 'hello' && s.step === 'grapes', JSON.stringify(s));

  // later in the story Dusty leads with his taming tip; at 'derby' Ma Hattie has her line; the goal follows the step
  await L.gotoWV(page, h, L.seedStep('catch', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page);
  await near('dusty', -2.5); await page.keyboard.press('KeyE'); await page.waitForTimeout(250);
  c = await L.card(page);
  L.check('at \'catch\' Dusty starts with "It ain\'t mad at you, it\'s scared of you."', c && /^"It ain't mad at you, it's scared of you\./.test(c.text), JSON.stringify(c));
  await page.evaluate(() => window.__ch3.parts.story.hide()); await tap('#quest'); c = await L.card(page);
  L.check('\'?\' at \'catch\': "Drop grapes by tall seaweed and hide."', c && c.text === 'Drop grapes by tall seaweed and hide.', JSON.stringify(c));
  const goals = await page.evaluate(() => { const c3 = window.__ch3, out = {}; for (const st of ['rideback', 'derby']) { c3.ch3.setStep(st); out[st] = c3.parts.story.goalText(); } return out; });
  L.check('the goal follows the step (rideback, derby)', goals.rideback === 'Ride your stallion back to the Wet Barn.' && goals.derby === 'The Coral Derby is coming up.', JSON.stringify(goals));

  // an old save (chapter two done, nothing of chapter three): loads, dives, arrives
  await L.goto(page, h, L.ch2Done(), 'waterville'); await L.dive(page);
  s = await L.st(page);
  L.check('a save from before chapter three dives at \'arrive\'', s.step === 'arrive' && s.talked.length === 0 && (await quest()).shown, JSON.stringify(s));
  L.summary(h);
};
