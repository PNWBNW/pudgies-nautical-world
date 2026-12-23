from ed import R
R('style.css','.t-shallows i { background: #8ff0ee; }','.t-shallows i { background: #8ff0ee; }') if 0 else None
s=open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/fix/before/style.css').read(); i=s.index(' .t-squid i { background: #ff8a5c; }'); ctx=s[i-40:i]; print(repr(ctx))
R('style.css',ctx,ctx+' .t-squid i { background: #ff8a5c; }')
F='js/fish.js'
R(F,"rarity: 'Rare', group: 6, groups: 2, quirk: 'flier'","rarity: 'Rare', group: 6, groups: 1, quirk: 'flier'")
R(F,"          if (sp.tier === 'L') continue;","          if (sp.quirk === 'flier') { rest[sp.id] = 40 + rng() * 40; continue; }   // (Rare: never there as you dive in, met a minute or so later)\n          if (sp.tier === 'L') continue;") if "          if (sp.tier === 'L') continue;" in open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/merged/build/js/fish.js').read() else print('populate by hand')
W='js/wvfish.js'
R(W,"g.funT = 2 + rng() * 6;","g.funT = 8 + rng() * 25;"); R(W,"g.funT = 7 + rng() * 8;","g.funT = 35 + rng() * 35;")
p='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/merged/build/style.css'; s=open(p).read().rstrip('\n')
s+="""
/* a phone on its side: "Replay chapter three" on two lines, and the sound button clear of the Waterville tab */
@media (max-height: 520px) and (orientation: landscape) { #jreplay .rch { display: none; } #jtools #sound { top: 4px; right: 6px; width: 36px; height: 36px; } }
@media (min-height: 521px) { #jreplay.armed { border-radius: 18px; } }
/* the derby on a phone held upright: its panel under the air bar */
@media (max-width: 560px) and (orientation: portrait) { body.ch3-race #ch3-race { top: calc(62px + var(--sat, 0px)); } body.ch3-race #ch3-back { top: calc(106px + var(--sat, 0px)); } }
body.ch3-race #air { width: auto; }
"""
open(p,'w').write(s)
