// Exit: the hat survives every map and back. The Hat toggle under the outfit cards shows only with the hat, takes it off
// and puts it back on every map, and persists in `look` (written only once the toggle is used).
const L = require('./lib.js');
const save0 = () => L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false },
  relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true }, outfit: 'scuba' });
const tog = (page) => page.evaluate(() => { const b = document.getElementById('hat-toggle'); const r = b.getBoundingClientRect(); return { hidden: b.hidden, pressed: b.getAttribute('aria-pressed'), text: b.textContent.trim(), w: r.width, h: r.height }; });
module.exports = async (page, h) => {
  const { check } = L;
  const mobile = !!h.context._options?.isMobile, tag = mobile ? '-mobile' : '';
  await L.goto(page, h, save0(), 'reef');
  let t = await tog(page);
  check('toggle shown with the hat, pressed', !t.hidden && t.pressed === 'true' && /Hat on/.test(t.text), JSON.stringify(t));
  check('toggle is a comfortable target', t.h >= 32 && t.w >= 80, JSON.stringify(t));
  check('no look written yet', !('look' in (await L.read(page))));
  await page.screenshot({ path: __dirname + `/shots/title-hat${tag}.png` });
  // off on the reef
  if (mobile) await page.tap('#hat-toggle'); else await page.click('#hat-toggle');
  await page.waitForTimeout(300);
  let s = await L.read(page);
  t = await tog(page);
  check('off: look {hat:false} saved, toggle unpressed, hat hidden', JSON.stringify(s.look) === '{"hat":false}' && t.pressed === 'false' && !(await L.hatShown(page)), JSON.stringify({ look: s.look, t }));
  check('the outfit picked is what the title saves', s.outfit === 'scuba', s.outfit);
  check('(the toggle saves nothing else of chapter three)', JSON.stringify(s.relics) === JSON.stringify(save0().relics) && JSON.stringify(s.ch3) === JSON.stringify(save0().ch3));
  for (const m of ['rime', 'waterville', 'reef']) {
    await L.setMap(page, m);
    check(`${m}: still off after the trip`, !(await L.hatShown(page)) && (await tog(page)).pressed === 'false');
    await L.startDive(page);
    check(`${m}: off in the dive`, !(await L.hatShown(page)));
    await page.evaluate(() => window.__dive.save());
    check(`${m}: look kept by a dive's save`, JSON.stringify((await L.read(page)).look) === '{"hat":false}');
  }
  // back on, on Waterville this time
  await L.setMap(page, 'waterville');
  if (mobile) await page.tap('#hat-toggle'); else await page.click('#hat-toggle');
  await page.waitForTimeout(300);
  check('on again: look {hat:true}', JSON.stringify((await L.read(page)).look) === '{"hat":true}' && (await L.hatShown(page)));
  for (const m of ['reef', 'rime', 'waterville', 'rime', 'reef']) {
    await L.setMap(page, m);
    check(`${m}: hat on at the title`, await L.hatShown(page));
    await L.startDive(page);
    for (const o of ['snorkel', 'scuba']) {
      await page.evaluate((o) => window.__dive.setOutfit(o, false), o);
      check(`${m}: hat on in the dive (${o})`, await L.hatShown(page));
    }
  }
  // a close look: the penguin with the hat, at the surface and under, both outfits
  await L.setMap(page, 'waterville'); await L.startDive(page);
  for (const [o, y, name] of [['snorkel', -0.2, 'surface'], ['scuba', -3, 'under'], ['snorkel', -3, 'under']]) {
    await page.evaluate(([o, y]) => {
      const d = window.__dive; d.setOutfit(o, false); d.input.state.enabled = false;
      for (let i = 0; i < 70; i++) { d.P.pos.set(-60, y, -70); d.P.vel.set(0, 0, 0); d.P.yaw = 0.6; d.P.pitch = y > -1 ? 0 : -0.1; d.P.air = 30; d.step(1 / 30); }
      d.G.journal = true; d.G.redraw = true;   // (hold the picture)
    }, [o, y]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: __dirname + `/shots/hat-${o}-${name}${tag}.png` });
    await page.evaluate(() => { window.__dive.G.journal = false; });
  }
  // a save without the hat: toggle hidden even if look says on
  await L.goto(page, h, L.ch2Done({ look: { hat: true } }), 'reef');
  t = await tog(page);
  check('no hat held: no toggle, no hat (whatever look says)', t.hidden && !(await L.hatShown(page)));
  L.summary(h);
};
