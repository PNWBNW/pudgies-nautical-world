// Exit criterion: a decent player wins the first derby, 10 of 10, helping Abe or riding on. verify3's own bot, a sloppy
// but decent kid: full stick, aims for about half the rings (counted: >= 15 of 30 needed for the run to count as decent),
// no kelp lanes (0 brushes), no items used, no gallop, a fresh stallion, a slow thumb (aim refreshed every 0.2 s, low
// gain, a wide personal line), rides INTO the jellyfish rather than round them, never dodges Rosa's walls. HELP: lets go
// of the stick and taps after REACT s. Each seed starts on a fresh page load of a step-'derby' save, and the race is
// started for real: BUBBLE on TALK at Ma Hattie. After the win: every card read (BUBBLE), Jinx's lines against the doc.
// env: HELP (1|0), N (10), FROM (1), REACT (2.5), RINGP (0.55)
const fs = require('fs');
const V = require('./v3lib.js');
const DOC = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
module.exports = async (page, h) => {
  const help = process.env.HELP !== '0', N = +(process.env.N || 10), FROM = +(process.env.FROM || 1);
  const react = +(process.env.REACT || 2.5), ringP = +(process.env.RINGP || 0.55);
  await page.setViewportSize({ width: 844, height: 390 });
  // the doc's words, from the doc itself
  const nine = DOC.slice(DOC.indexOf('## 9. After the race'), DOC.indexOf('## Side quest'));
  const quoted = [...nine.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  console.log('doc quotes', JSON.stringify(quoted));
  const W = { rode: 'Jinx Tanner rides over, squints at your hat, and goes quiet.' };
  V.check('doc: Jinx narration present', nine.includes(W.rode));
  const rows = [];
  for (let seed = FROM; seed < FROM + N; seed++) {
    await V.L.gotoWV(page, h, V.L.seed8());
    await V.L.dive(page, 'snorkel');
    await V.setup(page);
    const a = await V.atLine(page, 1);
    if (a.word !== 'TALK') console.log('at line: word', JSON.stringify(a));
    await V.tapB(page);   // TALK: Ma Hattie checks and lines us up
    const s0 = await V.dst(page);
    if (s0.state !== 'lineup' && s0.state !== 'count') { V.check(`seed ${seed}: TALK at the line starts the line-up`, false, JSON.stringify({ a, st: s0.state })); continue; }
    const extra = {}; for (const k of ['wide', 'lag', 'gain', 'look', 'bias', 'sway']) if (process.env[k.toUpperCase()]) extra[k] = +process.env[k.toUpperCase()];
    const r = await V.ride(page, { seed, help, react, ringP, ...extra });
    const row = { seed, place: r.place, time: r.time, rings: r.rings, brushes: r.brushes, bumps: r.bumps, items: r.items, tangle: r.tangle.by, helped: r.helped, margin: r.second === null ? 'all home' : +(1200 - r.second).toFixed(0) };
    const evs = await page.evaluate(() => { const D = window.__ch3.parts.derby, c = {}; for (const e of D.log) c[e.ev] = (c[e.ev] || 0) + 1; const stalls = D.log.filter((e) => e.ev === 'stall' || e.ev === 'wobble').map((e) => e.ev[0] + (e.why || '') + '@' + e.t); return { c, stalls: stalls.join(' ') }; });
    console.log('  events', JSON.stringify(evs));
    if (r.slow.length) console.log('  slow samples [raceT, prog, speed, d, wrongT, offT]', JSON.stringify(r.slow));
    const decent = r.rings >= 15 && r.brushes <= 3 && r.items === 0;
    console.log(JSON.stringify(row), decent ? 'decent' : 'NOT DECENT (rings/brushes/items)');
    V.check(`seed ${seed} ${help ? 'help' : 'ride on'}: 1st`, r.place === 1, JSON.stringify(row));
    if (!decent) console.log('  (note: run below the decent bar)');
    V.check(`seed ${seed}: the branch as played (${help ? 'by you' : 'not you'})`, help ? r.tangle.by === 'you' && r.helped : r.tangle.by !== 'you' && !r.helped, JSON.stringify(r.tangle));
    // the cards: the ribbon, then Jinx
    const pages = await V.readCards(page, 160);
    const text = pages.map((p) => p.title + ' | ' + p.text);
    const jinx = pages.filter((p) => /Jinx/.test(p.title)).map((p) => p.text).join(' ');
    const want = help
      ? [W.rode, '"You stopped. Middle of the derby, you stopped for Abe."', 'A long pause.', '"Huh. Good ride, partner."', 'Jinx tips back that black hat.', '"Say... where\'d you get that hat?"']
      : [W.rode, '"Sunny went back for Abe. Cost her second place. Didn\'t even blink."', 'Jinx tips back that black hat.', '"Say... where\'d you get that hat?"'];
    let at = -1, inOrder = true; for (const w of want) { const i = jinx.indexOf(w, at + 1); if (i < 0 || i < at) inOrder = false; at = Math.max(at, i); }
    const wrong = help ? /Sunny went back/.test(jinx) : /You stopped|Good ride/.test(jinx);
    V.check(`seed ${seed}: Jinx's lines, word for word and in order, for this branch only`, inOrder && !wrong, JSON.stringify(text));
    const fin = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, raw = JSON.parse(localStorage.getItem('deep-breath-v1')); return { step: c.ch3.s.step, won: c.ch3.s.derbyWon, helpedAbe: c.ch3.s.helpedAbe, ribbon: raw?.relics?.ribbon, savedStep: raw?.ch3?.step, savedWon: raw?.ch3?.derbyWon, best: raw?.ranch?.best?.coral, sunny: D.riders.find((x) => x.id === 'sunny').place, places: D.riders.map((x) => x.id + ':' + x.place).join(' ') }; });
    console.log('  after', JSON.stringify(fin));
    V.check(`seed ${seed}: saved (step done, derbyWon, relics.ribbon, helpedAbe ${help})`, fin.savedStep === 'done' && fin.savedWon === true && fin.ribbon === true && fin.helpedAbe === help, JSON.stringify(fin));
    const folk = await page.evaluate(() => Object.fromEntries(Object.entries(window.__v3.folkY).map(([k, o]) => [k, { min: +o.min.toFixed(2), max: +o.max.toFixed(2), poses: [...o.poses] }])));
    console.log('  folk y', JSON.stringify(folk));
    rows.push({ ...row, folk, air: await page.evaluate(() => ({ min: +window.__v3.minAir.toFixed(1), warn: window.__v3.airWarn })) });
  }
  const air = rows.map((r) => r.air);
  V.check('on the snorkel: never an air warning', air.every((a) => !a.warn), JSON.stringify(air));
  console.log('margins (m):', rows.map((r) => r.margin).join(' '), ' rings:', rows.map((r) => r.rings).join(' '), ' bumps:', rows.map((r) => r.bumps).join(' '), ' times:', rows.map((r) => r.time).join(' '));
  V.summary(h);
};
