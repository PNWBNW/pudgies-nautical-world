// The whole first derby and after, one branch (HELP=1 stop for Abe | HELP=0 ride on). Real TALK and HELP presses/taps.
// Checks: 1st; the tangle as chosen (HELP shown on the BUBBLE button); a cheer toast for all six at the arch; the ribbon card;
// Jinx's lines word for word from the doc in the doc's order and only that branch's; step done; never dismounted mid-race;
// the save (derbyWon, relics.ribbon, helpedAbe, done); after a RELOAD: rosette on the bridle (head bone) and shown,
// ribbon in the satchel; no card says fail/wrong/lost; riders and Hattie at the surface; screenshots.
const V = require('./vlib.js');
const { check } = V;
const DOC = {
  open: 'Jinx Tanner rides over, squints at your hat, and goes quiet.',
  stopped: 'You stopped. Middle of the derby, you stopped for Abe.', pause: 'A long pause.', good: 'Huh. Good ride, partner.',
  tips: 'Jinx tips back that black hat.', hat: 'Say... where\'d you get that hat?',
  sunny: 'Sunny went back for Abe. Cost her second place. Didn\'t even blink.',
};
module.exports = async (page, h) => {
  const help = process.env.HELP !== '0', tag = (help ? 'help' : 'rode') + (V.MOB ? '-m' : '');
  const shot = (n) => page.screenshot({ path: __dirname + `/shots/${tag}-${n}.png`, scale: 'css' });
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  // toast + dismount spy
  await page.evaluate(() => {
    const c = window.__ch3, hud = window.__dive.hud || c.C.hud; window.__toasts = [];
    const t0 = c.C.hud.toast.bind(c.C.hud); c.C.hud.toast = (html, ...a) => { window.__toasts.push(String(html)); return t0(html, ...a); };
    window.__offs = 0; window.__sting = 0;
    const R = c.parts.ride, dm = R.dismount.bind(R); R.dismount = (...a) => { if (c.parts.derby.racing || (c.parts.derby.stateName === 'race')) window.__offs++; return dm(...a); };
    const s0 = c.C.hooks.sting; if (s0) c.C.hooks.sting = (...a) => { window.__sting++; return s0(...a); };
  });
  const tk = await V.talkHattie(page, 1);
  check('real TALK to Ma Hattie at the line starts the line-up (BUBBLE read TALK)', tk.btn === 'TALK' && tk.state === 'lineup', JSON.stringify(tk));
  await page.evaluate(() => { for (let i = 0; i < 40; i++) window.__b.tick(); });
  await shot('countdown');
  const cnt = await page.evaluate(() => ({ count: document.getElementById('ch3-count').textContent, strip: document.querySelectorAll('#ch3-strip i').length, lap: document.getElementById('ch3-lap').textContent, raceBody: document.body.classList.contains('ch3-race'), airHidden: getComputedStyle(document.querySelector('#air .bar') || document.body).display }));
  check('3-2-1 shows, strip of six faces, Lap 1/2, air bar hidden', /^[123]$/.test(cnt.count) && cnt.strip === 6 && cnt.lap === 'Lap 1/2' && cnt.raceBody && cnt.airHidden === 'none', JSON.stringify(cnt));
  const r = await V.raceIt(page, { seed: +(process.env.SEED || 3), rings: 0.5 }, help, 1.5);
  check(`${tag}: first across the arch`, r.place === 1, JSON.stringify({ place: r.place, time: r.time, rings: r.rings }));
  check(`${tag}: HELP showed on BUBBLE${help ? ' and was pressed' : ''}`, r.helpSeen && (help ? r.helpPressed === 'HELP' : true), JSON.stringify({ seen: r.helpSeen, pressed: r.helpPressed }));
  check(`${tag}: the tangle went as chosen`, help ? r.tangle.by === 'you' && r.helped : r.tangle.by === 'sunny' && !r.helped, JSON.stringify(r.tangle));
  await shot('home');
  const pages = await V.readCards(page, 200);
  console.log(pages.map((p) => p.title + ' | ' + p.text).join('\n'));
  const st = await page.evaluate(() => { const c = window.__ch3; return { step: c.ch3.s.step, toasts: window.__toasts, offs: window.__offs, sting: window.__sting, riders: c.parts.derby.riders.map((r) => [r.id, r.done, r.place]) }; });
  console.log('toasts', JSON.stringify(st.toasts));
  const cheers = ['Jinx Tanner', 'Sunny Marlow', 'Barnaby Gale', 'Rosa Driftwood', 'Little Abe Sprocket'].filter((n) => st.toasts.some((t) => t.includes('A cheer for ' + n)));
  check('a cheer at the arch for every rider (5 + you)', cheers.length === 5 && st.toasts.some((t) => t.startsWith('A cheer for you')), cheers.join(','));
  check('nothing threw you off mid-race; sting never called', st.offs === 0 && st.sting === 0, JSON.stringify({ offs: st.offs, sting: st.sting }));
  if (!help) check('ride on: the fishing-line toast did NOT show', !st.toasts.some((t) => t.includes('Fishing line')));
  else check('help: the fishing line went into the satchel (toast)', st.toasts.some((t) => t.includes('Fishing line') && t.includes('satchel')));
  check('the ribbon card', pages.some((p) => p.title === 'The blue ribbon'));
  const J = pages.filter((p) => p.title === 'Jinx Tanner').map((p) => p.text).join(' ¦ ');
  const want = help ? [DOC.open, DOC.stopped, DOC.pause, DOC.good, DOC.tips, DOC.hat] : [DOC.open, DOC.sunny, DOC.tips, DOC.hat];
  const notWant = help ? [DOC.sunny] : [DOC.stopped, DOC.good];
  let pos = -1, ordered = true; for (const w of want) { const i = J.indexOf(w); if (i < pos) ordered = false; pos = i; }
  check(`Jinx (${help ? 'stopped' : 'rode on'}): every line word for word, in the doc's order`, want.every((w) => J.includes(w)) && ordered, J);
  check(`Jinx: no line from the other branch`, notWant.every((w) => !J.includes(w)), J);
  const all = pages.map((p) => p.title + ' ' + p.text).join(' ') + ' ' + st.toasts.join(' ');
  check('no card or toast says fail / wrong / lost', !/\b(fail|wrong|lost|lose|loser)\b/i.test(all));
  check('step done after Jinx', st.step === 'done');
  const s = await V.read(page);
  check('saved: done, derbyWon, relics.ribbon, helpedAbe as played', s.ch3.step === 'done' && s.ch3.done === true && s.ch3.derbyWon === true && s.relics.ribbon === true && s.ch3.helpedAbe === help, JSON.stringify({ ch3: s.ch3, relics: s.relics, best: s.ranch.best }));
  check('ch2 blocks untouched', JSON.stringify(s.ch2) === JSON.stringify(V.seed8().ch2) && JSON.stringify(s.story) === JSON.stringify(V.seed8().story));
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__b.tick(); });
  await shot('after');
  // reload: the ribbon is kept
  await page.reload(); await V.ready(page); await page.waitForTimeout(400);
  await V.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__b.tick(); });
  const rib = await page.evaluate(() => {
    const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, m = D.ribbonMesh;
    if (!R.riding) { R.place('near'); R.mount(null, { seated: true }); }
    for (let i = 0; i < 30; i++) window.__b.tick();
    let p = m.parent, names = []; while (p) { names.push(p.type + ':' + (p.name || '')); p = p.parent; }
    const head = R.h && R.h.s.bones && R.h.s.bones.head;
    return { vis: m.visible, onHead: m.parent === head, chain: names.slice(0, 3), stallionVis: R.h && R.h.visible, step: c.ch3.s.step, racing: D.racing };
  });
  check('after reload: the rosette is on the bridle (head bone), shown', rib.vis && rib.onHead && rib.stallionVis, JSON.stringify(rib));
  check('after reload: no race, step done', rib.step === 'done' && !rib.racing);
  // close-up on the rosette: put the camera near the stallion's head
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive; R.dismount?.(); for (let i = 0; i < 30; i++) window.__b.tick(); const hp = R.h.s.bones.head.getWorldPosition(new d.P.pos.constructor()); const P = d.P; for (let i = 0; i < 40; i++) { P.pos.set(hp.x + Math.cos(R.h.yaw) * 2.2, hp.y + 0.1, hp.z - Math.sin(R.h.yaw) * 2.2); P.vel.set(0, 0, 0); P.yaw = Math.atan2(hp.x - P.pos.x, hp.z - P.pos.z); P.pitch = 0; d.step(1 / 30); } });
  await page.waitForTimeout(200);
  await shot('rosette');
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(350);
  await page.evaluate(() => { const t = document.querySelector('#jtabs .jtab.t-satchel'); if (t) t.click(); }); await page.waitForTimeout(300);
  const sat = await page.evaluate(() => document.getElementById('jgrid').innerHTML);
  check('after reload: the ribbon in the satchel', sat.includes('data-relic="ribbon"'));
  await shot('satchel');
  V.summary(h);
};
