// verify2: the snail quest end to end on the snorkel, desktop: the hold-still pickup (timing, curl, cancel, tip, pip),
// Old Wanderer (never carried, babies curl, LEAVE HER, the kid's line, paid once), giving to Hollis by TALK (every line
// word for word, the kids name them, +5 each once), the '?' tally, the tank from the water, a reload, and a Replay
// through the journal's own button: snails back, tank empty, ch3paid kept, nothing paid twice (s2 again 0, s3 new 5,
// Old Wanderer again 0).
const L = require('./v2lib.js');
const SH = __dirname + '/shots/';
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 960, height: 540 });
  await L.gotoWV(page, h, L.seedV('mend'));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const sp = async (id) => page.evaluate((id) => window.__b.spotFor(id), id);
  // teleport beside it and hold still, in one go (no frames between)
  const tpHold = (id, t = 4) => page.evaluate(([id, t]) => { const B = window.__b, P = window.__dive.P, sn = window.__ch3.parts.snails, a = B.spotFor(id), c = sn.centre(id); P.pos.set(a.x, a.y, a.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - a.x, c.z - a.z); P.pitch = 0; return B.hold(id, t); }, [id, t]);
  const hold = (id, t = 4) => page.evaluate(([id, t]) => window.__b.hold(id, t), [id, t]);
  let s = await L.S(page);
  const sh0 = s.shells;
  check('fresh: nothing carried, given or found; all 8 drawn in the wild', !s.carried.length && !s.given.length && !s.wanderer && s.shown.every(Boolean), JSON.stringify(s.shown));

  // ---- A: s2, hold still: 1.5 s, it curls, the tip, the pip
  let a = await sp('s2');
  const tipBefore = await page.evaluate(() => window.__ch3.ch3.s.talked.includes('tip-snail'));
  let r = await tpHold('s2');
  const toasts = await page.evaluate(() => document.getElementById('toasts').textContent);
  s = await L.S(page);
  console.log('A', JSON.stringify(r), 'toasts:', toasts);
  check('s2: taken after holding still 1.5 s (1.45..1.6)', r.held !== null && r.held >= 1.45 && r.held <= 1.6, String(r.held));
  check('s2: curling part-way through (0.3..0.95 at 0.7 s)', r.curlMid && r.curlMid.you > 0.3 && r.curlMid.you < 0.95, JSON.stringify(r.curlMid));
  check('the snail pip by the air bar while carrying', s.pip && s.carried.includes('s2'));
  check('the "Gentle hands" tip the first time (saved as tip-snail)', !tipBefore && s.talked.includes('tip-snail'));
  check('s2 no longer drawn on its rock', s.shown[1] === false);
  check('no air trouble on the snorkel at 0.8 m (air > 6)', s.air > 6, String(s.air));

  // ---- B: s1, swim off part-way: nothing taken, it uncurls; come back, it comes
  a = await sp('s1');
  const c1 = await page.evaluate(() => window.__ch3.parts.snails.centre('s1'));
  await L.tp(page, a.x, a.y, a.z, c1.x, c1.z);
  await page.evaluate(() => window.__b.wait(1.0, 0));
  const mid = await L.S(page);
  await page.evaluate(([x, z]) => window.__b.swim({ x, y: -0.4, z }, 1, 0.3, 1.0), [a.x + (a.x - c1.x) * 6, a.z + (a.z - c1.z) * 6]);
  const off = await L.S(page);
  await page.evaluate(() => window.__b.wait(1.5, 0));
  const later = await L.S(page);
  console.log('B', mid.dwell, mid.curls[0], '| off', off.dwell, off.curls[0], off.target, '| later', later.curls[0], later.carried);
  check('s1: a second in, curling, not yet taken', mid.curls[0] > 0.45 && !mid.carried.includes('s1'), JSON.stringify({ c: mid.curls[0], d: mid.dwell }));
  check('s1: swimming off cancels: not taken, the hold reset', !off.carried.includes('s1') && off.dwell === 0, JSON.stringify({ d: off.dwell, t: off.target }));
  check('s1: it uncurls, nothing hurt (curl back to 0, still on its rock)', later.curls[0] === 0 && later.shown[0] && !later.carried.includes('s1'), String(later.curls[0]));
  r = await tpHold('s1');
  check('s1: back beside it and still: it comes', r.tGot !== null && r.held >= 1.45 && r.held <= 1.6, JSON.stringify(r));
  s = await L.S(page);
  check('pip shows the count 2', await page.evaluate(() => document.querySelector('#ch3-snail-pips b').textContent === '2' && !document.querySelector('#ch3-snail-pips b').classList.contains('hidden')));

  // ---- C: Old Wanderer
  check('take() refuses her', (await page.evaluate(() => window.__ch3.parts.snails.pickNow('s8'))) === false);
  a = await sp('s8');
  const c8 = await page.evaluate(() => window.__ch3.parts.snails.centre('s8'));
  const shC = (await L.S(page)).shells;
  r = await tpHold('s8');
  s = await L.S(page);
  console.log('C', JSON.stringify(r), s.word, s.btn, s.babies);
  check('Old Wanderer: holding still 1.5 s, she counts as found', s.wanderer && r.held >= 1.45 && r.held <= 1.6, JSON.stringify(r));
  check('she is not carried and stays drawn where she lives', !s.carried.includes('s8') && s.shown[7] === true);
  check('she stays as she is (no curl) while her babies curl round her', r.curlMid && r.curlMid.you === 0 && r.curlMid.babies.every((k) => k > 0.3) && s.curls[7] === 0, JSON.stringify(r.curlMid));
  check('finding her pays 5 pearl shells', s.shells === shC + 5 && s.paid.wanderer, `${shC} -> ${s.shells}`);
  check('BUBBLE reads LEAVE HER', s.word === 'LEAVE HER' && /LEAVE HER/.test(s.btn), `${s.word} / ${s.btn}`);
  await page.screenshot({ path: SH + 'q-wanderer-leave.png' });
  await page.evaluate(() => window.__b.press('b'));
  await page.evaluate(() => window.__b.wait(2.0, 0));
  const mama = await L.card(page);
  console.log('mama card', JSON.stringify(mama));
  check('LEAVE HER: Pip or Tumble pipes up, word for word, and the card stays up to be read', mama && /^(Pip|Tumble)$/.test(mama.title) && mama.text.trim() === '"That one\'s a mama, she lives here!"', JSON.stringify(mama));
  await page.screenshot({ path: SH + 'q-wanderer-card.png' });
  await page.evaluate(() => { window.__b.press('b'); window.__b.wait(0.5, 0); });
  s = await L.S(page);
  check('the line is remembered (talked: mama), the card shut', s.talked.includes('mama') && !s.open);
  // stay by her: nothing more; leave and come back: found again, pays nothing
  await page.evaluate(() => window.__b.wait(3, 0));
  const s2b = await L.S(page);
  check('staying by her after: no second find, no pay', s2b.shells === s.shells);
  await page.evaluate(([x, z]) => window.__b.swim({ x, y: -0.5, z }, 1, 0.5, 8), [c8.x + 9, c8.z]);
  const nW = (await L.S(page)).log.filter((e) => e.what === 'wanderer').length;
  await L.tp(page, a.x, a.y, a.z, c8.x, c8.z);
  await page.evaluate(() => window.__b.wait(2.0, 0));
  s = await L.S(page);
  const ev = s.log.filter((e) => e.what === 'wanderer');
  check('back by her later: found again (not first), pays 0; LEAVE HER again', ev.length === nW + 1 && ev[ev.length - 1].first === false && ev[ev.length - 1].paid === 0 && s.shells === s2b.shells && s.word === 'LEAVE HER', JSON.stringify({ sh: s.shells, w: s.word, ev: ev.slice(-1) }));
  await page.evaluate(([x, z]) => window.__b.swim({ x, y: -0.5, z }, 1, 0.5, 6), [c8.x + 9, c8.z]);

  // ---- D: giving: TALK to Hollis while carrying 2
  const shD = (await L.S(page)).shells;
  const tf = await L.toFolk(page, 'hollis');
  check('by Hollis at the surface, BUBBLE reads TALK', tf.word === 'TALK', JSON.stringify(tf));
  const folk = await page.evaluate(() => { const c = window.__ch3, d = window.__dive; return ['hollis', 'pip', 'tumble'].map((id) => { const f = c.parts.cowboys.folk[id]; return { id, y: +f.pos.y.toFixed(2), floor: +(-d.world.floorDepth(f.pos.x, f.pos.z)).toFixed(2), x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1) }; }); });
  await page.evaluate(() => window.__b.press('b'));
  await page.evaluate(() => { for (let i = 0; i < 45; i++) window.__b.tick(); });
  const folkTalk = await page.evaluate(() => { const c = window.__ch3, d = window.__dive; return ['hollis', 'pip', 'tumble'].map((id) => { const f = c.parts.cowboys.folk[id]; return { id, y: +f.pos.y.toFixed(2), floor: +(-d.world.floorDepth(f.pos.x, f.pos.z)).toFixed(2), h: +f.h.toFixed(2) }; }); });
  console.log('folk before', JSON.stringify(folk), 'while talking', JSON.stringify(folkTalk));
  check('Hollis, Pip and Tumble at the top of the water while you talk (|y| < 0.6), deep water under them (floor < -3)', folkTalk.every((f) => Math.abs(f.y) < 0.6 && f.floor < -3), JSON.stringify(folkTalk));
  await page.screenshot({ path: SH + 'q-give-first.png' });
  const pages = await L.readAll(page);
  for (const p of pages) console.log('  page', p.title, '|', p.text.slice(0, 90));
  const want = [
    ['Hollis Quill', '"Kids keep asking for a pet sea snail. Can\'t say I blame \'em, they\'re good company and they never talk back."'],
    ['Hollis Quill', '"But a pet ain\'t a toy. Bring one by, and we\'ll learn \'em how to keep it right."'],
    ['Gumdrop', null], ['Pip', '"Is it a boy snail or a girl snail?"'], ['Tumble', '"It\'s a SNAIL snail."'],
    ['Captain', null], ['Tumble', '"No sea grapes, those are for the stallions!"'],
  ];
  check('the card: Hollis\'s two lines, Gumdrop, Pip and Tumble, Captain, Tumble: in order, word for word', pages.length === want.length && want.every(([t, x], i) => pages[i] && pages[i].title === t && (x === null || pages[i].text === x)), JSON.stringify(pages.map((p) => [p.title, p.text.slice(0, 40)])));
  check('each naming page: a picture, the kids naming it, the name tag, +5 pearl shells', [2, 5].every((i) => pages[i] && /<svg[^>]*role="img"/.test(pages[i].html) && /Pip and Tumble/.test(pages[i].text) && /\+5 pearl shells/.test(pages[i].text)), pages[2] && pages[2].text);
  check('the pictures differ: the right home, then the right food', pages[2] && pages[5] && /right home/.test(pages[2].html) && /grazing the green/.test(pages[5].html));
  s = await L.S(page);
  check('+10 pearl shells for two, both given, none carried, pip hidden', s.shells === shD + 10 && s.given.join() === 's2,s1' && !s.carried.length && !s.pip, `${shD} -> ${s.shells}`);
  let sv = await L.read(page);
  check('saved: ch3paid {s2, s1, wanderer}, ranch.snailsGiven, shells', JSON.stringify(sv.ch3paid) === '{"snails":["s2","s1"],"wanderer":true}' && JSON.stringify(sv.ranch.snailsGiven) === '["s2","s1"]' && sv.ranch.wandererFound === true && sv.shells === s.shells && sv.ch3.snailsCarried.length === 0, JSON.stringify({ p: sv.ch3paid, g: sv.ranch.snailsGiven, sh: sv.shells }));
  // ---- E: talk again: nothing paid; his line and the tank
  await L.toFolk(page, 'hollis');
  await page.evaluate(() => window.__b.press('b'));
  const again = await L.readAll(page);
  s = await L.S(page);
  console.log('again', JSON.stringify(again.map((p) => [p.title, p.text.slice(0, 60)])));
  check('talking to Hollis again pays nothing (on mending day he has his own words)', s.shells === shD + 10 && again.length >= 1 && !again.some((p) => /Gumdrop|Captain/.test(p.title)), JSON.stringify(again.map((p) => p.title)));
  // ---- F: the '?'
  await page.evaluate(() => document.getElementById('quest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await page.waitForTimeout(200);
  const goal = await L.card(page);
  check("'?' shows the tally: 3 of 8", goal && /Sea snails for the ranch kids: 3 of 8\./.test(goal.text), goal && goal.text);
  await page.screenshot({ path: SH + 'q-goal.png' });
  await page.evaluate(() => window.__ch3.parts.story.hide && window.__ch3.parts.story.hide());
  // ---- G: the tank from the water: at the top, 4.5 m south of it, looking at it
  const T = await page.evaluate(() => window.__ch3.parts.snails.TANK);
  await page.evaluate(([x, z]) => { const P = window.__dive.P, B = window.__b, d = window.__dive; for (let i = 0; i < 10; i++) { P.pos.set(x + 1, -2.0, z - 7); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; d.step(1 / 30); } B.swim({ x: x + 0.6, y: -0.25, z: z - 5 }, 0.8, 0.3, 6); B.wait(2.5, 0); P.yaw = Math.atan2(x - P.pos.x, z - P.pos.z); B.wait(0.5, 0); }, [T.x, T.z]);
  await page.waitForTimeout(400);
  s = await L.S(page);
  const abv = await page.evaluate(() => [window.__dive.topside.above, +window.__dive.camera.position.y.toFixed(2), +window.__dive.P.pos.z.toFixed(1)]);
  check('from the top of the water: the tank shows, the 2 kept snails in it', s.tank && s.inTank.filter(Boolean).length === 2, JSON.stringify(abv) + JSON.stringify(s.inTank));
  await page.screenshot({ path: SH + 'q-tank-water.png' });
  // ---- H: reload keeps it
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel'); await L.v2(page);
  s = await L.S(page);
  check('reload: 2 given, Old Wanderer found, paid kept, s1/s2 not back on their rocks', s.given.join() === 's2,s1' && s.wanderer && s.paid.wanderer && !s.shown[0] && !s.shown[1] && s.shown[7], JSON.stringify(s.shown));
  const shR = s.shells;
  // ---- I: Replay chapter three, from the journal (two taps), Skip the opening
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  await page.evaluate(() => document.getElementById('jreplay').click()); await page.waitForTimeout(600);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => document.getElementById('jreplay').click())]);
  await L.ready(page); await page.waitForTimeout(400);
  sv = await L.read(page);
  check('Replay: ch3 and ranch gone, ch3paid and shells kept', !('ch3' in sv) && !('ranch' in sv) && JSON.stringify(sv.ch3paid) === '{"snails":["s2","s1"],"wanderer":true}' && sv.shells === shR, JSON.stringify({ k: Object.keys(sv), p: sv.ch3paid, sh: sv.shells }));
  await page.click('#start');
  await L.waitStills(page);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.__dive.stills().playing, null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => { window.__dive.setOutfit('snorkel'); window.__dive.input.state.enabled = true; });
  await L.v2(page);
  s = await L.S(page);
  console.log('after replay', JSON.stringify({ step: s.step, given: s.given, w: s.wanderer, paid: s.paid, shown: s.shown, inTank: s.inTank, sh: s.shells }));
  check('after Replay: every snail back on its rock, the tank empty, none carried, Old Wanderer not found', s.shown.every(Boolean) && s.inTank.every((x) => !x) && !s.given.length && !s.carried.length && !s.wanderer);
  // s2 again (paid before), s3 new, Old Wanderer again
  for (const id of ['s2', 's3']) {
    a = await sp(id); const cc = await page.evaluate((id) => window.__ch3.parts.snails.centre(id), id);
    await L.tp(page, a.x, a.y, a.z, cc.x, cc.z); r = await hold(id);
    check(`after Replay: ${id} picked up by holding still`, r.tGot !== null, JSON.stringify(r));
    await page.evaluate(() => window.__b.wait(0.3, 0));
  }
  const shW = (await L.S(page)).shells;
  a = await sp('s8'); await L.tp(page, a.x, a.y, a.z, c8.x, c8.z); r = await hold('s8');
  s = await L.S(page);
  check('after Replay: Old Wanderer found again, pays 0', s.wanderer && s.shells === shW, `${shW} -> ${s.shells}`);
  await page.evaluate(([x, z]) => window.__b.swim({ x, y: -0.5, z }, 1, 0.5, 6), [c8.x + 9, c8.z]);
  // to Hollis (the story is back at 'arrive': can you still give?)
  const tf2 = await L.toFolk(page, 'hollis');
  console.log('after replay, by Hollis', JSON.stringify(tf2), (await L.S(page)).step);
  const shG = (await L.S(page)).shells;
  if (tf2.word === 'TALK') {
    await page.evaluate(() => window.__b.press('b'));
    const pg = await L.readAll(page);
    console.log('replay give', JSON.stringify(pg.map((p) => [p.title, p.text.slice(0, 70)])));
    s = await L.S(page);
    const gum = pg.find((p) => p.title === 'Gumdrop'), cap = pg.find((p) => p.title === 'Captain');
    check('after Replay: s2 (paid before) gives +0, s3 (new) +5; Gumdrop page shows no pay, Captain +5', s.shells === shG + 5 && gum && !/pearl shells/.test(gum.text) && cap && /\+5 pearl shells/.test(cap.text), `${shG} -> ${s.shells}`);
    sv = await L.read(page);
    check('after Replay: ch3paid {s2, s1, s3, wanderer}', JSON.stringify(sv.ch3paid) === '{"snails":["s2","s1","s3"],"wanderer":true}', JSON.stringify(sv.ch3paid));
  } else check('after Replay: Hollis can be talked to (to give the snails)', false, JSON.stringify(tf2));
  L.summary(h);
};
