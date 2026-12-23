p='build/js/derby.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
i=s.index("    if (called) {\n      me.done"); j=s.index("    clearMods();",i)
s=s[:i]+"    if (called) { me.done = true; me.place = finCount + 1; me.time = 0; say('called', { place: me.place }); }\n"+s[j:]
rep("raceT = 0, lastHomeT = -1, finCount = 0;","raceT = 0, lastHomeT = -1, cheerT = -1, finCount = 0;")
rep("finCount = 0; lastHomeT = -1;","finCount = 0; lastHomeT = -1; cheerT = -1;")
rep("""      if (!me.done && ((lastHomeT >= 0 && raceT - lastHomeT > TUNE.TIMEOUT) || raceT > TUNE.CAP)) endRace(true);""",
"""      if (!me.done && ((lastHomeT >= 0 && raceT - lastHomeT > TUNE.TIMEOUT) || raceT > TUNE.CAP)) {
        // ch3 part 8: every rider gets a cheer, last place too: called where you are, the cheer first, Ma Hattie's card after it
        if (cheerT < 0) {
          cheerT = raceT; S.cheer(); fx.spark?.(v1.set(P.pos.x, 1.2, P.pos.z), 18, 0xffe27a, 4);
          hud.toast('A cheer for you! <small>Every rider gets one, last place too</small>');
        } else if (raceT - cheerT > 2.2) endRace(true);
      }""")
rep("""      if (d < TUNE.HELP_R && !me.done) {""","""      // (ch3 part 8: or passing him anywhere inside the ropes: he waits toward the inside, so by the outer rope you are 11 m off)
      if ((d < TUNE.HELP_R || (me.d < 8 && Math.abs(me.prog - tangle.prog) < 5)) && !me.done) {""")
open(p,'w').write(s)
