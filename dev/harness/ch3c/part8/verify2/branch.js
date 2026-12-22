// The whole derby the real way, one branch (HELP=1 helps Abe, HELP=0 rides on): HUD during the race, HELP on BUBBLE,
// the cheer for all six, the ribbon card, Jinx's lines word for word and in order (from the doc's text, typed here),
// the save, the rosette on the bridle (on the head bone, shown, beside the head), the satchel, then a reload: rosette and
// satchel still there, no race, riders at the surface.
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
const DOC = {   // docs/CHAPTER3.md "9. After the race", typed from the doc
  open: 'Jinx Tanner rides over, squints at your hat, and goes quiet.',
  stopped: '"You stopped. Middle of the derby, you stopped for Abe."', pause: 'A long pause.', good: '"Huh. Good ride, partner."',
  tips: 'Jinx tips back that black hat.', hat: '"Say... where\'d you get that hat?"',
  sunny: '"Sunny went back for Abe. Cost her second place. Didn\'t even blink."',
};
module.exports = async (page, h) => {
  const help = process.env.HELP !== '0', tag = (help ? 'help' : 'rode') + (MOB ? '-m' : '');
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  if (MOB) await page.evaluate(() => { window.__v2.look = true; });
  await V.rideToLine(page, MOB);
  await page.screenshot({ path: __dirname + `/shots/br-${tag}-line.png` });
  const s = await V.talkStart(page, MOB);
  V.check('race started from TALK', s.states[s.states.length - 1] === 'race', JSON.stringify(s));
  // HUD in the race
  await page.evaluate(() => { window.__v2.start({ seed: 3, help: false, chains: 6 }); for (let i = 0; i < 60; i++) { window.__v2.drive(); window.__v2.tick(); } });
  const hud = await page.evaluate(() => {
    const vis = (id) => { const e = document.getElementById(id); if (!e) return null; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && e.getBoundingClientRect().width > 0; };
    const strip = document.querySelectorAll('#ch3-strip i'); const airBar = document.querySelector('#air .bar');
    return { race: document.body.classList.contains('ch3-race'), lap: document.getElementById('ch3-lap')?.textContent, faces: strip.length, you: document.querySelectorAll('#ch3-strip i.you').length, stripVis: vis('ch3-race'),
      airBar: airBar ? getComputedStyle(airBar).display : 'none', depth: vis('depth'), mount: vis('ch3-mount'), shoes: document.querySelector('.ch3-shoes, #ch3-shoes') ? getComputedStyle(document.querySelector('.ch3-shoes, #ch3-shoes')).display : 'n/a' };
  });
  V.check('race HUD: lap pill, six faces with yours ringed, air bar, depth and Hop off hidden', hud.race && /Lap 1\/2/.test(hud.lap) && hud.faces === 6 && hud.you === 1 && hud.stripVis && hud.airBar === 'none' && !hud.depth && !hud.mount, JSON.stringify(hud));
  await page.screenshot({ path: __dirname + `/shots/br-${tag}-race.png` });
  // race on to the tangle; look at BUBBLE when HELP shows
  await page.evaluate((help) => { window.__v2.o.help = help; window.__v2.o.react = 1.5; }, help);
  let helpSeen = null;
  for (let k = 0; k < 80 && !helpSeen; k++) {
    helpSeen = await page.evaluate(() => { const V = window.__v2, c = window.__ch3; for (let i = 0; i < 30; i++) { V.drive(); V.tick(); V.folkCheck(); if (c.C.act.word === 'HELP') return { btn: document.querySelector('#btnB span').textContent, lap: document.getElementById('ch3-lap').textContent, t: V.t }; } return null; });
  }
  V.check('lap 2, near the tangle: BUBBLE reads HELP', helpSeen && helpSeen.btn === 'HELP' && /Lap 2\/2/.test(helpSeen.lap), JSON.stringify(helpSeen));
  await page.screenshot({ path: __dirname + `/shots/br-${tag}-help.png` });
  const r = await V.race(page, { seed: 3, help, chains: 6, react: 1.5 });
  // (race() restarts the policy; the HELP press is from it)
  V.check('first across the arch', r.place === 1, `place ${r.place} time ${r.time}`);
  V.check(help ? 'helped: you freed Abe' : 'rode on: Sunny went back for Abe', help ? r.tangle.by === 'you' : (r.tangle.by === 'sunny' || r.tangle.phase === 'sunny'), JSON.stringify(r.tangle));
  await page.screenshot({ path: __dirname + `/shots/br-${tag}-home.png` });
  // cards
  const pages = await V.readOn(page, 120, MOB);
  for (const p of pages) console.log('CARD', p.title, '|', p.text);
  const log = await page.evaluate(() => window.__ch3.parts.derby.log.slice());
  const homes = log.filter((e) => e.ev === 'home');
  V.check('a cheer at the arch for all six (5 riders and you), last place too', homes.length === 6 && new Set(homes.map((e) => e.who)).size === 6, homes.map((e) => e.who + e.place).join(' '));
  const jc = log.find((e) => e.ev === 'jinx-comes'), lastHome = homes[homes.length - 1];
  V.check('Jinx rides over only once everyone is home', jc && lastHome && jc.t >= lastHome.t, `${jc && jc.t} >= ${lastHome && lastHome.t}`);
  const rib = pages.find((p) => p.title === 'The blue ribbon');
  V.check('the ribbon card', !!rib, rib && rib.text);
  const jinx = pages.filter((p) => p.title === 'Jinx Tanner').map((p) => p.text).join(' ');
  const want = help ? [DOC.open, DOC.stopped, DOC.pause, DOC.good, DOC.tips, DOC.hat] : [DOC.open, DOC.sunny, DOC.tips, DOC.hat];
  let at = -1, okOrder = true; for (const w of want) { const i = jinx.indexOf(w, at + 1); if (i < 0) { okOrder = false; console.log('  missing:', w); } at = Math.max(at, i); }
  V.check(`Jinx's ${help ? 'helped' : 'rode-on'} lines, word for word, in order`, okOrder, jinx);
  const wrong = help ? jinx.includes('Sunny went back') : (jinx.includes('You stopped') || jinx.includes('Good ride'));
  V.check("Jinx's lines don't mix the branches", !wrong, jinx);
  const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  V.check('saved: step done, derbyWon, relics.ribbon, helpedAbe as played, best place 1', sv.ch3.step === 'done' && sv.ch3.derbyWon === true && sv.relics.ribbon === true && sv.ch3.helpedAbe === help && sv.ranch.best.coral.place === 1 && sv.ch3.tries === 1, JSON.stringify({ ch3: sv.ch3, relics: sv.relics, best: sv.ranch.best }));
  const ros = async () => page.evaluate(() => {
    const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, m = D.ribbonMesh, h = R.h; let p = m.parent, onH = false, bone = m.parent && m.parent.isBone; while (p) { if (p === h.group) onH = true; p = p.parent; }
    let vis = m.visible; p = m.parent; while (p) { if (!p.visible) vis = false; p = p.parent; }
    const w = m.getWorldPosition(new m.position.constructor()), hd = h.s.bones.head.getWorldPosition(new m.position.constructor());
    return { vis, onH, bone, dHead: +w.distanceTo(hd).toFixed(2), stallionVis: h.visible };
  });
  const r1 = await ros();
  V.check('the rosette on the bridle: shown, parented to the stallion head bone, beside the head', r1.vis && r1.onH && r1.bone && r1.dHead < 1.2, JSON.stringify(r1));
  // a close look: put the camera by the stallion's left cheek
  await page.evaluate(() => { const V = window.__v2; for (let i = 0; i < 20; i++) V.tick(); });
  await page.screenshot({ path: __dirname + `/shots/br-${tag}-after.png` });
  // the satchel
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  await page.evaluate(() => { const t = document.querySelector('#jtabs .jtab.t-satchel'); if (t) t.click(); }); await page.waitForTimeout(300);
  const sat = await page.evaluate(() => { const g = document.getElementById('jgrid'); const el = g && g.querySelector('[data-relic="ribbon"]'); return { has: !!el, text: el ? el.textContent : null }; });
  V.check('the blue ribbon is in the satchel', sat.has && /Blue ribbon/.test(sat.text), JSON.stringify(sat));
  await page.screenshot({ path: __dirname + `/shots/br-${tag}-satchel.png` });
  // reload: still there; no race; riders back to their own places (at the surface)
  await page.reload(); await page.waitForFunction(() => window.__dive && window.__dive.G, null, { timeout: 90000 }); await page.waitForTimeout(300);
  await V.L.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { const V = window.__v2; for (let i = 0; i < 90; i++) V.tick(); });
  const after = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, cb = c.parts.cowboys; const f = {}; for (const id of ['hattie', 'jinx', 'sunny', 'barnaby', 'rosa', 'abe']) { const k = cb.folk[id]; f[id] = { y: +k.pos.y.toFixed(2), pose: k.pose, driven: cb.driven?.(id) }; } return { st: D.stateName, racing: D.racing, step: c.ch3.s.step, f, ribbon: c.ch3.s.derbyWon }; });
  V.check('after a reload: step done, no race, nobody taken for the derby', after.step === 'done' && after.st === 'off' && !after.racing && Object.values(after.f).every((x) => !x.driven), JSON.stringify(after));
  V.check('after a reload: every rider and Ma Hattie at the surface (y >= -0.9)', Object.values(after.f).every((x) => x.y >= -0.9), JSON.stringify(after.f));
  // ride the stallion so it shows (it is at the corral/stall on a new dive): find it, look
  const r2 = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; const h = R.h; window.__b.swim({ x: h.pos.x, y: h.pos.y + 0.5, z: h.pos.z }, 1, 3, 60); for (let i = 0; i < 30; i++) window.__v2.tick(); const m = D.ribbonMesh; let vis = m.visible, p = m.parent; while (p) { if (!p.visible) vis = false; p = p.parent; } return { vis, parentBone: !!(m.parent && m.parent.isBone) }; });
  V.check('after a reload: the rosette still on the bridle', r2.vis && r2.parentBone, JSON.stringify(r2));
  await page.screenshot({ path: __dirname + `/shots/br-${tag}-reload.png` });
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  await page.evaluate(() => { const t = document.querySelector('#jtabs .jtab.t-satchel'); if (t) t.click(); }); await page.waitForTimeout(300);
  const sat2 = await page.evaluate(() => !!document.querySelector('#jgrid [data-relic="ribbon"]'));
  V.check('after a reload: the ribbon in the satchel', sat2);
  const folk = await page.evaluate(() => window.__v2.folkLow.slice(0, 5));
  V.check('nobody under the surface in the whole derby (riders, Ma Hattie)', folk.length === 0, JSON.stringify(folk));
  const air = await page.evaluate(() => ({ warn: window.__v2.warn, minAir: window.__v2.minAir }));
  V.check('snorkel: no air warning', !air.warn, JSON.stringify(air));
  V.summary(h);
};
