import sys
B='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/build/'
def ed(f,pairs):
    s=open(B+f).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',f,n,a[:90]); sys.exit(1)
        s=s.replace(a,b)
    open(B+f,'w').write(s)
ed('js/ride.js',[("""    if (energy < TUNE.WORN && !wornSaid) {
      wornSaid = true;""","""    // (never at the arch: the race's result, or Jinx's part, is read first, then this)
    if (energy < TUNE.WORN && !wornSaid && !card && !C.parts.derby?.busy) {
      wornSaid = true;""")])
ed('js/derby.js',[
# the cut
("""  // a derby after the chapter: the riders out on the grid, Ma Hattie at the line
  function enterTier(id) {
    setTier(id);
    if (!dressed) dress(true);
    hattieToLine(true);
    takeRiders(true); toGrid(); talkable(true);
    after = null; state = 'line';
    // (the riders out for the first time since the dive began: their shaders built now, under the board's card, not
    // in a frame of the race; js/warm.js through main.js's rewarm hook, as for the clear sea at the line)
    if (!tierWarm && hooks.rewarm) { tierWarm = true; drawDressing(0, null); hooks.rewarm(); }
  }
""","""  // people changing places while you may be looking at them: behind a short fade, never a jump in plain sight
  let cut = null;   // { t, run }
  function fadeCut(run) {
    cut = { t: 0, run };
    fadeEl.classList.remove('hidden'); void fadeEl.offsetWidth; fadeEl.classList.add('on');
  }
  function cutStep(dt) {
    cut.t += dt;
    if (cut.t < 0.32) return;
    const { run } = cut; cut = null;
    run();
    if (state !== 'lineup') { fadeEl.classList.remove('on'); setTimeout(() => { if (!fadeEl.classList.contains('on')) fadeEl.classList.add('hidden'); }, 350); }   // (lining up already: that fade is lifted below)
  }
  // a derby after the chapter: the riders out on the grid, Ma Hattie at the line (behind a fade when it is picked)
  function enterTier(id, faded = false) {
    setTier(id);
    if (!dressed) dress(true);
    after = null; state = 'line';
    const out = () => {
      hattieToLine(true);
      takeRiders(true); toGrid(); talkable(state === 'line');
      // (the riders out for the first time since the dive began: their shaders built now, under the fade, not
      // in a frame of the race; js/warm.js through main.js's rewarm hook, as for the clear sea at the line)
      if (!tierWarm && hooks.rewarm) { tierWarm = true; drawDressing(0, null); hooks.rewarm(); }
    };
    if (faded) fadeCut(out); else out();
  }
"""),
("""    enterTier(id);
    say('chose',""","""    enterTier(id, true);
    say('chose',"""),
("""    takeRiders(true); toGrid(); talkable(true);
    state = 'line';
  }
""","""    takeRiders(true); toGrid(); talkable(true);
    state = 'line';
  }
  // the derby was won and the page left before Jinx had his say: you are by the arch in the saddle, everyone home, and he
  // rides over (then the chapter's ending), never a second race
  function resumeWin() {
    enterDerbyDay();
    const rd = R(), h = myH();
    if (!rd || !h || !ch3.ranch.stallion) return;
    rd.mount?.(null, { seated: true }); placeAtLine();
    if (C.P?.pos) { C.P.pos.set(h.pos.x, h.pos.y + 0.5, h.pos.z); C.P.vel?.set(0, 0, 0); C.P.yaw = h.yaw; }
    for (const r of riders) r.done = true;
    me.done = true; me.easeT = -1;
    state = 'after'; afterT = 3; after = { step: 'ribbon', t: 0 };
    say('resume-win');
  }
"""),
("""    if (state === 'off' && st === 'derby') { enterDerbyDay(); const rd = R(); if (rd && dt > 0) { rd.energy = 1; rd.saveEnergy?.(); } }
""","""    // (once the supper card is shut, behind a fade: nobody you are looking at is gone the moment it opens)
    if (state === 'off' && st === 'derby' && !cut && !SY()?.open) fadeCut(() => {
      if (state !== 'off') return;
      C.parts.mend?.homeNow?.(); enterDerbyDay();
      const rd = R(); if (rd) { rd.energy = 1; rd.saveEnergy?.(); }
    });
    if (cut && dt > 0) cutStep(dt);
"""),
("""    hattieToLine(state !== 'done' || ridersOut);
""","""    if (!cut) hattieToLine(state !== 'done' || ridersOut);
"""),
("""      state = 'off'; after = null;
      if (st === 'derby') enterDerbyDay();
""","""      state = 'off'; after = null; cut = null;
      if (st === 'derby') { if (ch3.s.derbyWon) resumeWin(); else enterDerbyDay(); }
"""),
("""      if (ridersOut) takeRiders(false);
      state = 'off';
    },""","""      if (ridersOut) takeRiders(false);
      state = 'off'; cut = null;
    },"""),
("""    stateName: { get: () => state },""","""    stateName: { get: () => state },
    busy: { get: () => state === 'lineup' || state === 'count' || state === 'race' || state === 'after' },   // (js/ride.js: a worn-out stallion waits for the result)"""),
("tangle.by === r)","tangle.by === r.id)"),
# standings
("""  let order = '';
  function standings() {
    const list = riders.map((r) => ({ id: r.id, done: r.done, place: r.place, prog: hp(r) }));
    list.push({ id: 'you', done: me.done, place: me.place, prog: me.prog });
    list.sort((a, b) => (a.done && b.done ? a.place - b.place : a.done ? -1 : b.done ? 1 : b.prog - a.prog));
    return list;
  }""","""  let order = '';
  const rows = [...riders.map((r) => ({ id: r.id, r })), { id: 'you', r: me }];   // (one list, put in order again each time)
  const byOrder = (a, b) => (a.done && b.done ? a.place - b.place : a.done ? -1 : b.done ? 1 : b.prog - a.prog);
  function standings() {
    for (const o of rows) { o.done = o.r.done; o.place = o.r.place; o.prog = o.r === me ? me.prog : hp(o.r); }
    return rows.sort(byOrder);
  }"""),
# sandbars
("""      // (a squashed half-cylinder lying across, 17 m long)
      parts.push({ geo: new THREE.CylinderGeometry(1, 1, 17, 12, 1, false, -Math.PI / 2, Math.PI), pos: [Q.x, fy, Q.z], rot: [0, b.yaw, Math.PI / 2], scale: [h, 1, 2.6], color: '#f0d9a0' });
      for (let k = -3; k <= 3; k++) parts.push({ geo: new THREE.SphereGeometry(0.22, 6, 4), pos: [Q.x + Q.tz * k * 2.2 + (rand() - 0.5), BAR_TOP + 0.02, Q.z - Q.tx * k * 2.2 + (rand() - 0.5)], scale: [1, 0.45, 1], color: k % 2 ? '#ffd3a8' : '#f6f0e2' });   // (shells on its top)
""","""      // (half of a squashed cylinder lying across, 17 m long, its round side up; it runs down into the sand at both ends)
      const g = new THREE.CylinderGeometry(1, 1, 17, 12, 14, true, 0, Math.PI), gp = g.attributes.position;
      for (let i = 0; i < gp.count; i++) { const y = gp.getY(i), k = ridge(y / 8.5); gp.setX(i, gp.getX(i) * k - 0.06 / h); gp.setZ(i, gp.getZ(i) * (0.35 + 0.65 * k)); }
      g.computeVertexNormals();
      parts.push({ geo: g, pos: [Q.x, fy, Q.z], rot: [0, b.yaw, Math.PI / 2], scale: [h, 1, 2.6], color: '#f0d9a0' });
      for (let k = -3; k <= 3; k++) {   // (shells on its top)
        const off = k * 2.2 + (rand() - 0.5), fwd = rand() - 0.5, r = ridge(off / 8.5), up = Math.sqrt(Math.max(0, 1 - (fwd / (2.6 * (0.35 + 0.65 * r))) ** 2));
        parts.push({ geo: new THREE.SphereGeometry(0.22, 6, 4), pos: [Q.x + Q.tz * off + Q.tx * fwd, fy + h * r * up + 0.02, Q.z - Q.tx * off + Q.tz * fwd], scale: [1, 0.45, 1], color: k % 2 ? '#ffd3a8' : '#f6f0e2' });
      }
"""),
("""  const barMesh = (() => {
    const parts = [];
""","""  const ridge = (u) => { const a = clamp((Math.abs(u) - 0.45) / 0.55, 0, 1); return 1 - a * a * (3 - 2 * a); };   // (1 along its middle, down to 0 at its ends)
  const barMesh = (() => {
    const parts = [];
"""),
])
s=open(B+'js/derby.js').read()
i=s.index("  let tierWarm = false;\n"); assert s.count("  let tierWarm = false;\n")==1
s=s.replace("  let tierWarm = false;\n","")
s=s.replace("  let cut = null;   // { t, run }\n","  let cut = null, tierWarm = false;   // { t, run }\n")
open(B+'js/derby.js','w').write(s)
ed('js/mend.js',[("""    end() { active = false; pip.classList.add('hidden'); on = false; ringGaps(); },
""","""    end() { active = false; pip.classList.add('hidden'); on = false; ringGaps(); },
    homeNow() { if (ch3.s.step !== 'mend' && !allAt('home')) plan('home', true); },   // (js/derby.js, under its fade: the day after supper)
"""),
("q('hollis', 'A broken piece set back in place will grow again, the way real reef keepers replant coral.')","told('hollis', q, 'A broken piece set back in place will grow again, the way real reef keepers replant coral.')"),
("'Hollis Quill <small>\"A broken piece set back in place will grow again.\"</small>'","'Hollis Quill <small>A broken piece set back in place will grow again.</small>'"),
("only the rule, and Hollis's planting)","only the rule)"),
])
