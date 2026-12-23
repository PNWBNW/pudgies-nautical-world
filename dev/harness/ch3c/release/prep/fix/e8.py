from ed import R
R('js/sneak.js',"  function ring(h, camera) {\n","  const noteRing = (off, x, y, r) => { const s = api.ringSeen ||= {}; s.off = off; s.x = x; s.y = y; s.r = r; };   // (for tests)\n  function ring(h, camera) {\n")
S='js/ch3story.js'
R(S,"      case 'hattie': return step === 'derby' ? [q('hattie', LINES.supper)] : HELLO.map((t) => q('hattie', t));\n","""      case 'hattie': {   // (with a stallion of your own, "you'll have to catch your own" is behind you: she says one of her rules)
        const line = step === 'derby' ? LINES.supper : step === 'done' ? RULES[4] : step === 'rideback' || step === 'care' ? RULES[0] : null;
        return line ? [q('hattie', line)] : HELLO.map((t) => q('hattie', t));
      }
""")
R(S,"      case 'dusty': return [...(step","      case 'dusty': if (ch3.ranch?.stallion) return [q('dusty', RULES[1])];   // (nothing left to catch)\n        return [...(step")
R(S,"    let h = '';\n    if (step === 'arrive' && !has('hello'))","    if (step === 'tame') return `<span class=\"ch3-p\">${esc(goalText())}</span><span class=\"ch3-p\">${LEAN} ${leanWith()}</span>`;\n    let h = '';\n    if (step === 'arrive' && !has('hello'))")
R(S,"const CSS = `\nbody.map-waterville #quest.ch3","// how to lean while it bucks, and with what (the taming card, and '?' meanwhile)\nconst LEAN = 'Lean against each buck. Watch its head and tail.';\nconst leanWith = () => (matchMedia('(pointer: coarse)').matches ? 'Your right thumb leans: left, right, up and down.' : 'A, D, W and S lean, or the arrow keys.');\n\nconst CSS = `\nbody.map-waterville #quest.ch3")
R(S,"  function readBoard() {\n","""  // the first ride on a wild one: Dusty's word and how to lean (js/tame.js holds the bucks back while this is up)
  function tameCard() {
    if (has('tip-tame')) return false;
    remember('tip-tame');
    paged([{ title: PEOPLE.dusty, html: `<span class="ch3-p ch3-q">"${esc(LINES.tame)}"</span><span class="ch3-p">${LEAN} <b>${leanWith()}</b></span>` }], 'tame');
    return true;
  }
  function readBoard() {
""")
R(S,"tip, talkTo, readBoard,","tip, talkTo, tameCard, readBoard,")
T='js/tame.js'
R(T,"""    C.tip?.('tip-tame', '"It ain\\'t mad at you, it\\'s scared of you. Ride it out soft, and give it a grape when it settles." <small>Lean against each buck. Watch its head and tail.</small>');
""","""    // (on a card, and it only bobs there until the card is shut: a toast was gone before it could be read)
    if (C.parts.story?.tameCard?.()) T.reading = TUNE.READ;
""")
R(T,"        if (T.t >= TUNE.RISE) { T.yaw0 = T.pyaw; newBurst(); }","""        if (T.reading > 0) {
          T.reading -= dt; T.t = Math.min(T.t, TUNE.RISE - 0.5);
          if (T.reading <= 0 && C.parts.story?.kind === 'tame') C.parts.story.hide();
          if (C.parts.story?.kind !== 'tame') T.reading = 0;
        }
        if (T.t >= TUNE.RISE) { T.yaw0 = T.pyaw; newBurst(); }""")
R(T,"clamp(T.t / TUNE.RISE, 0, 1), s = u","clamp(T.t / (TUNE.RISE - 0.5), 0, 1), s = u")
R(T,"    RISE: 1.4,          // seconds to come up to the surface before the first buck\n","    RISE: 1.4,          // seconds to come up to the surface before the first buck\n    READ: 25,           // ... and at most this long more, the first time, while Dusty's card is up\n")
R(T,"    if (inp.b.pressed) C.act.press?.(P, inp);","    if (inp.b.pressed) { if (C.parts.story?.kind === 'tame') C.parts.story.hide(); else C.act.press?.(P, inp); }")
