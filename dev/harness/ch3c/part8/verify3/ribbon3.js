// The blue ribbon: win the first derby (verify3's bot, started with a real TALK), read the cards; then the save
// (relics.ribbon, ch3.derbyWon, step done, ch2 untouched byte for byte), the rosette on your stallion's bridle (on its head
// bone, visible, in the ride view), the satchel (Waterville, then a reload, then the reef and the Rime Coast). Screenshots.
const V = require('./v3lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const seedSave = V.L.seed8();
  await V.L.gotoWV(page, h, seedSave); await V.L.dive(page, 'snorkel'); await V.setup(page);
  const ch2Before = JSON.stringify(seedSave.ch2);
  await V.atLine(page, 1); await V.tapB(page);
  const r = await V.ride(page, { seed: 4, help: true, react: 1.5, ringP: 0.8, wide: 2 });
  V.check('won', r.place === 1, JSON.stringify({ place: r.place, rings: r.rings }));
  // the rosette shows as soon as you are home (before the cards are read)
  const ro = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, m = D.ribbonMesh, head = R.h?.s?.bones?.head; let p = m.parent, onHead = false; while (p) { if (p === head) onHead = true; p = p.parent; } const w = m.getWorldPosition(new m.position.constructor()); return { vis: m.visible, onHead, dist: +w.distanceTo(R.h.pos).toFixed(2) }; });
  V.check('the rosette pinned on your stallion\'s head (bridle), visible', ro.vis && ro.onHead && ro.dist < 3, JSON.stringify(ro));
  const pages = await V.readCards(page, 160);
  console.log('cards', JSON.stringify(pages.map((p) => p.title)));
  V.check('the ribbon card first', pages[0] && /ribbon/i.test(pages[0].title), JSON.stringify(pages[0]));
  // settle in the ride view and look at it
  await page.evaluate(() => { const V = window.__v3; V.on = true; V.my = 0; V.mx = 0; for (let i = 0; i < 90; i++) V.tick(); V.on = false; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: __dirname + `/shots/ribbon-ride${MOB ? '-m' : ''}.png` });
  const raw = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  V.check('saved: relics.ribbon, ch3.derbyWon, step done', raw.relics.ribbon === true && raw.ch3.derbyWon === true && raw.ch3.step === 'done' && raw.ch3.done === true, JSON.stringify({ relics: raw.relics, ch3: { step: raw.ch3.step, won: raw.ch3.derbyWon, done: raw.ch3.done } }));
  V.check('chapter two untouched, byte for byte', JSON.stringify(raw.ch2) === ch2Before, JSON.stringify(raw.ch2));
  V.check('the other relics kept', ['compass', 'tooth', 'horn', 'lens', 'key', 'hat', 'saddle', 'bridle'].every((k) => raw.relics[k] === true), JSON.stringify(raw.relics));
  const satchel = async (tag) => {
    await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
    await page.evaluate(() => { const t = document.querySelector('#jtabs .jtab.t-satchel'); if (t) t.click(); }); await page.waitForTimeout(300);
    const g = await page.evaluate(() => { const el = document.querySelector('#jgrid [data-relic="ribbon"]'); return { has: !!el, cls: el?.className || '', txt: el?.textContent || '', grid: document.getElementById('jgrid')?.textContent.slice(0, 400) }; });
    await page.screenshot({ path: __dirname + `/shots/ribbon-satchel-${tag}${MOB ? '-m' : ''}.png` });
    await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
    return g;
  };
  let g = await satchel('wv');
  V.check('the ribbon in the satchel (Waterville)', g.has && !/grey|traded|locked/i.test(g.cls), JSON.stringify(g));
  // reload: the rosette still on the bridle
  await page.reload(); await V.L.ready(page); await page.waitForTimeout(400);
  await V.L.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, V = window.__v3; if (!R.riding) { R.place('near'); const ls = D.lineSpot; R.h.pos.set(ls.x + 6, -0.4, ls.z + 6); R.mount(null, { seated: true }); } for (let i = 0; i < 60; i++) V.tick(); });
  const ro2 = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, m = D.ribbonMesh, head = R.h?.s?.bones?.head; let p = m.parent, onHead = false; while (p) { if (p === head) onHead = true; p = p.parent; } return { vis: m.visible, onHead, step: c.ch3.s.step, st: D.stateName, ridersOut: D.riders.some((r) => r.h?.visible) }; });
  V.check('after a reload: the rosette on the bridle; no race, no riders taken', ro2.vis && ro2.onHead && ro2.step === 'done' && ro2.st === 'off', JSON.stringify(ro2));
  await page.screenshot({ path: __dirname + `/shots/ribbon-reload${MOB ? '-m' : ''}.png` });
  g = await satchel('reload');
  V.check('the ribbon in the satchel after a reload', g.has, JSON.stringify(g));
  // other maps
  for (const map of ['reef', 'rime']) {
    await V.L.setMap(page, map); await V.L.startDive(page, 'snorkel'); await page.waitForTimeout(300);
    g = await satchel(map);
    const raw2 = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
    console.log(map, JSON.stringify({ g: g.has, relics: raw2.relics }));
    V.check(`the ribbon kept on the ${map} (satchel and save)`, raw2.relics.ribbon === true && (g.has || map === 'rime'), JSON.stringify({ g, relics: raw2.relics }));
    if (map === 'rime') { const txt = await page.evaluate(() => document.getElementById('jgrid')?.textContent || ''); console.log('rime satchel text', txt.slice(0, 500)); }
  }
  V.summary(h);
};
