p='build/js/derby.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
rep("const GRID_LATS = [0.6, 3.7, 6.8];   // (the grid's three across, kept off the Wet Barn's roof by the pier)",
    "const GRID_LATS = [-1, 2.1, 5.2];   // (the grid's three across, kept off the Wet Barn's roof by the pier; ch3 part 8: and off the lane rope, 7 m out, and its buoys)")
rep("""  // the line: Ma Hattie's spot (treading water just outside the lane, by the arch's north post) and the grid behind it
  if (ok) {
    posAt(LEN - 3, 9.3, v1); sample(LEN - 3);""","""  // the line: Ma Hattie's spot (treading water just outside the lane, by the arch's north post) and the grid behind it
  const LINE_S = 4;   // ch3 part 8: (just past the arch, clear of its post and of the buoy by it: a stallion turned to her at the line has room)
  if (ok) {
    posAt(LINE_S, 9.4, v1); sample(LINE_S);""")
rep("""    posAt(LEN - 4, 4.6, v1);
    const yaw""","""    posAt(LINE_S - 1, 4.1, v1);   // ch3 part 8: (all of it inside the lane rope, clear of the arch's post and the buoys)
    const yaw""")
rep("me.prog = -4; me.s = wrapS(me.prog); me.lat = 4.6;","me.prog = LINE_S - 1; me.s = wrapS(me.prog); me.lat = 4.1;")
rep("if (called) { me.done = true; me.place = finCount + 1; me.time = 0; say('called', { place: me.place }); }",
"""if (called) {
      me.done = true; me.place = finCount + 1; me.time = 0; say('called', { place: me.place });
      // ch3 part 8: every rider gets a cheer, last place too, wherever the race is called
      S.cheer(); fx.spark?.(posAt(0, 0, v1).setY(1.5), 18, 0xffe27a, 4); const h = myH(); if (h) fx.spark?.(v1.set(h.pos.x, 1, h.pos.z), 14, 0xffe27a, 3);
      hud.toast('A cheer for you! <small>Every rider gets one, last place too</small>');
    }""")
open(p,'w').write(s)
