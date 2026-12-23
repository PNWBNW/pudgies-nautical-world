// (a mended copy: suite/README.md says why)  Exit criterion: "a tired stallion is visibly slower and a cared-for one is back to full speed". Under 0.4 it tops out
// at 90% (cruise 8.1, gallop 12.6) and the pips come back every 6 s, and it looks it (heavy lids, droopy crest: the
// model's tired mood, a shot); under 0.15 it walks (2.6 m/s), won't gallop, you hop off and a kind card names the Wet
// Barn. Riding uses 0.1 a minute; a gallop 0.02; corral #1 gives back 0.1 a minute; the three jobs +0.25 each, once a
// rest; a new dive starts at 1. The energy is saved rarely: on a hop off, a stall job, at most every 15 s.
// node harness.js ch3c/part6/energy.js [--mobile]
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part6/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Taffy', 'sunset', 0.3)));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, h0 = R.h;
    const out = { start: R.energy, saved0: c.ch3.ranch.stallion.energy };
    // count the writes of the save
    let writes = 0; const si = localStorage.setItem.bind(localStorage); localStorage.setItem = (k, v) => { if (k === 'deep-breath-v1') writes++; return si(k, v); };
    const I = { my: 0 };
    const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); st.moveY = I.my; st.moveX = 0; st.lookX = 0; st.lookY = 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 0; };
    const tick = (n) => { for (let i = 0; i < n; i++) B.tick(); };
    const lane = () => { R.h.pos.set(-160, -2, -140); };   // (ride-test's open lane)
    const ride = (secs) => { let mx = 0; for (let i = 0; i < secs * 30; i++) { if (i % 30 === 0) lane(); tick(1); mx = Math.max(mx, R.speed); } return +mx.toFixed(2); };
    const gallop = () => { lane(); let mx = 0; st.a.pressed = true; for (let i = 0; i < 45; i++) { tick(1); mx = Math.max(mx, R.speed); } return +mx.toFixed(2); };
    lane(); R.h.yaw = 0; R.mount(null, { seated: true }); tick(3);
    I.my = 1;
    // fresh
    R.energy = 1; out.fresh = { cruise: ride(4), gallop: gallop() };
    // tired (0.3)
    R.energy = 0.3; ride(4); out.tired = { cruise: ride(3), gallop: gallop(), mood: +R.h.mood.tired.toFixed(2) };
    let back = 0; while (R.pips < 3 && back < 10) { tick(1); back += 1 / 30; lane(); } out.tired.pipBack = +(back + 1.5).toFixed(2);   // (+ the 1.5 s of the burst itself)
    // worn (0.12): off you hop, a kind card; it walks after, no gallop
    R.energy = 0.12; tick(2);
    out.worn = { mounted: R.mounted, open: p.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent };
    p.story.hide(); tick(2);
    P.pos.copy(R.h.pos).add(new P.pos.constructor(1.5, 0.5, 0)); tick(1);
    R.mount(null, { seated: true }); tick(3);
    out.worn.walk = ride(3); out.worn.gallop = gallop(); out.worn.pips = R.pips; out.worn.mood = R.h.mood.tired; out.worn.moodName = R.h.moodName;
    // riding uses 0.1 a minute (cruising)
    R.energy = 0.9; const e0 = R.energy; writes = 0; ride(60); out.use = +(e0 - R.energy).toFixed(4); out.writes60 = writes;
    I.my = 0; tick(10);
    // corral #1: 0.1 a minute
    R.dismount(); R.place('corral'); R.energy = 0.5; P.pos.set(-100, -1, -100); tick(30 * 60); out.corral = +(R.energy - 0.5).toFixed(4);
    d.input.poll = poll0;
    return out;
  });
  console.log(JSON.stringify(r));
  L.check('a new dive starts at 1 (saved 0.3)', r.start === 1 && r.saved0 === 1, `${r.start} ${r.saved0}`);
  L.check('fresh: cruise 9, gallop 16', Math.abs(r.fresh.cruise - 9) < 0.05 && Math.abs(r.fresh.gallop - 16) < 0.05, JSON.stringify(r.fresh));
  L.check('tired (0.3): 90% (8.1, 14.4), pips back in 6 s, its tired mood on', Math.abs(r.tired.cruise - 8.1) < 0.05 && Math.abs(r.tired.gallop - 14.4) < 0.05 && Math.abs(r.tired.pipBack - 6) < 0.25 && r.tired.mood > 0.5, JSON.stringify(r.tired));
  L.check('worn (0.12): hop off, a kind card about the Wet Barn (no "fail", "wrong", "lost")', !r.worn.mounted && r.worn.open && /Wet Barn/.test(r.worn.text) && !/fail|wrong|lost/i.test(r.worn.text + r.worn.title), JSON.stringify(r.worn));
  L.check('worn: it walks (2.6), never gallops', Math.abs(r.worn.walk - 2.6) < 0.05 && r.worn.gallop <= 2.61 && r.worn.moodName === 'tired', JSON.stringify(r.worn));
  L.check('riding uses 0.1 a minute', Math.abs(r.use - 0.1) < 0.005, r.use);
  L.check('saved rarely: at most 5 writes in a minute of riding', r.writes60 <= 5, r.writes60);
  L.check('corral #1 gives back 0.1 a minute', Math.abs(r.corral - 0.1) < 0.005, r.corral);
  const sv = await L.read(page);
  L.check('the energy in the save (ranch.stallion = { name, coat, energy })', sv.ranch && sv.ranch.stallion && Object.keys(sv.ranch.stallion).sort().join() === 'coat,energy,name' && sv.ranch.stallion.energy > 0.5, JSON.stringify(sv.ranch && sv.ranch.stallion));
  L.summary(h);
};
