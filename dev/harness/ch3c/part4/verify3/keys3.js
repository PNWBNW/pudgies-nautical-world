// verify3/keys3.js: the keyboard alone, reduced motion, and fit on small landscape screens (run with and without --mobile).
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  const M = V.mobile;
  await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await V.gotoWV(page, h, V.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await V.dive(page, 'snorkel');
  const ha = await V.folk(page, 'hattie');
  if (!M) {
    // ---- keyboard only ----
    await V.put(page, ha.ax, -0.4, ha.az - 4, 0, 0, 10);
    await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
    let s = await V.state(page);
    V.check('E by Ma Hattie opens her card', s.open && s.speaker === 'hattie', JSON.stringify(s));
    await page.keyboard.press('ShiftLeft'); await page.waitForTimeout(200);
    s = await V.state(page);
    V.check('Shift (the other BUBBLE key) turns her page', s.open && /saddle for it/.test(s.text), s.text.slice(0, 40));
    await page.keyboard.press('KeyE'); await page.waitForTimeout(150); await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
    s = await V.state(page); V.check('E on the last page shuts it', !s.open);
    // Tab reaches only the board's mark, near the board
    const L = await page.evaluate(() => window.__dive.world.landmarks);
    const tabs = async () => { const got = []; for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); got.push(await page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.id || a.tagName) : null; })); } return got; };
    await V.put(page, L.pier.board.x, -0.4, L.pier.board.z + 2, Math.PI, 0, 10);
    const t1 = await tabs();
    V.check('by the board, Tab reaches its mark', t1.includes('Read the rules board'), JSON.stringify(t1));
    V.check('Tab never lands on a talk mark (they are on E)', !t1.some((t) => /^Talk to/.test(t || '')), JSON.stringify(t1));
    // focus it, then Enter reads it, E shuts it
    for (let i = 0; i < 14; i++) { const a = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label')); if (a === 'Read the rules board') break; await page.keyboard.press('Tab'); }
    await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    s = await V.state(page);
    V.check('Enter on the focused board mark reads the five rules', s.open && s.kind === 'board' && /Critters eat before cowpokes do/.test(s.text), JSON.stringify(s));
    await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
    s = await V.state(page); V.check('E shuts the rules', !s.open);
    // Space (DASH) with the board mark still focused: a dash, not the rules
    await page.evaluate(() => { const b = [...document.querySelectorAll('#ch3-marks .ch3-mark')].find((m) => m.getAttribute('aria-label') === 'Read the rules board'); b && b.focus(); });
    const f0 = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label'));
    await page.keyboard.down('Space'); await page.waitForTimeout(300); await page.keyboard.up('Space'); await page.waitForTimeout(300);
    s = await V.state(page);
    V.check('Space with the board mark focused dashes; it does not open the rules', f0 === 'Read the rules board' && !s.open, JSON.stringify({ f0, open: s.open, kind: s.kind }));
    // swim away while focused: the mark goes, focus does not leave an invisible button reading on Enter
    await V.put(page, L.pier.board.x, -0.4, L.pier.board.z + 30, Math.PI, 0, 20);
    await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    s = await V.state(page); V.check('30 m off, Enter opens nothing', !s.open, JSON.stringify(s));
  }
  // ---- reduced motion: the folk keep still, the marks don't bob ----
  await V.put(page, ha.ax, -0.4, ha.az - 4, 0, 0, 10);
  const rm = await page.evaluate(() => {
    const d = window.__dive, c = window.__ch3.parts.cowboys, out = {};
    const pose = () => c.list.filter((f) => f.on && !f.rider && f.mesh.visible).map((f) => [f.id, f.mesh.position.y, f.mesh.rotation.x, f.mesh.rotation.z, f.mesh.scale.y]);
    const a = pose(); for (let i = 0; i < 45; i++) d.step(1 / 30); const b = pose();
    out.moved = a.filter((p, i) => p.slice(1).some((v, k) => Math.abs(v - b[i][k + 1]) > 1e-6)).map((p) => p[0]);
    out.n = a.length;
    const m = document.querySelector('#ch3-marks .ch3-mark:not(.hidden) svg'); out.anim = m ? getComputedStyle(m).animationName : 'no mark';
    out.calm = window.__ch3.C.calm();
    return out;
  });
  V.check('reduced motion: the folk in view do not bob, rock or wave', rm.calm && rm.n > 0 && rm.moved.length === 0, JSON.stringify(rm));
  V.check('reduced motion: the mark does not bob', rm.anim === 'none', rm.anim);
  // ---- fit at small landscape sizes ----
  for (const [w, hh] of M ? [[844, 390]] : [[844, 390], [667, 375], [568, 320]]) {
    if (!M) await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
    await V.put(page, ha.ax, -0.4, ha.az - 4, 0, 0, 10);
    const words = [];
    for (const word of ['TALK', 'LEAVE HER', 'BRUSH']) {
      const r = await page.evaluate((word) => {
        const d = window.__dive, C = window.__ch3.C;
        C.act.add({ id: 'zz-fit', word, prio: 9, near: () => 0, run() {} });
        for (let i = 0; i < 3; i++) d.step(1 / 30);
        const b = document.getElementById('btnB'), sp = b.querySelector('span'), br = b.getBoundingClientRect(), sr = sp.getBoundingClientRect();
        const res = { text: sp.textContent, inside: sr.left >= br.left - 1 && sr.right <= br.right + 1 && sr.top >= br.top - 1 && sr.bottom <= br.bottom + 1 && sp.scrollWidth <= sp.clientWidth + 1, b: [br.width, br.height].map(Math.round), s: [sr.width, sr.height].map(Math.round) };
        C.act.remove('zz-fit'); d.step(1 / 30);
        return res;
      }, word);
      words.push(r);
    }
    V.check(`${w}x${hh}: TALK, LEAVE HER and BRUSH fit inside the BUBBLE button`, words.every((r) => r.inside) && words.map((r) => r.text).join() === 'TALK,LEAVE HER,BRUSH', JSON.stringify(words));
    const mk = await V.markRect(page, 'Talk to Ma Hattie Marlow');
    V.check(`${w}x${hh}: her mark is 44 px+ and on top`, mk && mk.w >= 44 && mk.h >= 44 && mk.hit, JSON.stringify(mk));
    await page.keyboard.press('KeyE').catch(() => {}); await page.evaluate(() => { if (!window.__ch3.parts.story.open) window.__ch3.parts.story.talkTo('hattie'); }); await page.waitForTimeout(400);
    const fit = await page.evaluate(() => {
      const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
      const card = r('#story'), bb = r('#btnB'), nx = r('#ch3-nav [data-go="1"]'), x = r('#story-x');
      const top = document.elementFromPoint(bb.x + bb.w / 2, bb.y + bb.h / 2);
      return { card, bb, nx, x, bubbleFree: !!top && (top.id === 'btnB' || !!top.closest('#btnB')), inView: card.y >= 0 && card.b <= innerHeight && card.x >= 0 && card.r <= innerWidth, text: getComputedStyle(document.getElementById('story-text')).fontSize };
    });
    V.check(`${w}x${hh}: the card is on screen; BUBBLE is not under it (one thumb reads on)`, fit.inView && fit.bubbleFree, JSON.stringify(fit));
    V.check(`${w}x${hh}: the card's next and X are 44 px+`, fit.nx.w >= 44 && fit.nx.h >= 44 && fit.x.w >= 44 && fit.x.h >= 44, JSON.stringify([fit.nx, fit.x]));
    await page.screenshot({ path: `${V.SHOTS}/fit-${w}x${hh}${M ? '-m' : ''}.png` });
    await page.evaluate(() => window.__ch3.parts.story.hide());
  }
  V.summary(h);
};
