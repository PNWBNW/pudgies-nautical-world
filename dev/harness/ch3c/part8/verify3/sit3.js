// Exit criterion: a player who sits still finishes last. Started for real (BUBBLE on TALK at Ma Hattie: a tap on the
// BUBBLE button on --mobile, E on a desktop), then no input at all. Then: 6th, Ma Hattie's kind card word for word from
// the doc, a short rest, back at the line beside her, the stallion fresh, nothing says fail/lost/wrong; a second TALK
// starts race two (tries 2). Also: the order strip shows you last during the race and every rider gets a cheer.
const fs = require('fs');
const V = require('./v3lib.js');
const MOB = process.argv.includes('--mobile');
const DOC = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const kindDoc = (DOC.match(/a kind card from Ma Hattie \("([^"]+)"\)/) || [])[1];
  V.check('doc: the kind line found', !!kindDoc, kindDoc);
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  const a = await V.atLine(page, 1);
  V.check('at the line: BUBBLE reads TALK by Ma Hattie', a.word === 'TALK', JSON.stringify(a));
  const btn = await page.evaluate(() => document.querySelector('#btnB span')?.textContent);
  if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
  await page.waitForTimeout(400);
  let s = await V.dst(page);
  V.check(`a real ${MOB ? 'tap on BUBBLE' : 'E key'} (button read "${btn}") starts the line-up`, ['lineup', 'count', 'race'].includes(s.state), s.state);
  // no input: the stick at rest
  const toasts = [];
  let strip = null;
  for (let T = 0; T < 420; T += 5) {
    const r = await page.evaluate(() => { const V = window.__v3; V.on = true; V.my = 0; V.mx = 0; const seen = []; for (let i = 0; i < 150; i++) { V.tick(); for (const t of document.querySelectorAll('#toasts .toast')) seen.push(t.textContent); } V.on = false; const D = window.__ch3.parts.derby; return { st: D.stateName, done: D.me.done, seen: [...new Set(seen)], strip: [...document.querySelectorAll('#ch3-strip i')].map((e) => e.title), lap: document.getElementById('ch3-lap')?.textContent, open: window.__ch3.parts.story.open }; });
    for (const t of r.seen) if (!toasts.includes(t)) toasts.push(t);
    if (r.st === 'race' && r.strip.length) strip = r;
    if (r.done) break;
  }
  s = await V.dst(page);
  console.log('end', JSON.stringify({ state: s.state, place: s.place, time: s.time, riders: s.riders.map((r) => r.id + ':' + r.place) }));
  console.log('strip in race', JSON.stringify(strip && { strip: strip.strip, lap: strip.lap }));
  V.check('the order strip put you last while you sat', strip && strip.strip[strip.strip.length - 1] === 'You', JSON.stringify(strip?.strip));
  V.check('sat still: 6th of 6', s.place === 6 && s.done, `place ${s.place}`);
  V.check('every rider was cheered home', s.riders.every((r) => r.place >= 1 && r.place <= 5), JSON.stringify(toasts));
  const cheers = toasts.filter((t) => /A cheer for/.test(t));
  console.log('toasts', JSON.stringify(toasts));
  V.check('five cheer toasts for the riders', ['Jinx', 'Sunny', 'Barnaby', 'Rosa', 'Abe'].every((n) => cheers.some((c) => c.includes(n))), JSON.stringify(cheers));
  const c1 = await V.card(page);
  V.check('Ma Hattie\'s kind card, word for word', c1 && c1.text.includes(kindDoc) && /Hattie/.test(c1.title), JSON.stringify(c1));
  await page.screenshot({ path: __dirname + `/shots/sit-kind${MOB ? '-m' : ''}.png` });
  const pages = await V.readCards(page, 40, true);
  console.log('pages', JSON.stringify(pages));
  const all = pages.map((p) => p.title + ' ' + p.text).join(' ') + ' ' + toasts.join(' ');
  V.check('nothing says fail, lost, wrong or loser', !/\b(fail|failed|lost|lose|loser|wrong|bad luck)\b/i.test(all.replace(kindDoc, '')), all);
  V.check('a short rest card', pages.some((p) => /rest/i.test(p.title)), JSON.stringify(pages.map((p) => p.title)));
  s = await V.dst(page);
  const at = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, ls = D.lineSpot; return { d: +Math.hypot(R.h.pos.x - ls.x, R.h.pos.z - ls.z).toFixed(1), word: c.C.act.word, riding: R.riding }; });
  V.check('back at the line beside Ma Hattie, fresh, TALK showing', s.state === 'line' && s.energy === 1 && at.d < 8 && at.word === 'TALK', JSON.stringify({ state: s.state, energy: s.energy, ...at }));
  await page.screenshot({ path: __dirname + `/shots/sit-backatline${MOB ? '-m' : ''}.png` });
  if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const V = window.__v3; V.on = true; V.my = 0; V.mx = 0; for (let i = 0; i < 150; i++) V.tick(); V.on = false; });
  s = await V.dst(page);
  V.check('TALK again: race two lines up and goes (tries 2)', ['lineup', 'count', 'race'].includes(s.state) && s.tries === 2, JSON.stringify({ st: s.state, tries: s.tries }));
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  V.check('nothing of a lost race saved as won', saved.ch3.derbyWon === false && !saved.relics.ribbon && saved.ch3.step === 'derby', JSON.stringify({ ch3: saved.ch3.derbyWon, ribbon: saved.relics.ribbon, step: saved.ch3.step, best: saved.ranch?.best }));
  V.check('sitting still records no best time', !saved.ranch?.best?.coral, JSON.stringify(saved.ranch?.best));
  V.summary(h);
};
