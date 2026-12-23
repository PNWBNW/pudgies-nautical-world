// A chapter 2 replay after the trade keeps the compass traded (and the hat), from the Rime title and from the Rime
// journal; winning the compass again in the replay keeps it greyed; after a reload too.
const V = require('./vlib.js');
const fresh3 = { step: 'arrive', seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false };
module.exports = async (page, h) => {
  const { check } = V, mob = V.isMobile(h);
  const traded = V.ch2Done({ ch3: fresh3, relics: { ...V.RELICS2, hat: true, saddle: true, bridle: true }, look: { hat: false } });
  const tradedRaw = JSON.stringify(traded);
  await V.goto(page, h, tradedRaw, 'rime');
  check('on rime', (await V.mapId(page)) === 'rime');
  check('hat off per look', !(await V.hat(page)));
  check('hat toggle shows "Hat off"', await page.evaluate(() => { const b = document.getElementById('hat-toggle'); return !b.hidden && b.getAttribute('aria-pressed') === 'false' && /Hat off/.test(b.innerText); }));
  // replay ch2 from the title: two taps, > 450 ms apart
  await V.clickSel(page, '#replays .replay[data-ch="2"]', mob); await page.waitForTimeout(700);
  const armed = await page.evaluate(() => document.querySelector('#replays .replay[data-ch="2"]').innerText);
  check('armed text', /Tap again to replay chapter two/.test(armed), armed);
  await V.navWith(page, () => V.clickSel(page, '#replays .replay[data-ch="2"]', mob));
  let s = await V.read(page);
  check('after ch2 replay: ch2 gone', !s.ch2);
  check('after ch2 replay: ch3 traded kept (byte)', JSON.stringify(s.ch3) === JSON.stringify(fresh3), JSON.stringify(s.ch3));
  check('after ch2 replay: relics byte-identical', JSON.stringify(s.relics) === JSON.stringify(traded.relics), JSON.stringify(s.relics));
  check('after ch2 replay: look kept', JSON.stringify(s.look) === '{"hat":false}');
  check('completed kept', s.completed?.ch2 === true && s.completed?.ch1 === true);
  check('Waterville still open', await page.evaluate(() => !document.querySelector('.map-card[data-map="waterville"]').classList.contains('locked')));
  await V.clickSel(page, '#start', mob); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__dive.save());
  s = await V.read(page);
  check('dive in the ch2 replay: relics keep hat/saddle/bridle', s.relics.hat && s.relics.saddle && s.relics.bridle, JSON.stringify(s.relics));
  check('dive in the ch2 replay: ch3 kept', s.ch3?.traded === true);
  let si = await V.satchelInfo(page);
  check('rime satchel during replay: compass greyed traded', si.tab && si.traded.length === 1, JSON.stringify(si.items));
  await V.closeJournal(page);
  // win the compass again (as the pups' game does)
  const ok = await page.evaluate(() => { const c = window.__ch2 && window.__ch2.ch2; if (!c) return false; c.win('compass'); return c.s.held.includes('compass'); });
  check('compass won again in replay', ok);
  await page.waitForTimeout(500); await page.evaluate(() => window.__dive.save());
  s = await V.read(page);
  check('after winning again: ch3.traded still true', s.ch3?.traded === true);
  si = await V.satchelInfo(page);
  check('rime satchel after winning again: compass still greyed', si.tab && si.traded.length === 1 && /Traded to Tom Finley/.test(si.traded[0]), JSON.stringify(si.items));
  await page.screenshot({ path: __dirname + `/shots/rime-satchel-rewon${mob ? '-m' : ''}.png` });
  await V.closeJournal(page);
  // finish the chapter again by state (all four + key) and reload
  await page.evaluate(() => { const c = window.__ch2.ch2; for (const o of ['tooth', 'horn', 'lens']) c.win(o); });
  await page.waitForTimeout(400);
  await V.mainMenu(page);
  s = await V.read(page);
  check('after reload: relics still have hat/saddle/bridle + 4 + key?', s.relics.hat && s.relics.saddle && s.relics.bridle && s.relics.compass, JSON.stringify(s.relics));
  // the replay from the Rime journal
  await V.clickSel(page, '#start', mob); await page.waitForTimeout(1200);
  await V.openJournal(page);
  const jb = await page.evaluate(() => { const b = [...document.querySelectorAll('#journal .replay')].find((b) => !b.classList.contains('hidden') && b.offsetParent); return b ? b.id + ':' + b.dataset.ch : null; });
  check('journal offers replay chapter 2 on the Rime', /:2$/.test(jb || ''), jb);
  if (jb) {
    const id = jb.split(':')[0];
    await page.click('#' + id); await page.waitForTimeout(700);
    await V.navWith(page, () => page.click('#' + id));
    s = await V.read(page);
    check('journal ch2 replay keeps traded', s.ch3?.traded === true && s.relics.hat === true && JSON.stringify(s.look) === '{"hat":false}', JSON.stringify({ ch3: s.ch3, r: s.relics }));
  }
  for (const m of ['reef', 'waterville']) {
    await V.pickMap(page, m, mob);
    const x = await V.satchelInfo(page);   // title journal? open from title is not possible: dive first
    await V.closeJournal(page);
    await V.clickSel(page, '#start', mob); await page.waitForTimeout(1200);
    const y = await V.satchelInfo(page);
    check(`${m}: satchel shows compass traded after ch2 replay`, y.tab && y.traded.length === 1, JSON.stringify(y.items));
    await V.closeJournal(page);
    await V.mainMenu(page);
  }
  V.summary(h);
};
