// fix2: the harder derbies' result card shuts only when it is tapped. A Reef Cup ridden by the gallop bot; once the card
// is up, the stallion is warped 40 m on (far past LEAVE_R) and ridden on with the stick pushed for 4 s: it stays. A tap on
// its Close button shuts it, and the after-race goes on (state done). Then the board card, a plain card, still shuts by
// itself 14 m from where it opened (the rule is unchanged for every other card).
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__b.tick(); window.__ch3.parts.derby.choose('reef'); });
  await L.toLine(page, 1);
  await page.evaluate(() => window.__ch3.parts.derby.lineUp());
  await page.evaluate(() => window.__rb.start({ seed: 12, help: false, rings: 0.9, gallop: true }));
  const r = await page.evaluate(() => {
    const c = window.__ch3, D = c.parts.derby, S = c.parts.story, B = window.__b, rb = window.__rb, P = window.__dive.P, st = window.__dive.input.state, rd = c.parts.ride;
    let k = 0; while (!(D.me.done && S.open) && k < 30 * 400) { rb.ticks(1); k++; }
    const opened = S.open, title = document.getElementById('story-title').textContent;
    rb.stop();
    const x0 = P.pos.x, z0 = P.pos.z, yaw = rd.yaw;
    rd.warp?.(x0 + Math.sin(yaw) * 40, z0 + Math.cos(yaw) * 40, yaw);
    const poll0 = window.__dive.input.poll; window.__dive.input.poll = (dt) => { poll0(dt); st.moveY = 1; st.moving = true; st.moveX = 0; st.lookX = 0; };
    let closedAt = -1; for (let i = 0; i < 120; i++) { B.tick(); if (!S.open && closedAt < 0) closedAt = +(i / 30).toFixed(2); }
    window.__dive.input.poll = poll0;
    const moved = +Math.hypot(P.pos.x - x0, P.pos.z - z0).toFixed(1), still = S.open, after1 = D.state().after;
    return { opened, title, closedAt, moved, still, after1 };
  });
  console.log(JSON.stringify(r));
  check('the result card opened at the finish', r.opened && /Reef Cup/.test(r.title), r.title);
  check('it stays up 4 s with the stallion 40 m on and the stick pushed', r.still && r.moved > 30, `closed at ${r.closedAt} s, ${r.moved} m`);
  check('the after-race waits on it', r.after1 === 'tier', r.after1);
  await page.screenshot({ path: __dirname + '/shots/stay' + (MOB ? '-m' : '') + '.png' });
  // a tap on its button
  const btn = await page.$('#ch3-nav button.go2');
  if (btn) await btn.tap().catch(() => btn.click()); else await page.evaluate(() => window.__ch3.parts.story.next());
  const r2 = await page.evaluate(() => { const c = window.__ch3; for (let i = 0; i < 30; i++) window.__b.tick(); return { open: c.parts.story.open, state: c.parts.derby.state().state, tapped: true }; });
  console.log(JSON.stringify(r2));
  check('a tap shuts it, and the after-race goes on', !r2.open && r2.state === 'done', JSON.stringify(r2));
  // any other card still shuts by itself 14 m away (the board's)
  const r3 = await page.evaluate(() => {
    const c = window.__ch3, S = c.parts.story, rd = c.parts.ride, P = window.__dive.P;
    c.parts.derby.openBoard(); const k = S.kind, o = S.open, stay = false;
    rd.warp?.(P.pos.x + 20, P.pos.z, rd.yaw); if (!rd.riding) P.pos.x += 20;
    for (let i = 0; i < 10; i++) window.__b.tick();
    return { kind: k, opened: o, after: S.open };
  });
  console.log(JSON.stringify(r3));
  check('the board card still shuts by itself 20 m away', r3.opened && r3.kind === 'board' && !r3.after, JSON.stringify(r3));
  L.summary(h);
};
