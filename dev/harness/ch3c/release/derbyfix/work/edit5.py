p='build/js/derby.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
rep("""    if (r.easy) return k * TUNE.REF;                  // Abe, freed: no catching up
""","""    // ch3 part 8: the first derby: Sunny runs second up to the tangle, so riding back for Abe does cost her that place; Jinx
    // saves Thunderfoot for the last lap. Each has it back after it: their averages round the race, and when they are home, stay
    if (r.early && !ch3.s.derbyWon) k *= r.prog < LEN + TUNE.TANGLE_S ? 1 + r.early : 1 - r.early * (LEN + TUNE.TANGLE_S) / (LEN - TUNE.TANGLE_S);
    if (r.easy) return k * TUNE.REF;                  // Abe, freed: no catching up
""")
rep("lat: -1.5, acc: 9, lanes: true }","lat: -1.5, acc: 9, lanes: true, early: -0.018 }")
rep("lat: 0, acc: 5, rings: true }","lat: 0, acc: 5, rings: true, early: 0.015 }")
open(p,'w').write(s)
