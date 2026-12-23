// (a mended copy: suite/README.md says why)  ch3 part 10: a copy of part 8's full.js that closes the chapter's new ending card (it pauses play) after reading on
// The whole derby with the decent bot, then after the race (env HELP=1|0, SEED): first place, the cheer for every rider,
// the ribbon card, Jinx's lines (the branch's, word for word), the step 'done', the ribbon saved (relics.ribbon,
// derbyWon), on the bridle and in the satchel; helpedAbe saved as played; no air warning on the snorkel.
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part8/lib.js');
const MOB = process.argv.includes('--mobile');
const { check } = L;
const LINES = {
  rode: 'Jinx Tanner rides over, squints at your hat, and goes quiet.',
  stopped: 'You stopped. Middle of the derby, you stopped for Abe.', pause: 'A long pause.', good: 'Huh. Good ride, partner.',
  tips: 'Jinx tips back that black hat.', hat: 'Say... where\'d you get that hat?', sunny: 'Sunny went back for Abe. Cost her second place. Didn\'t even blink.',
};
module.exports = async (page, h) => {
  const help = process.env.HELP !== '0', mob = !!MOB;
  await page.setViewportSize({ width: 844, height: 390 });   // (a phone held sideways, as the game is played; --mobile keeps the touch and the phone's pixel ratio)
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await L.toLine(page);
  const r = await L.race(page, { seed: +(process.env.SEED || 1), help }, 300);
  check(`${help ? 'help' : 'ride on'}: first across the arch`, r.place === 1, JSON.stringify({ place: r.place, time: r.time, rings: r.rings, brushes: r.brushes }));
  check(`${help ? 'help' : 'ride on'}: the tangle played as chosen`, help ? r.tangle.by === 'you' && r.helped : r.tangle.by !== 'you' && !r.helped, JSON.stringify(r.tangle));
  await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/shots' + `/full8-full-${help ? 'help' : 'rode'}${mob ? '-m' : ''}-home.png`, scale: 'css' });
  const won = await page.evaluate(() => { const D = window.__ch3.parts.derby, B = window.__b; let i = 0; while (!window.__ch3.parts.story.open && i++ < 300) B.tick(); const m = D.ribbonMesh; return { step: window.__ch3.ch3.s.step, title: document.getElementById('story-title').textContent, vis: m.visible, parent: m.parent && m.parent.name, stallion: window.__ch3.parts.ride.h.visible, gate: D.ribbonGate.visible }; });
  check('won: the ribbon on the bridle (on its head, shown), not yet on the gate', won.vis && won.stallion && won.parent === 'head' && !won.gate && won.step === 'derby', JSON.stringify(won));
  const pages = await L.readOn(page, 200);
  // ch3 part 10: the chapter's ending card is up now (it pauses play): Keep exploring, as a player does
  await page.evaluate(() => { const e = window.__ch3.parts.end; if (e && e.open) e.hide(); });
  console.log(JSON.stringify(await page.evaluate(() => { const D = window.__ch3.parts.derby; return { st: D.state().after, state: D.state().state, open: window.__ch3.parts.story.open, riders: D.riders.map((r) => r.id + ":" + r.done + ":" + r.mode), log: D.log.filter((e) => ['home', 'jinx-comes', 'jinx', 'done', 'result'].includes(e.ev)) }; })));
  const txt = pages.map((p) => p.title + ': ' + p.text);
  console.log(txt.join('\n'));
  const jinx = pages.filter((p) => p.title === 'Jinx Tanner').map((p) => p.text).join(' ');
  const has = (s) => jinx.includes(s);
  if (help) check('Jinx: the stopped-for-Abe lines, word for word, in order', [LINES.rode, LINES.stopped, LINES.pause, LINES.good, LINES.tips, LINES.hat].every(has) && !has(LINES.sunny) && jinx.indexOf(LINES.stopped) < jinx.indexOf(LINES.good) && jinx.indexOf(LINES.good) < jinx.indexOf(LINES.hat), jinx);
  else check('Jinx: the Sunny lines, word for word, then the hat', [LINES.rode, LINES.sunny, LINES.tips, LINES.hat].every(has) && !has(LINES.stopped) && !has(LINES.good) && jinx.indexOf(LINES.sunny) < jinx.indexOf(LINES.hat), jinx);
  const ribbonCard = pages.some((p) => p.title === 'The blue ribbon');
  check('the ribbon card', ribbonCard);
  // (fix2: Jinx no longer waits on the last riders, so the last cheers can come after his card: wait on them, up to 120 s)
  const log = await page.evaluate(() => { const D = window.__ch3.parts.derby, B = window.__b; for (let i = 0; i < 3600 && !D.riders.every((r) => r.done); i++) B.tick(); return D.log.filter((e) => e.ev === 'home').map((e) => e.who); });
  check('a cheer at the arch for every rider, last too (six home)', new Set(log).size === 6, log.join(','));
  const s = await L.read(page);
  check('saved: step done, derbyWon, relics.ribbon, helpedAbe as played', s.ch3 && s.ch3.step === 'done' && s.ch3.done === true && s.ch3.derbyWon === true && s.relics && s.relics.ribbon && s.ch3.helpedAbe === help, JSON.stringify({ ch3: s.ch3 && { step: s.ch3.step, derbyWon: s.ch3.derbyWon, helpedAbe: s.ch3.helpedAbe, tries: s.ch3.tries }, relics: s.relics, best: s.ranch && s.ranch.best }));
  const rib = await page.evaluate(() => { const D = window.__ch3.parts.derby, m = D.ribbonMesh; const g = D.ribbonGate, p = new m.position.constructor(); g.updateMatrixWorld(true); p.setFromMatrixPosition(g.matrixWorld); return { vis: m.visible, gate: g.visible && !!g.parent, at: [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)], corral: window.__ch3.C.L.corrals[0] }; });
  check('the chapter over: the ribbon on the gate of corral #1, not on the bridle too', !rib.vis && rib.gate, JSON.stringify(rib));
  const warn = await page.evaluate(() => window.__b.warn);
  check('snorkel: never an air warning', !warn);
  // a close look at the ribbon on the bridle
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, B = window.__b; for (let i = 0; i < 40; i++) B.tick(); });
  await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/shots' + `/full8-full-${help ? 'help' : 'rode'}${mob ? '-m' : ''}-after.png`, scale: 'css' });
  // the satchel
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(350);
  await page.evaluate(() => { const t = document.querySelector('#jtabs .jtab.t-satchel'); if (t) t.click(); }); await page.waitForTimeout(250);
  const sat = await page.evaluate(() => document.getElementById('jgrid').innerHTML);
  check('the ribbon in the satchel', sat.includes('data-relic="ribbon"'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/shots' + `/full8-full-${help ? 'help' : 'rode'}${mob ? '-m' : ''}-satchel.png`, scale: 'css' });
  L.summary(h);
};
