// part 7c copy: the folk swim now (docs/CHAPTER3.md 'Decided' 10); a swimmer (Dusty, the kids) comes up to the surface
// to talk once you are by them, so this waits for that (about a second) where the original talked at once.
// Part 4 (snorkel): read Dusty's whole card in the Wet Barn with no low-air warning and never floating up.
// 1. the natural way: breathe at the top by the door, down and in, up into the air pocket under the roof, and from
//    there TALK (Dusty stands within 6 m of the pocket); each page read for 5 s.
// 2. the slow reader: down on the floor beside Dusty with the card open a whole minute: the breath is held, not
//    spent, while a card is open; once it shuts the air ticks as ever.
// node harness.js ch3c/part4/air.js [--mobile]
const L = require('../../../part4/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, T = d.TUNE, B = d.world.landmarks.wetBarn, c3 = window.__ch3, story = c3.parts.story, cruise = T.CRUISE.snorkel;
    const out = { outfit: P.outfit, warn: false, floatUp: false, minAir: 99, pages: [], log: [] };
    const tick = () => { d.step(1 / 30); out.minAir = Math.min(out.minAir, P.air); out.floatUp = out.floatUp || P.floatUp; const surf = d.world.surfaceAt(P.pos); const atTop = surf !== null && surf - P.pos.y < T.SURFACE_BAND; if (P.air < 6 && !atTop) out.warn = true; };
    const go = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil((len / cruise) * 30)); for (let k = 1; k <= n; k++) { const t = k / n; P.pos.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); P.vel.set(0, 0, 0); tick(); } };
    const hold = (p, secs) => { for (let i = 0; i < secs * 30; i++) { P.pos.set(p[0], p[1], p[2]); P.vel.set(0, 0, 0); tick(); } };
    const press = () => { d.input.state.b.pressed = true; tick(); d.input.state.b.pressed = false; };
    const top = [B.door.x - 2, -0.4, B.door.z], door = [B.door.x - 2, B.door.y, B.door.z], inside = [B.x - 2, B.door.y, B.z], pocket = [B.pocket.x, B.pocket.y - 0.35, B.pocket.z];
    hold(top, 3); out.full = P.air;
    go(top, door); go(door, inside); go(inside, pocket);
    out.airAtPocket = P.air; out.surf = d.world.surfaceAt(P.pos);
    hold(pocket, 2.5);
    out.word = c3.C.act.word; out.best = c3.C.act.best && c3.C.act.best.id;
    const du = c3.parts.cowboys.folk.dusty;
    out.dustyToPocket = Math.hypot(du.at.x - B.pocket.x, du.at.y - B.pocket.y, du.at.z - B.pocket.z);
    for (let i = 0; i < 6 && (i === 0 || story.open); i++) { press(); if (story.open) out.pages.push(document.getElementById('story-text').textContent); hold(pocket, 5); }
    out.shut = !story.open; out.step = c3.ch3.s.step;
    go(pocket, inside); go(inside, door); go(door, top); hold(top, 2);
    out.backUp = P.air;
    // 2. on the floor beside Dusty, the card open for a minute
    const by = [du.home.x - 2.2, du.home.y - 0.6, du.home.z];   // (7c: by where Dusty swims, deep; he comes up to talk)
    go(top, door); go(door, by); hold(by, 2);
    const a0 = P.air; press(); out.open2 = story.open;
    hold(by, 60);
    out.held = [a0, P.air]; out.stillOpen = story.open;
    story.hide(); hold(by, 3);
    out.after = P.air;
    go(by, door); go(door, top);
    return out;
  });
  console.log(JSON.stringify({ ...r, pages: r.pages.map((p) => p.slice(0, 28)) }));
  L.check('on the snorkel', r.outfit === 'snorkel');
  L.check('Dusty stands within 6 m of the air pocket', r.dustyToPocket <= 6, r.dustyToPocket.toFixed(2));
  L.check('from the pocket, breathing, BUBBLE reads TALK for Dusty', r.surf < -1 && r.word === 'TALK' && r.best === 'talk-dusty', JSON.stringify([r.surf, r.word, r.best]));
  L.check('his whole card was read, page by page, with BUBBLE alone', r.pages.length === 3 && /^"Sea grapes\./.test(r.pages[0]) && /hide in it and wait/.test(r.pages[1]) && /can't hardly blame 'em/.test(r.pages[2]) && r.shut, JSON.stringify(r.pages.map((p) => p.slice(0, 20))));
  L.check('and the story moved on to the grapes', r.step === 'grapes', r.step);
  L.check('no low-air warning, never out of air', !r.warn && !r.floatUp && r.minAir >= 6, JSON.stringify({ warn: r.warn, floatUp: r.floatUp, minAir: r.minAir }));
  L.check('beside Dusty on the floor, the card open a whole minute: the breath is held', r.open2 && r.stillOpen && Math.abs(r.held[0] - r.held[1]) < 0.2, JSON.stringify(r.held));
  L.check('once the card shuts the air ticks again', r.after < r.held[1] - 2, JSON.stringify([r.held[1], r.after]));
  L.summary(h);
};
