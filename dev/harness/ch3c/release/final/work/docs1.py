import re
D='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/repo/docs/'
def ed(f,reps):
    s=open(D+f).read()
    for a,b in reps:
        assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(D+f,'w').write(s)
ed('CHAPTER3.md',[
("Status: draft design, not built. Brainstormed by Joshua and his daughter, 2026-12-19; revised the same day with Joshua's answers and the chapter's life lesson.",
 "Status: **built**, 2026-12-23. Brainstormed by Joshua and his daughter, 2026-12-19; revised the same day with Joshua's answers and the chapter's life lesson. Where the game differs from the numbers and details below, or adds a word on screen, it is under **As built** at the end."),
("Anything this draft adds is marked *(proposed)*: numbers, rules, lines and art nobody has agreed to yet.","Anything the first draft added is marked *(proposed)*: numbers, rules, lines and art that nobody had agreed to then, and that the game now uses unless **As built** says otherwise."),
("5. **The harder derbies**: in chapter 3, or saved for later?\n","5. **The harder derbies**: built, on the derby board after the chapter. Keep them, or hold them back?\n"),
("4. **The hat on other maps**: always on, or a toggle (proposed: a toggle, on by default)?","4. **The hat on other maps**: built as a toggle, on by default. Keep it?"),
("Its crest","Its crest") if False else ("**Winning**: first across the arch wins the **blue ribbon**, pinned on your stallion's bridle, then kept in the satchel.","**Winning**: first across the arch wins the **blue ribbon**, pinned on your stallion's bridle. When the chapter ends it hangs on the gate of corral #1, as the ending card says, and the satchel keeps a picture of it."),
("(\"Not bad for a first ride. Let that stallion catch its breath, then again?\") and race again after a short rest card.","(\"Not bad for a first ride. Let that stallion catch its breath, then again?\") and race again after a short rest card. After the first loss she says only the second sentence."),
("| Needed? | Never; it's optional. Snails given (and Old Wanderer found) stay that way on Replay |","| Needed? | Never; it's optional. On Replay the snails, Old Wanderer, the tank and the saddle charm all start over (Decided 7); only the pearl-shell payment stays, so no snail is paid for twice |"),
("| **Blue ribbon** | Won in the Coral Derby | Kept |","| **Blue ribbon** | Won in the Coral Derby; on the bridle until the chapter ends | Kept in the satchel, and it hangs on corral #1's gate |"),
("The blue ribbon relic stays in the satchel (like the completed badge) |","The blue ribbon relic stays in the satchel (like the completed badge); the one on the gate comes back when the derby is won again |"),
("Each tier keeps your best time and place.","**How the harder two are tuned.** The riders' share is of \"yours\", a player's average speed over the race: 12.5 m/s in the Reef Cup, 14 m/s in the Tidal Crown (`ref` in `TIERS`, `js/derby.js`). Measured over 3 laps, a player who rides the rings and never gallops averages about 10, one who gallops every 8 seconds 12.7, one who gallops on every straight 14.4, and one who taps DASH at every pip 15.6. So the Reef Cup is close for a rider who gallops now and then, the Tidal Crown for one who gallops on every straight, and a rider who never gallops comes last in both. To make them easier, lower `ref`: about 10.3 and 12.7 would each be one step gentler.\n\nEach tier keeps your best time and place."),
("## Build plan *(proposed)*\nEach part's tests pass before the next starts.","## Build plan\nAll ten parts are built. Each part's tests passed before the next started."),
])
s=open(D+'CHAPTER3.md').read().rstrip('\n')
s+="""

---

# As built
What the game says and does that isn't written above. Every spoken line in the game is one from this page; what follows is narration, labels and help.

**Changes from the design**
- **The ribbon has one place at a time**: your stallion's bridle from the win until the chapter ends, then the gate of corral #1.
- **The snail-shell charm** is on the saddle once all 8 are found in this playthrough, and gone again after a replay until they are.
- **Anyone who offers TALK is at the surface.** Riders out training go under now and then; they offer it only when they are up.
- **Your stallion's name** is picked from suggestions that nobody else's animal has (Waffles, Peaches and Truffle among them).
- **A gallop** is 16 m/s, and a pip comes back every 3 s in a race.
- **Beside a snail**, while you hold still, the camera leans to one side so your own penguin doesn't hide it. It never moves while a card is open, and not at all with reduced motion.
- **Kite Skippers** go about in one group and leap now and then, so one is a nice surprise.
- **The Tidal Crown's night** is moonlit blue, with a warm pool of light round each lantern.
- **The font**, Fredoka, comes with the game (`vendor/`, with its licence); nothing is loaded from another site.

**On screen**
| Where | Words |
|---|---|
| Title | "Not affiliated with or endorsed by Pudgy Penguins or Pudgy World." The help: "Shift or E is the BUBBLE button: rings, talking, feeding and more." If the browser blocks saving, under the help: "This browser is not saving: your dive is only kept until you close or reload the page." |
| Taming, the first time | "Lean against each buck. Watch its head and tail.", then "Your right thumb leans: left, right, up and down." or "A, D, W and S lean, or the arrow keys." The first buck waits until the card is closed |
| Saddle and bridle | *Tom's saddle and bridle fit like they were made for it.* |
| Mending day | *A big swell has knocked loose the posts of corral #3. Broken coral pieces lie in the sand near the corral.* and *One gate needs new rope. Fetch a strand from the kelp by Saddle Key.* are told, not spoken |
| At the line, once | "Ma Hattie Marlow: Talk to her at the line to start the race." |
| The race | "Jinx Tanner turns back. Little Abe is caught in old fishing line"; "Fishing line. Into your satchel, for the bin at the pier"; for each rider home, "A cheer for (the rider)! Home under the arch"; for you, "A cheer for you! Home under the arch", or "A cheer for you! Every rider gets one, last place too"; "Everyone's riding home. Wait by the arch a moment" |
| Won | **The blue ribbon**: "First across the arch! The blue ribbon is pinned on your stallion's bridle." |
| Not won | Ma Hattie's line, then **A short rest**: "Your stallion catches its breath by the arch. Talk to Ma Hattie at the line to race again." |
| The ending card | "The Coral Derby", "Chapter three complete", Jinx's question, the paragraph above, your stallion, your best and the snails found, "Keep exploring" |
| The derby board | "Harder races with better riders. Ma Hattie checks every stallion at the line." Each race shows its laps and your best, or "Not ridden yet". Picked: "Talk to Ma Hattie at the line to start the race." On foot: "Saddle and bridle on; race the (name of the race)." |
| A harder race's result | "First across the arch!" or "2nd across the arch.", "Time 2:12.3", "A new best!", "Everyone's home." |
| Tip and '?' after the chapter | "The derby board: Harder races at the pier, with Ma Hattie"; "The derby board at the pier: the Reef Cup and the Tidal Crown." |
| Journal | Old Shellback's page says "How to tag it" and "Not met yet": it is never caught. The Headlamp's tips begin "Wear the Scuba Suit" |
| Replay three | "your treasures stay": the hat, saddle, bridle and ribbon do; the stallion, snails and races start over |
"""
open(D+'CHAPTER3.md','w').write(s)
ed('CHAPTER2.md',[
("Where the door is and what's behind it is not decided; that's chapter 3.","The door is chapter 3's (`CHAPTER3.md`, built 2026-12-23). The card now also says that Waterville is open, and has a **Main menu** button."),
("- What the key opens (chapter 3).","- Nothing: what the key opens is told in chapter 3 (`CHAPTER3.md`)."),
])
ed('INK.md',[
("With the ink off (localStorage `ink` = `0`, or `?ink=0`)","With the ink off (`?ink=0`, for that page load only; it isn't saved, and an old saved setting is cleared)"),
("(js/inkstyle.js; localStorage 'ink'='0' turns it off)","(js/inkstyle.js; ?ink=0 turns it off for one page load)"),
])
