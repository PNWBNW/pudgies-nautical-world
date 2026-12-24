# Chapter 3: Waterville and the Coral Derby

Status: **built**, 2026-12-23. Brainstormed by Joshua and his daughter, 2026-12-19; revised the same day with Joshua's answers and the chapter's life lesson. Where the game differs from the numbers and details below, or adds a word on screen, it is under **As built** at the end.

**How to read this.** What Joshua and his daughter decided is written plainly. Anything the first draft added is marked *(proposed)*: numbers, rules, lines and art that nobody had agreed to then, and that the game now uses unless **As built** says otherwise. Build detail is at the end, under **Build notes**.

## Decided
1. **The derby prize** is just a **blue ribbon**.
2. **Snail rewards are pearl shells**: the **purple shells** already on the sea floor of every map: the violet turban shells the code and the HUD call **pearl shells** (`js/reef.js`, the shell counter in `js/hud.js`, the game's one shell count `G.shells`). This page calls them pearl shells, as the game does. No new currency.
3. **Chapter 4's destination** is a coast inspired by the **Salish Sea**, home of the **dolphin surfers**, modelled on Pacific white-sided dolphins. Their community is inspired by the Coast Salish peoples and holds the **salmon** dear. (How to build that with care: `CHAPTER4_NOTES.md`, section 3.)
4. **The famous rider is the Shardbearer, PNW.X.**
5. **The names stay**: Ma Hattie Marlow, Dusty Reed, Hollis Quill, Pip and Tumble, Jinx Tanner and the racers, Marlow Island, Saddle Key, the Wet Barn, Whisper Weed.
6. **Joshua's daughter may draw a tide stallion.** Work goes ahead regardless; a drawing, if it comes, reshapes the model.
7. **Replay plays the original story again**, cutscenes and all, so someone new on the same device sees it as it was. On a chapter 3 replay the compass comes back to the satchel before the Blubber Bay cutscene, and the trade with Tom happens again. **A chapter 3 replay is a full reset**: you catch and tame a new stallion, and the snails, mending day and the derby all start over.
8. **The chapter carries a life lesson**, as children's books do (a point Joshua's mom raised): caring for animals, the land and the sea, and for each other. See **The heart of chapter 3**.
9. **Wild tide stallions come in different colours.** The herd out on the flats wears many bright coats at once, and the player goes after the one they like. The stallion you catch keeps its coat, in the stall, on rides and in the derby. No coat is harder to catch than another. After a replay the herd is mixed again.
10. **Penguins in the water swim; nobody stands on the sea floor** (Joshua). Every ranch penguin in the water is swimming or treading water, never standing on the sand. Anyone you can talk to waits for you **at the surface**, treading water with a gentle bob and turning to face you, so a snorkeller can always reach them; underwater helpers (in the Wet Barn, on mending day) hover and swim with flipper strokes, then rise to the surface to talk. Riders sit on their stallions as before. Only the swimming is built, so nobody stands on a pier, porch or island in play.
11. **The penguins are slimmer, and still pudgy** (Joshua, picking from three weights side by side). Every penguin in play, the player and the ranch folk alike, looks about 10% narrower at the same height, which is about a fifth less body volume than the first egg. Still one smooth egg with no neck, a round belly and a big face. The painted cutscenes stay as they are.
12. **Lots of life in Waterville** (Joshua): lots of fish, lots of small details, and two new kinds of fish for this map *(proposed: a flying fish that leaps and glides over the surface, and a butterflyfish that goes about in pairs)*, each with its own journal page.
13. **Squid ink is a few blobs, never a blackout** (Joshua's daughter, for every map): when a squid inks you, a couple of ink blobs splat over part of the screen, slide and fade. The whole screen used to go dark, which looked like something had gone wrong with the computer instead of something in the game.

## Open questions
1. **The lesson's exact wording**: Joshua is leaning toward caring for land, sea and animals and valuing different communities, but hasn't settled it. This draft shows it and never states it as a moral.
2. **The building in Blubber Bay**: the Lamp House under the harbour lamp *(proposed)*, or something else?
3. **The stallion**: named from suggestions (nothing typed is stored)? One stallion per player, and a replay starts you over with a new one.
4. **The hat on other maps**: built as a toggle, on by default. Keep it?
5. **The harder derbies**: built, on the derby board after the chapter. Keep them, or hold them back?
6. **What Pudgy World builds on land** and how their part hands over to ours (`CHAPTER3_LANDSIDE.md`); should our cutscene match their art once they have it?
7. **Chapter 4's coast and people**: their names are Joshua and his daughter's to choose, after the cultural advice described in `CHAPTER4_NOTES.md`, section 3.

## In one minute
Chapter 2 ends with the Shardbearer's key: "Somewhere back on shore, a door has been waiting for it." Chapter 3 finds that door.

- **On land, in Blubber Bay** (back at the Berg, where Old Brinewick lives): the key opens a door; inside is **the Shardbearer's (PNW.X's) cowboy hat** with a note to himself; you trade **Tom Finley** the brass compass for a **seahorse saddle and bridle**. We hope the Pudgy World team builds this on land (`CHAPTER3_LANDSIDE.md`). In our game it plays as an illustrated **still-picture cutscene**, so the chapter works end to end now.
- **In the water, at Waterville**, a new warm, shallow map and the cowboy penguins' ranch town: catch and gently tame a wild **tide stallion**, look after it, help the ranch, then race it in the **Coral Derby** for a blue ribbon.

As in chapter 2, the game is in beta: only the swimming is built; anything on shore is a card or a cutscene.

## The heart of chapter 3
Chapters 1 and 2 are about wonder and play: echoes, shards, playful pups. Chapter 3 is where the player first notices that the fun rests on **care**. The cowboys of Waterville love a race, but what makes them good cowboys is how they treat their animals and each other.

**What the player should come away feeling** *(proposed)*: a good rider looks after the animal first; you earn an animal's trust, you don't force it; take some, leave some; everybody helps; win fair, lose kind.

**How it's shown, never told**
- **Through the rules of play.** A stallion you look after goes faster; a tired one slows down. Sneaking up slowly and staying calm is how you tame one. Grapes grow back because you only take the ripe ones.
- **Through the cowboys.** They tease and swagger, but every one of them feeds their stallion before supper. Their culture is shown with affection: hard work, hospitality, a handshake deal, a tip of the hat. They are never the joke.
- **Through small choices.** Stopping in the derby to help a tangled rider, leaving a mother snail where she lives. The game never scolds a choice; the world just quietly answers it.
- **Through the Shardbearer.** The note in his hat ("Don't forget this time") and Jinx's story in chapter 4 hint that PNW.X, the greatest rider of all, came to think there was more to life than ribbons.

**Ma Hattie's ranch rules** *(proposed wording)*: painted on a board at the pier, read only if you tap it. Each one is a mechanic in this chapter.

> 1. Critters eat before cowpokes do.
> 2. Gentle hands, quiet voice.
> 3. Take some, leave some.
> 4. Everybody helps, everybody eats.
> 5. Win fair, lose kind.

**Across the chapters** *(proposed)*: chapter 3 cares for animals and neighbours; chapter 4 widens it to the sea itself, through the dolphin surfers and the salmon; later chapters let the player discover, at their own pace, that life is more than games and catching fish. The fun never stops; it just starts to mean something.

## The beats
| # | Beat | Plays as |
|---|---|---|
| 0 | Blubber Bay: the door, the hat, the note, Tom, the trade | Still-picture cutscene |
| 1 | Arrive at Waterville, explore, meet the cowboys | Free swim, talk |
| 2 | The Coral Derby is coming: catch your own stallion | Talk card |
| 3 | Find sea grapes (take some, leave some) | Swim and pick |
| 4 | Drop grapes by tall seaweed, wait, sneak, dash, jump on | Sneak and catch |
| 5 | Stay calm while it bucks until it trusts you | Taming |
| 6 | Ride it back; feed, brush and bed it down in the Wet Barn | Riding, care |
| 7 | Mending day: the ranch fixes corral #3 together | Swim and place |
| 8 | Saddle and bridle on; race the Coral Derby | Racing |
| 9 | Win the blue ribbon. A rival looks hard at your hat | Card; chapter ends |
| side | Sea snails for the ranch kids, and how to keep them | Find, bring, care |
| ch4 | "I've seen that hat before" | Cutscene at the start of chapter 4 |

## 0. Blubber Bay (cutscene)
Back at the Berg, in **Blubber Bay**, the player finds the building the key opens. Inside is **the Shardbearer's cowboy hat**, with a note tucked in it: a reminder PNW.X wrote to *himself*, long ago, to trade **Tom Finley** the compass. The brass compass from chapter 2 was always meant for Tom. The player is finishing the Shardbearer's own unfinished errand.

**Tom Finley**, the old cowboy, also lives in Blubber Bay (from Joshua's daughter's drawing: gold tooth, eye patch, cowboy boots, big hat). You trade Tom the compass for a **seahorse saddle and bridle**, and hear of **Waterville**, where cowboy penguins ride the warm water and rolling shores on their seahorses. From here on you wear the hat.

**Which door** *(proposed)*: Brinewick's chapter 2 story ends "And they hung out the glass that holds a sun, and I followed its light to the door." The door is under the old harbour lamp: the **Lamp House**, the only door in town with the Shardbearer's mark over it, the same mark as on the key. No new riddle needed.

The full shot list is under **The cutscenes**.

## 1. Arriving at Waterville
The cutscene ends with you sliding into warm water at the **south-west reef edge**, about 120 m from the islands. The windmill is on the horizon, so a little exploring finds the ranches.

On the surface sit a couple of small islands where penguins built **ranches**. Cowboy penguins ride **tide stallions** at the surface and underwater. Tamed ones live in **coral corrals** in shallow water, with an **underwater stable**, the Wet Barn. The map has its own fish to catch and journal, like every map.

**Riders out training** *(proposed)*: 2 or 3 riders (Sunny, Rosa, Little Abe) loop the lagoon on set paths, some at the surface, some underwater. Tap one's speech mark and the rider reins in alongside you while the card is open. Now and then a rider stops at a corral to scratch a stallion's crest or top up its feed: the care is everywhere before anyone mentions it.

### Talking
- A cowboy within 6 m shows a **speech mark**: a button pinned over their hat. Tap it, or click it on desktop ("click on them", as asked).
- While a cowboy is in range, the **BUBBLE** button reads **TALK**, so it works one-handed; **E** works on a keyboard.
- Taps on the 3D view stay with the sticks. Talking never moves the camera or the penguin.
- The card is chapter 2's paged card. The penguin hovers while it's open.
- No card opens untapped, except Ma Hattie's first hello (beat 2).

## 2. The Coral Derby is coming up
Near Marlow Ranch's pier the first time, **Ma Hattie Marlow** waves you over (shown once; wording *(proposed)*):

> "Tom Finley sent you? Then any friend of Tom's gets a seat at my table."
>
> "Well, look what the tide dragged in. Nice hat, stranger. Derby's coming up, the Coral Derby, biggest race on the warm water. You've got the saddle for it, I see. Trouble is, a saddle needs a seahorse under it, and ours are spoken for. You'll have to catch your own."
>
> "Wild tide stallions graze the shallows west of here. Skittish as a sneeze, and who can blame 'em. Treat 'em gentle. Dusty down at the Wet Barn can tell you what they can't resist."

**Dusty Reed**, at the Wet Barn:

> "Sea grapes. Little green bubbles that grow on the rocks out on the flats. Sweet and tangy, and a wild stallion'll cross the whole lagoon for a mouthful. Pick the plump ones and leave the little ones to grow. Drop three bunches by the tall weed, then hide in it and wait. Move slow as a sunbeam. You scare 'em, they're gone, and you can't hardly blame 'em."

The **?** button keeps the current goal, as in chapters 1 and 2 *(proposed text, e.g. "Find sea grapes on the flats.", "Drop grapes by tall seaweed and hide.", "Ride your stallion back to the Wet Barn.")*.

## 3. Sea grapes
A real seaweed: clusters of small, shiny green bubbles. In Waterville they grow on rocks on the **grape flats** (2 to 5 m). The stallions love them as a sweet, tangy snack. The ranch tends the flats like a garden, the first hint of farming done right.

| *(all proposed)* | |
|---|---|
| Picking | Swim within 1.2 m of a **ripe** (plump, bright) cluster: "+1 sea grapes". No button |
| Take some, leave some | Each flat keeps a few **pale, unripe** clusters that can't be picked. A ripe cluster picked turns pale and ripens again after **90 s**, so you never run out |
| Carry | Up to **6** bunches |
| Supply | About 24 clusters on 3 flats, about 18 ripe at a time |
| HUD | A grape pip with a count by the air bar while carrying any |

## 4. Sneak and catch
Joshua and his daughter's rules: drop the grapes near a patch of tall seaweed in a shallow area, wait, move **really slowly** through the seaweed to get close unseen, and **dash to jump on**. Too fast, or close while not hidden by seaweed, and it spooks away.

**The patches** *(proposed)*: three patches of **Whisper Weed**, about 18 x 12 m, in 3 to 5 m of water. The fronds reach the surface, so a snorkeller can sneak along the surface band, breathing, inside the canopy.

**Dropping** *(proposed)*
- **DROP** shows on the BUBBLE button only while you're inside a patch, or within 2 m of its edge, with grapes in the satchel. Each tap drops one bunch.
- The grapes settle on the patch's nearest **grazing lip**: a strip at the fringe where dense weed (density 0.5 or more) comes within 2.5 m of the pile.
- The stallion grazes with its tail to the open water.
- **2 or more** bunches make a **bait pile**; one isn't enough. Dusty and the first tip suggest 3.

**The wait** *(proposed)*: a wild stallion arrives **6 to 12 s** later from open water (a shimmer first, then the silhouette). It grazes **10 s per bunch** and stays until the pile is eaten. Every 3 to 5 s it lifts its head for 1 s to look round: those glances are when it can see you.

**Sneaking** *(proposed)*
- Inside a patch while a pile is down, the left stick's inner **60%** is **sneak** (0 to 1.2 m/s), with a little give so you don't flicker in and out of it.
- Normal swimming needs the thumb pushed past 85%.
- A faint ripple ring round the stick shows the sneak zone.
- Keyboard: hold **C** to sneak.
- The penguin's pose shows it: flippers tucked, low and careful.

**Hidden or seen** *(proposed numbers)*

| Test | Rule |
|---|---|
| Hidden | Inside a patch where frond density is 0.5 or more, not above the canopy (the surface band counts as inside) |
| Slow | Under 1.2 m/s |
| Seen | Not hidden: noticed within 10 m, or 14 m while its head is up |
| Heard | Hidden but not slow: fronds rustle; noticed within 7 m |
| Unnoticed | Hidden and slow: never noticed, right up to touching |
| Always noticed | A missed dash, or a bubble ring, within 8 m |

**Alarm** *(proposed)*: noticing fills an alarm, shown only on the stallion (ears flick, crest fin flares, it stops chewing and turns). Seen fills it at 0.8/s, heard at 0.5/s; it drains at 0.25/s once you're unnoticed. At full it **bolts** to open water. Grapes you didn't drop stay yours; the pile stays **20 s** for the next stallion, so a retry is just a wait.

**The jump** *(proposed)*: within **3.5 m** the lock ring (the one fish get) settles on it, and **DASH** throws you onto its back. Dashing from further is a miss. Dashing mid-glance still lands, but taming starts off balance.

**Tips** *(proposed)*: first time in a patch with a pile down: "Sneak: push the left thumb just a little." First spook: "Too fast! Stay in the thick weed and sneak."

## 5. Taming
Inspired by breaking a wild horse in open-world westerns, but our own mechanic, and the Waterville way: **you don't break a tide stallion, you make a friend of it.** A wild stallion bucks because it's **scared**. The rider's job is to stay calm and steady until the fear runs out and trust comes in. No spurs, no whip, no shouting.

Dusty's tip before the first try *(proposed)*: "It ain't mad at you, it's scared of you. Ride it out soft, and give it a grape when it settles."

**Bucks** *(proposed)*: each has a short **tell** drawn on the stallion's body (0.6 s on the first one), so you watch the animal, not a meter.

| Buck | Tell | Lean |
|---|---|---|
| Twist left | Head and tail curl left | **Right** |
| Twist right | Head and tail curl right | **Left** |
| Breach | Tail coils, body drops | **Forward** |
| Dive | Snout tips down, fins flare | **Back** |

**Leaning**: right thumb (left, right, forward = up, back = down), or A/D/W/S or the arrow keys. The camera is fixed while taming, so the right thumb only leans.

**Calm and trust** *(proposed)*
- A thin arc over the rider shows a needle: how calm you're staying. A lean in time keeps it central; late or wrong kicks it out; doing nothing lets it drift. At an edge for 0.5 s, you slide off.
- A **trust ring** round the arc. Bucks come in bursts of 4 to 6; each burst ridden out calmly fills a third. Three = tamed (about 25 to 35 s).
- The stallion shows it too: wide eyes and a flared crest early on, softer eyes and a lowered crest as trust fills, and the bursts get gentler.
- Between bursts there's a 3 s **breather**: BUBBLE reads **FEED**; offering a grape from your flipper adds 10% trust.

**Slid off** *(proposed)*: you tumble off, and the stallion swims to another patch (a trail of stirred sand shows where). It wasn't ready yet; half its trust is kept. Drop a new pile there to try again. Nothing is lost but grapes and time, and no card ever calls it a failure.

**Gentle first stallion** *(proposed)*: 0.6 s windows, mostly twists, never the same buck twice in a row.

**Air**: bucking stays in the top 3 m with the rider's head mostly out; a dive buck lasts at most 2 s. The snorkel's 30 s is never in danger.

**Tamed.** The stallion nuzzles you. Pick a name from three suggestions *(proposed: "Sunpatch", "Pickle", "Marble" and similar; nothing typed, so nothing typed is stored)*. Coat colour: one of four, at random.

## 6. Riding back, and looking after your stallion
Ride bareback to Marlow Ranch. No waypoint, as in earlier chapters; the windmill is visible from anywhere on the surface.

| Riding *(proposed)* | |
|---|---|
| Left thumb | Speed: cruises at **9 m/s** (swimming is 6.5) |
| Right thumb | Steer |
| DASH | **Gallop burst**: 14 m/s for 1.2 s; three horseshoe pips, one back every 4 s |
| Jump | At the surface, gallop into a wave crest or sandbar lip and leap |
| Dive | Tilt the view down; the rider holds on and air ticks as when swimming |
| Get off | Tap the stallion icon on the outfit button |

**The Wet Barn** *(proposed)*: Dusty meets you at the stall and shows you the evening routine, once, as three quick jobs at the stall. Rule 1: critters eat before cowpokes do.
- **Feed**: a bunch of grapes from your satchel, or sea-lettuce hay from the barn's rack (always free, so nobody's stuck).
- **Brush**: hold BUBBLE (reads **BRUSH**) for 2 s; the scales sparkle and the stallion leans into it.
- **Fresh bedding**: tap the stall's old seagrass bed; it swaps for a fresh green one.

Then Ma Hattie puts the stallion in **corral #1** to rest, and you put on the **saddle and bridle** (a short card with two pictures, no fitting game).

**Stallion care** *(proposed; kept small)*: your stallion has **energy** (0 to 1), shown only on the stallion, like the alarm: a perky crest and a curled, bouncy tail when fresh; a droopy crest and slow fins when tired.
- Riding uses it slowly (about 0.1 a minute), each gallop burst 0.02, each race about 0.35.
- **Tired** (under 0.4): cruise and gallop top out at 90%, and the pips come back every 6 s. Riders who pass say so kindly ("Your stallion looks plumb tuckered").
- **Worn out** (under 0.15): the stallion slows to a walk and won't gallop; you hop off, and a card suggests the Wet Barn.
- **Care** fills it back: the three jobs give +0.25 each (once per rest), and a stallion left in its corral recovers 0.1 a minute while you swim. Every new dive starts it fresh, as after a night's sleep.
- Nothing is lost by neglect but speed. The lesson is in the numbers: the cared-for stallion wins.

## 7. Mending day
*(all proposed)* The evening before the derby, a big swell has knocked loose the posts of **corral #3**: branching coral that grew into a ring. The whole ranch turns out, Jinx Tanner too (grumbling, then working hardest). Rule 4: everybody helps, everybody eats.

- **The job**: broken coral pieces lie in the sand near the corral. Pick one up (swim within 1.2 m) and set it on a glowing spot on the ring (BUBBLE reads **PLANT**). Five pieces. Hollis explains that a broken piece set back in place will grow again, the way real reef keepers replant coral.
- **Kelp rope**: one gate needs new rope; fetch a strand from the kelp by Saddle Key and hand it to Sunny.
- The riders work alongside you with small idle animations (Little Abe drops a piece twice). About 2 minutes in all.
- **Supper on the pier**: a card of everyone at the long table under lanterns, the stallions munching at the rail below. Ma Hattie: "Derby's tomorrow. Tonight, we're just neighbours."

Mending day is a beat of the story (the derby opens after it) but can't be failed and has no timer.

## 8. The Coral Derby
**Feel**: shallow water, the stallion always underwater, the rider above it, a mostly top-down camera, and a light kart-racer vibe, our own version.

**Before the start** *(proposed)*: Ma Hattie checks every stallion at the line, yours included, and won't start a tired one ("Not on a tired horse, partner. Go rest that stallion a spell."). The first derby always starts fresh: the Wet Barn beat comes right before it.

**The course** *(proposed)*: a 700 m loop round Saddle Key in 2 to 4 m of water, **2 laps** (2 to 2.5 minutes), starting and finishing under a driftwood arch at Marlow Ranch's pier. Buoys and coral heads mark it. Off the course is open, but shallower (slower) or deeper (no boosts). Leaving the course for more than 3 s, or riding the wrong way, shows a gentle arrow back.

| Feature *(all proposed)* | What it does |
|---|---|
| Current rings | Rope-and-float hoops: +4 m/s for 1 s. Chains of 3 on the straights |
| Kelp shortcuts | Two narrow lanes: save 2 to 3 s centred; brushing the stalks slows you to 60% for 0.8 s |
| Sandbar jumps | Three sandbars: gallop over the lip and leap; ride into the side and stall 1 s |
| Jellyfish | Two stretches. A bump is a 1 s wobble. They don't use the game's `sting()` (the 5 s stun) |
| Grape crates | Ride through one to hold **one** item |

**Items** *(proposed)*: in a race, the **BUBBLE** button is the item button: it shows what you hold, and a tap uses it. DASH stays the gallop.
- **Sea grapes**: your stallion gobbles them and surges (+5 m/s for 2 s).
- **Bubble wall**: dropped behind you; a rider who hits it wobbles 1 s.
- **Clam whistle**: riders within 15 m ahead glance back for 0.7 s. Never stuns.

Nothing throws a rider off or knocks anyone out: friendly and readable for kids.

**Camera** *(proposed)*: about 12 m up and 8 m back, 55 degrees down, leaning into turns, higher on straights. A strip of tiny portraits along the top shows the order.

**The riders** *(stallions and styles proposed)*

| Rider | Stallion | Style |
|---|---|---|
| **Jinx Tanner** (the rival) | Thunderfoot | Quick off the line, takes every shortcut; mentions the hat |
| **Sunny Marlow** (Ma's daughter) | Biscuit | Steady, never misses a ring |
| **Barnaby Gale** | Old Molasses | Slow start, strong finish |
| **Rosa Driftwood** | Comet | Loves items, drops bubble walls |
| **Little Abe Sprocket** | Pebblefin | Youngest; wobbly, cheerful, often last |

**The tangle (win fair, lose kind)** *(proposed)*: on lap 2 of the first derby, Little Abe's Pebblefin gets caught in a loop of **old fishing line** drifting by the north kelp. As you pass within 10 m, BUBBLE reads **HELP**. Tap it: 2 s to free Pebblefin, and you stuff the line in your satchel for the bin at the pier (nobody wants that in the sea). Abe's whoop follows you down the straight.
- Helping is a choice. Nothing scolds you for riding on; then Sunny circles back and frees Abe instead.
- Helping costs about 3 s, and the first derby still goes to a decent player who helps (see below).
- Jinx sees it either way, and it matters later (beat 9).

**Fair but friendly** *(proposed)*
- Riders' base speeds are their **average** speeds round the lap, shortcuts and rings counted in: 86 to 92% of yours in the first derby. Jinx's 92% already includes the kelp lines.
- More than 25 m behind you, a rider gains up to 6%; more than 25 m ahead, loses up to 8%.
- First derby only: within 30 m of the leader in the last 150 m, the leader's stallion tires a little.
- A **decent** player (full stick, half the rings or more, no more than 3 kelp brushes, no items, a fresh stallion, with or without stopping to help) always wins the first derby, as Joshua wants.
- Finish 2nd or lower: a kind card from Ma Hattie ("Not bad for a first ride. Let that stallion catch its breath, then again?") and race again after a short rest card. After the first loss she says only the second sentence.

**Winning**: first across the arch wins the **blue ribbon**, pinned on your stallion's bridle. When the chapter ends it hangs on the gate of corral #1, as the ending card says, and the satchel keeps a picture of it. No shells, no prize money: the ribbon is the prize. Every rider gets a cheer at the arch, last place too.

**Harder derbies later** *(proposed)*: after the chapter, a derby board at the pier offers harder races with better riders (tiers under Build notes). Each still checks your stallion is rested first.

## 9. After the race
Jinx Tanner rides over, squints at your hat, and goes quiet. If you stopped for Little Abe *(proposed)*:

> "You stopped. Middle of the derby, you stopped for Abe." A long pause. "Huh. Good ride, partner." Jinx tips back that black hat. "Say... where'd you get that hat?"

If you rode on, Jinx says the same about Sunny ("Sunny went back for Abe. Cost her second place. Didn't even blink.") and then asks about the hat. Either way, Jinx has seen what this ranch values, and in the harder derbies *(proposed)* Jinx is the first to turn back when a rider gets tangled.

That's all chapter 3 shows. **The rest is told at the start of chapter 4**, before play, as a still-picture cutscene (Joshua's call). Chapter 3's ending card *(proposed)*:

> The blue ribbon hangs on the gate of corral #1, but nobody's looking at it much. Your stallion is asleep, full of sea grapes. Pip and Tumble are saying goodnight to every snail by name. Little Abe is telling anyone who'll listen about the derby, mostly the part about the fishing line. Out past the sunset, something leaps from the waves. The Shardbearer's hat sits a little crooked on your head. Jinx Tanner is still staring at it. That's chapter four.

## Side quest: sea snails
During free swim, **Hollis Quill** on Saddle Key mentions keeping **sea snails as pets**, and two ranch kids, **Pip** and **Tumble**, have been asking for one. For each sea snail you bring, Hollis gives you **pearl shells**. The real quest is that the kids learn to keep them well, and so do you.

> "Kids keep asking for a pet sea snail. Can't say I blame 'em, they're good company and they never talk back. But a pet ain't a toy. Bring one by, and we'll learn 'em how to keep it right."

**Keeping a snail right** *(proposed)*: the tank on Hollis's porch rail is the lesson, shown in pictures on the giving card and in the kids' chatter:
- **The right home**: sand, a flat rock, a sprig of sea lettuce, clean water changed every day (Pip does it, proudly, in the morning idle).
- **The right food**: the green that grows on the glass and the sea lettuce; "No sea grapes, those are for the stallions!"
- **Gentle hands**: you never pull a snail off a rock. In the water, **picking one up means holding still beside it for 1.5 s** until it lets go on its own (a little curl animation). Swimming off cancels it; nothing is hurt.

| *(proposed)* | |
|---|---|
| Finding | 8 snails, each a small coloured shell with a curious face: on rocks, under ledges, in tide pools, one in the Wet Barn. Hold still within 1.2 m to pick one up; a snail pip shows while carrying |
| Giving | Talk to Hollis while carrying; the kids name each one ("Gumdrop", "Captain", "Sir Slime") |
| Old Wanderer | One of the 8 is a big, old snail in the snail pools with tiny babies on the rocks round her. She **can't be picked up**: hold still beside her and she stays put, her babies curl round her, and BUBBLE reads **LEAVE HER**. Pip or Tumble (whoever is nearest, or on the next card) pipes up: "That one's a mama, she lives here!" She counts as found (one of the 8) |
| Reward | **5 pearl shells** per snail brought, the same purple shells as on the sea floor. Old Wanderer pays 5 for **finding** her, not for carrying her. After all 8 are found, Pip and Tumble give you one of Gumdrop's babies: it lives in the tank with a little name tag (the player picks the name from suggestions), the kids look after it, and it waves an eyestalk from the tank when you swim past. For the saddle, Pip carves you a snail-shell charm |
| At the ranch | The 7 kept snails live in the tank (visible from the water); colourful sea slugs graze on the corral posts |
| Needed? | Never; it's optional. On Replay the snails, Old Wanderer, the tank and the saddle charm all start over (Decided 7); only the pearl-shell payment stays, so no snail is paid for twice |

Tumble *(proposed)*, at the end, looking out at the snail pools: "Is the mama lonely out there?" Hollis: "Nope. She's home."

## The cutscenes
A new small part, **stills** *(proposed; `js/stills.js`)*, for chapter 3's opening and chapter 4's (and anything later on land). Illustrated **panels** in the game's ink style (thin dark outlines, flat fills, hard-banded shading), with light animation:

- **Pan and zoom**: slow push-ins and drifts.
- **Parallax**: 2 to 4 flat layers per panel moving at different rates.
- **Idle motion**: characters breathe and sway, brims flap, water lines shimmer.
- **Wipes**: ink brush, iris, page turn.
- **Speech bubbles** pop in one at a time with a small bounce; captions along the bottom.
- **Tap** to advance; **Skip** top-right (after the first viewing). Reduced motion gets gentle fades only.
- **Art**: original SVG, sized for a phone held sideways; 12 to 16 panels each, under 400 KB *(proposed)*.
- Re-watchable from a **Stories** page in the journal *(proposed)*.

### Chapter 3 opening: Blubber Bay
All wording *(proposed)* around the canon events.

| # | Picture and motion | Words |
|---|---|---|
| 1 | The Berg at dusk, Blubber Bay harbour, lamps coming on. Slow pan, parallax ice and boats, snow | *Back at the Berg, the Shardbearer's key is heavy in your satchel.* |
| 2 | Brinewick on his porch, pointing his pipe at the harbour lamp. Push in, lamp glow pulses | Brinewick: "Glass that holds a sun... You followed his story this far. Follow its light." |
| 3 | A lane, the Lamp House door, the mark carved over it. Zoom to the mark, then to the key (same mark) | *The same mark.* |
| 4 | Key in the lock. It turns; a thunk, dust puffs | *Click.* |
| 5 | A dusty room, a stripe of light, a hat on a peg. Iris open, dust motes | *Nobody has been in here for a very long time.* |
| 6 | The hat: big, battered, a band of tiny shells. Slow zoom, brim sways | *The Shardbearer's hat.* |
| 7 | A folded note in the hatband slides out and unfolds | — |
| 8 | The note, in PNW.X's hand, writing itself in | "*Note to self: trade Tom Finley the compass. Don't forget this time. — X*" |
| 9 | You, the hat in one flipper, the compass in the other; the needle trembles | *He never got round to it. You can.* |
| 10 | Tom Finley outside the general store, boots up on a barrel. Wipe in; boot taps; gold tooth glints | Tom: "Well, I'll be. That's X's hat. And that, if my one good eye don't lie, is my compass." |
| 11 | Tom turning the compass over; the needle swings and settles | Tom: "He promised me this a long, long time back. Always said he'd bring it round. Looks like you finished his chore for him." |
| 12 | Tom hauls a seahorse saddle and bridle off the wall; it swings, a sparkle | Tom: "A deal's a deal. Can't ride where you're goin' without these. Treat that critter kind, now." |
| 13 | The trade, split panel sliding together. **The game grants and saves here** | *Compass traded. Saddle and bridle received.* |
| 14 | Tom points out to sea, sunset behind. Pan along Tom's flipper, waves roll | Tom: "Head for warm water. There's a place called Waterville, where folks ride the rolling shores on seahorses. Tell 'em Tom sent you." |
| 15 | You put the hat on. Pop-zoom, bounce, a glint | *It's a little big. It'll do.* |
| 16 | You dive off the pier; wipe down into the water | — (play starts at Waterville) |

**What changes hands, and when**
- At **panel 13** the hat, saddle and bridle are granted and `ch3.traded` is set, and the game saves. Closing the page before then means nothing changed.
- `ch3.seenOpening` is set at the last panel (so it plays again on Replay).
- **Skip** (after the first viewing, Replay included) jumps to panel 13's grant.
- The compass leaves the satchel (shown greyed: "Traded to Tom Finley"); the key stays as a keepsake.

### Chapter 4 opening: "I've seen that hat before"
Chapter 4's opening cutscene is in `CHAPTER4_NOTES.md`, section 1 (one version only; the Shardbearer's mark burned into the saddle on the old poster is there too).

**The coast and its people** (decided direction; names open): a coast inspired by the Salish Sea, home of the dolphin surfers and *(proposed)* the penguin families who live there with them. Who they are, and how to build them with care, is in `CHAPTER4_NOTES.md`, sections 2 and 3. In short: before chapter 4's names, setting or art are fixed, ask a Coast Salish nation's cultural or education department (on the US or Canadian side, near Joshua), or an educator they recommend; pay for their time and credit them as they wish. If no one is available, or they say no, keep the salmon and sea-care story but make the community fully fictional, with no stated link to Coast Salish peoples. Until then, "Salish" stays out of all in-game text and promotion.

## The Waterville map
**Feel** *(proposed)*: warm, bright, shallow. Turquoise water, golden sand, pink, orange and lilac coral, sea grass, sun dapples, rolling swells, two small islands with ranch buildings, a windmill, fences and palms, and a low golden late-afternoon sun: a western look without a desert. A warm counterpart to the Rime Coast.

**Size and depth** *(proposed)*: about 360 x 360 m. Mostly 2 to 8 m; the derby lagoon 2 to 4 m; the edge drops to 18 m, and the **Blue Dip** reaches 24 m for scuba and fishing. Nothing in the story is deeper than 6 m.

**Sketch** *(proposed; north up)*

```
   blue edge 15-18 m       Blue Dip 24 m (o)
 [Weed A]  ** Flats A
 (o) Weed spring    . . derby . .   [Weed C]
 ** Flats B        .  SADDLE KEY .  ** Flats C
                   .  kelp, bars .
 [Weed B]           . . . arch . .
        MARLOW ISLAND: town, windmill
        pier + rules board, Wet Barn (6 m, air pocket)
        corral #1        corral #3 (mending day)
 @ snail pools (Old Wanderer)   @
 YOU ARRIVE: SW reef edge, ~120 m out

 ** grapes  [Weed] tall seaweed
 (o) air stop  @ snails
```

| Place | What's there |
|---|---|
| **Marlow Island** | Waterville town: boardwalk, general store, windmill, Marlow Ranch, the long pier with Ma Hattie's rules board and the bin |
| **The Wet Barn** | The underwater stable under the pier at 6 m, with an air pocket under its roof, stalls, the sea-lettuce hay rack and brushes |
| **Saddle Key** | The small ranch island mid-lagoon; Hollis's porch and the snail tank, corral #2; the derby loops round it |
| **Coral corrals** | Three rings of branching coral, 4 to 6 m, kelp-rope gates, 3 to 5 tamed stallions each *(proposed)* |
| **Whisper Weed** A, B, C | The seaweed patches, 3 to 5 m, fronds to the surface |
| **Grape flats** A, B, C | Rocky flats near the patches, 2 to 5 m, tended like a garden |
| **Air stops** | Weed spring, Dip spring, the Wet Barn's air pocket: for comfort and fishing; the story needs none |

**Zones** *(proposed)*: Sunny shallows (0 m), Ranch reef (6 m), Blue edge (15 m).

**Surface**: a Waterville sky (golden horizon, high blue zenith, low warm sun) and the two islands drawn low-poly above the water.

**Creatures** *(proposed)*: 8 warm-water kinds in a Waterville journal section, plus squid for bait: sergeant majors, parrotfish, pufferfish, a lemon shark (big fish, 3 dashes), a sea turtle (tag only: a new mechanic, see Build notes), boxfish, needlefish, a spotted ray. Stallions and snails aren't fish and aren't caught for points.

**Pearl shells**: scattered as on every map (the purple turban shells), mostly shallow here, with Waterville's own saved list.

## Characters
All original. Tom's look is from Joshua's daughter's drawing; other looks and lines are *(proposed)*.

| Who | Where | Look and role |
|---|---|---|
| **Tom Finley** | Blubber Bay | Old cowboy: gold tooth, eye patch, boots, big hat. Trades the saddle and bridle for the compass; sends you to Waterville |
| **Old Brinewick** | Blubber Bay | As before; points you to the lamp |
| **Ma Hattie Marlow** | Marlow Ranch pier | Wide hat, bandana, glasses on a cord. Runs the ranch and the derby; her rules are the ranch's heart |
| **Dusty Reed** | The Wet Barn | Young hand, straw in beak, big gloves. Teaches grapes, sneaking, gentle taming and the evening care routine |
| **Hollis Quill** | Saddle Key porch | Leathery, long moustache feathers, rocking chair. The snail quest; knows the reef, and that coral grows back |
| **Pip and Tumble** | Hollis's porch | Ranch kids in tiny hats. Pip: "Is it a boy snail or a girl snail?" Tumble: "It's a SNAIL snail." |
| **Jinx Tanner** | The derby | Lean, black hat, silver spurs (never used on a stallion: "They jingle. That's all they're for."), a reed in the beak. The rival who learns something; the chapter 4 hook |
| **Sunny, Barnaby, Rosa, Little Abe** | Derby, corrals, out riding | Racers, each with a colour and a stallion. Little Abe: "I'm gonna win next year. Or the one after." |

Each cowboy has a few tap lines *(proposed)*: tips on sneaking, the derby, the corrals and caring for a stallion, and one that hints the Shardbearer was here long ago ("That hat... nah. Couldn't be."). Rosa: "Comet gets the first brush, I get the second. That's ranch law." Barnaby: "Old Molasses is slow 'cause she's old. And she's earned it."

**Tide stallions** *(name canon; look proposed until Joshua's daughter draws one)*: a seahorse breed big enough to ride (about a penguin and a half tall): curled tail, long snout, a crest fin like a mane, bony bands. They move like real seahorses (upright, the dorsal fin fluttering, the tail curling to anchor or whip) but lean forward to gallop: a special, fast breed. Wild ones are grey-green and skittish; tamed ones are brighter and wear tack. Mood shows on the body: crest, eyes, tail.

## Satchel, relics and the hat
| Item | In chapter 3 | Afterwards |
|---|---|---|
| Brass compass | **Traded to Tom** | Greyed in the satchel: "Traded to Tom Finley". Still counts as won. A chapter 3 replay hands it back for the trade to happen again |
| Carving, horn, lens | Unchanged | Kept |
| The Shardbearer's key | Opens the Lamp House | Kept as a keepsake |
| **The Shardbearer's hat** | Found in the Lamp House | Kept; worn on the penguin |
| **Saddle and bridle** | From Tom | Kept |
| **Your tide stallion** | Caught and tamed | Lives in corral #1 *(proposed)*; one per player. A chapter 3 replay starts over with a new one |
| **Blue ribbon** | Won in the Coral Derby; on the bridle until the chapter ends | Kept in the satchel, and it hangs on corral #1's gate |
| Grapes, snails, coral pieces, fishing line | Carried, used up | Not relics |

**The satchel on every map** *(proposed)*: today it exists only on the Rime Coast. It becomes a shared part (`js/satchel.js`) on every map, reading `relics`, `ch3.traded` and `look`. The trade always wins: the compass stays greyed even after a chapter 2 replay wins it again, until a chapter 3 replay hands it back.

**The hat on the penguin** *(proposed)*: a small cowboy hat over the snorkel strap or scuba hood, on every map. A **Hat** toggle on the title's outfit cards takes it off. It bobs at the surface and tilts on leaps.

## Unlock
Waterville opens once **chapter 2 is completed** (`completed.ch2`; it stays open during a chapter 2 replay, as the Rime Coast does during a chapter 1 replay). The title then offers Reef, Rime Coast and Waterville; until then the card says "Finish chapter two to unlock". The first **Dive in** plays the Blubber Bay cutscene, then starts in the water.

## What gets saved
Inside `deep-breath-v1` *(proposed shape)*. Three blocks: `ch3` is the story and `ranch` is your stallion and the ranch's records; a chapter 3 replay deletes both. `ch3paid` only remembers which pearl shells were already paid, so a replay can't pay them twice (like sea-floor shells, which don't come back).

```
ch3:    { step, seenOpening: false, traded: false,  // the compass trade; Replay undoes it
          talked: [...], grapes: 0..6,
          trust: 0..1, snailsCarried: ['s2', ...],
          mended: 0..5, helpedAbe: null|true|false,
          derbyWon: false, tries: 0, done: false }
          // Replay: delete s.ch3
ranch:  { stallion: { name, coat, energy },  // one per player; energy 0..1
          snailsGiven: ['s1', 's4', ...],
          wandererFound: false,          // Old Wanderer found (never carried)
          best: { coral: {place, time},
                  reef: {...}, crown: {...} },
          tiers: ['reef'] }              // Replay: delete s.ranch
ch3paid: { snails: ['s1', ...], wanderer: true }   // never reset by Replay
look:   { hat: true }                    // the Hat toggle
relics: { ...existing, hat, saddle, bridle, ribbon }
completed: { ch1, ch2, ch3 }
watervilleShellIds: [...]               // pearl shells picked here
```

`step` runs `'arrive' → 'grapes' → 'catch' → 'tame' → 'rideback' → 'care' → 'mend' → 'derby' → 'done'`. Energy is saved but every new dive sets it to 1, so it only matters within a dive.

## Replay chapter three
**A full reset** (decided): the whole chapter plays as a new player would see it. As in chapters 1 and 2, Waterville's fish start over and shells, bait, points, other maps' fish, the outfit, relics and finished-chapter checks are kept. Replay chapter 3 = `delete s.ch3`, `delete s.ranch`, and clear Waterville species' `counts`, `records`, `firstDepth` and `seen` (as `replayChapter` does per map, main.js:1199–1200); `look`, `relics` and `ch3paid` are untouched. Because the trade lives in `ch3`, the compass is back in the satchel for the replay.

| On Replay | What happens *(details proposed)* |
|---|---|
| The Blubber Bay cutscene | **Plays again in full** (decided), the original story as a new player would see it; Skip is offered |
| The compass | Back in the satchel; you trade it to Tom again at panel 13 (decided) |
| Hat, saddle, bridle, ribbon | Stay in the satchel; the cutscene grants them again harmlessly. The hat stays on |
| Your stallion | Starts over (decided): the old one is gone from the save, and you gather grapes, sneak, catch and tame a new wild one, exactly as the first time. Still one stallion per player |
| Mending day | Plays again (a new swell); the corral looks mended between replays |
| Derby | Starts over: the story derby, best times and harder tiers reset; the tangle comes back. The blue ribbon relic stays in the satchel (like the completed badge); the one on the gate comes back when the derby is won again |
| Sea snails | All back in their spots and the tank is empty; you find and bring them again, but pearl shells already paid (`ch3paid`) aren't paid twice. Old Wanderer is there again; finding her pays only the first time |
| Chapter 2 replay after chapter 3 | The pups play with their own copies, as now; winning the compass again doesn't undo the trade (only a chapter 3 replay does) |

## The whole chapter on the snorkel
- Nothing in the story is deeper than 6 m, and the weed reaches the surface, so sneaking is done breathing.
- Riding, taming and racing keep the rider at the surface.
- The Wet Barn has an air pocket; mending day is at 4 to 6 m with the surface close.
- Air stops are extras; scuba is welcome (for the Blue Dip), never needed.

## HUD
Minimal, as now. Added only when needed *(proposed)*:
- Grape, snail and coral-piece pips while carrying.
- The speech mark over a cowboy in range.
- BUBBLE changes its word: **TALK** near a cowboy, **DROP** in a patch, **FEED** in a breather or at the stall, **BRUSH** at the stall, **PLANT** at the corral, **HELP** at the tangle, **LEAVE HER** beside Old Wanderer, the **item** in a race.
- Taming: the calm arc and trust ring over the rider, nothing else.
- Riding: three horseshoe pips.
- Racing: the order strip, lap count, 3-2-1 countdown; air bar hidden.
- The stallion's alarm and energy show only on the stallion; at the stall, three small ticks for fed, brushed and fresh bedding.

---

# Build notes

## Code notes (what the existing code will trip on)
- **`ch2state.js` erases new relics.** `load()` keeps only `[...OBJECTS, 'key']` (line 42) and `write()` saves only those, so the Rime Coast would wipe the hat, saddle, bridle and ribbon. It must pass unknown relics through.
- **The compass can't be "removed".** `load()` sets `relics.compass = true` whenever the key was taken (line 45). Hence the separate `traded` field.
- **Tag-only species are new** *(proposed)*: today tagging is the big-fish mechanic (fish.js `TAGS_NEEDED = 3`; in main.js `tagIt` calls `catchIt` once the tags are done), so a tagged fish is always caught and scored, and no species gets a journal page without being caught. Add a species flag (for example `sp.tagOnly`): on the last tag, `tagIt` fills the journal page (`counts`, `firstDepth`, `seen`) without calling the catch, scoring or setting a record, and the animal swims on. Chapter 4's salmon reuse it.
- **Chapter lookups**: main.js line 1239 builds chapter 1's story on any map but the Rime (`MAP_ID === 'rime' ? createChapter2 : createStory`); make it a map-to-chapter lookup with `createChapter3`. `refreshReplays` uses `here = MAP_ID === 'reef' ? '1' : '2'`; same lookup.
- **Pearl shells per map**: the shells are `createShells` in reef.js (the violet turban shell, `value` 1 or 5) and are added to `G.shells`. The `SHELL_FIELD` ternary (main.js:56) and the reset loop (main.js:1228) become one `SHELL_FIELDS = { reef: 'shellIds', rime: 'rimeShellIds', waterville: 'watervilleShellIds' }`. Snail rewards add to `G.shells` directly (and show `hud.shellPop`), so the snail rewards need no new code path.
- **`markCompleted`**: add `if (s.ch3?.done) c.ch3 = true` and widen the `if (c.ch1 || c.ch2)` guard.
- **Maps**: `MAPS` (`js/world.js`) gets `'waterville'` with an unlock rule per map; `savedChapterOne` gets a sibling `savedChapterTwo` for the `MAP_ID` choice (world.js:23); `JMAPS` and `MAP_NAME` in hud.js; `createTopside(..., MAP_ID)`, `createAirStops(..., MAP_ID)`; `sp.map` on each species; `CHAPTERS`, `chapterStates` and the replay buttons get chapter 3.
- **Start the journal over** (main.js:1225–1233) also deletes `ch3`, `ranch` and `look`. Leaving from Waterville goes back to the reef, like the Rime Coast. The armed button reads "Tap again to clear every fish, all points and every chapter" (it says "both chapters" now).
- **Talking**: every canvas touch starts a stick (input.js:30–75) and nothing reads a tap on it, so the speech mark is a DOM button. E is already a BUBBLE key (input.js:98), so TALK on E comes free.

## Care, chores and choices *(proposed)*
- **One "context word" for BUBBLE.** TALK, DROP, FEED, BRUSH, PLANT, HELP, LEAVE HER and the race item all come from one small resolver that picks the nearest valid action, so each new verb is a row in a table, not a new button.
- **Energy** is one number per stallion, changed in three places (riding tick, gallop, race end) and refilled by the three stall jobs, corral rest and a new dive. Speed scale: `energy < 0.4 ? 0.9 : 1`; walk under 0.15. No timers run while the page is closed.
- **Hold-still pickup** (snails): the existing pickup radius plus a 1.5 s dwell under 0.3 m/s, reset on movement. Old Wanderer runs the same dwell but never lifts: it plays the babies' curl, sets `wandererFound` and pays once (`ch3paid.wanderer`).
- **Mending day**: five coral pieces and five snap spots, one instanced mesh each; a placed piece swaps to the corral's mesh. The kelp rope is a carried pip like grapes.
- **The tangle**: a scripted event in the first derby's lap 2 (and on Replay). Abe's stallion pauses on a spline point; the HELP window opens within 10 m for 6 s; if missed, Sunny's AI path detours. The rubber-banding treats your 2 s stop as free (the leader's last-stretch tiring covers it). `helpedAbe` picks Jinx's line.
- **Never a fail card** for care, mending, snails or the tangle. Every choice gets a kind line.

## Stills (the cutscene player)
- Each SVG layer is turned into an `<img>` once and moved only by CSS transform and opacity.
- No SVG filters or blur.
- The WebGL loop doesn't render while a cutscene plays.

## Performance
Budget: **600k triangles, 260 draw calls** on a phone.

**Top-down spike first.** The derby camera looks down through the sea surface at stallions under it, which nobody has tried: `surface.js` draws the sea from above as a tinted, transparent shader that writes depth (line 104), and topside assumes a diver at the surface. Part 2 includes a spike: a "clear shallows" sea seen from above, alpha by depth, so a stallion at 1 m reads clearly from 12 m up, in the ink style, under budget. Part 8 doesn't start until it passes.

**Derby view estimate** *(proposed)*

| Item | Draw calls |
|---|---|
| Your penguin (the live model, 8 meshes) | 8 |
| 5 rider penguins, each merged with its hat into 1 low-detail mesh | 5 |
| 6 stallions | 6 |
| Rings, buoys, crates, jellies: one instanced mesh each | 4 |
| Islands and buildings, one atlas | 2 |
| Corral stallions | 2 |
| Weed and kelp | 3 |
| Floor chunks | about 20 |
| Sea and sky | 3 |
| **Total** | **about 55 to 75** |

The ink pass draws the scene twice when "after" objects exist (inkstyle.js:376–390), so at most double: well under 260. Triangles about 120k.

**Rules**
- No loose per-object meshes for fence posts, buoys, flags or coral pieces: the ink pass walks the whole scene every frame (`scene.traverse`, inkstyle.js:372) and patches it every 30 frames.
- Tide stallions: one shared ~2k-triangle model, instanced per coat; mood (crest, eyes, tail) is a couple of morph or bone values, not separate models; distant corral stallions use a simpler one. At most about 18 on screen.
- Seaweed: instanced fronds swayed in the shader, as the kelp is; density maps baked into patch data for the hidden test (no ray casts).
- Islands: low-poly, flat-shaded, one atlas; hidden while the camera is underwater.
- Warm the shaders behind the title, as `js/warm.js` does.
- During the race, cull far coral and fish beyond about 70 m.

## Derby tiers *(proposed)*
| Tier | Laps | Riders' speed | Rubber-banding | Extras |
|---|---|---|---|---|
| **Coral Derby** (story) | 2 | 86 to 92% | Strong, plus last-stretch help | The tangle |
| **Reef Cup** | 3 | 94 to 99% | Gentle | A second course through the north kelp |
| **Tidal Crown** | 3 | 98 to 103% | None | Night race, lantern buoys, more jellies |

**How the harder two are tuned.** The riders' share is of "yours", a player's average speed over the race: 12.5 m/s in the Reef Cup, 14 m/s in the Tidal Crown (`ref` in `TIERS`, `js/derby.js`). Measured over 3 laps, a player who rides the rings and never gallops averages about 10, one who gallops every 8 seconds 12.7, one who gallops on every straight 14.4, and one who taps DASH at every pip 15.6. So the Reef Cup is close for a rider who gallops now and then, the Tidal Crown for one who gallops on every straight, and a rider who never gallops comes last in both. To make them easier, lower `ref`: about 10.3 and 12.7 would each be one step gentler.

Each tier keeps your best time and place. Higher tiers' riders take smarter lines and use items better. A race costs about 0.35 energy, so two in a row means a rest: the tiers reward a rider who lets their stallion rest.

## Audio *(proposed; all synthesized, as now)*
- Waterville: plucked strings and a soft reed chord, slow, muffled underwater.
- Stallions: a bright bubbly squeal-whinny, grazing clicks, a hard snort when alarmed, a soft contented hum when brushed.
- Sneaking: a soft rustle going slowly; a louder crackle when too fast.
- Taming: a creak and splash per buck, softening as trust grows; a rising chime as trust fills.
- Care and chores: a brush swish, a crunchy munch, a little tock as a coral piece settles.
- Derby: starter's bell, 3-2-1 beeps, a gallop rhythm that speeds up, ring whoosh, crowd cheer (for every finisher).
- Cutscenes: page-turn swish, lock click, a hat motif reused in chapter 4.

## Build plan
All ten parts are built. Each part's tests passed before the next started.

1. **Stills**, with the Blubber Bay shot list in placeholder art.
   *Exit*: 60 fps on a phone held sideways; tap advances; Skip only after the first view; reduced motion gives fades; the grant at panel 13 and `ch3.seenOpening` at the end are the only things stored.
2. **Waterville, swimmable, no story**: floor, islands, corrals, Wet Barn, patches, flats, air stops, fish, pearl shells, journal section, the unlock, the third map card, and the **top-down spike**.
   *Exit*: opens only after chapter 2; under budget at the busiest view; a Waterville dive keeps `ch2` and `relics` byte-identical; the spike passes.
3. **Saves, relics and the trade**: `ch3` (with the trade), `ranch`, `ch3paid`, `look`, the hat and Hat toggle, the shared satchel, the greyed compass.
   *Exit*: a save with `relics.hat` keeps it after a Rime Coast dive and a save; a chapter 2 replay after the trade keeps the compass traded; a chapter 3 replay gives it back and the full cutscene plays; the hat survives every map and back; an old save without `ch3` loads.
4. **Cowboys and talking**: speech marks, the BUBBLE context word, Ma Hattie, Dusty, Hollis, the kids, the riders out training, the rules board.
   *Exit*: one thumb can talk; no card opens untapped except Ma Hattie's first hello; talking never moves the camera or the penguin.
5. **Grapes, stallions, sneak and catch**.
   *Exit*: a careful player catches one in under 3 minutes; swimming in at full speed always spooks it; a hidden, sneaking player can always reach it; unripe clusters can't be picked and the flats never run dry; done on the snorkel without an air warning.
6. **Taming, riding and care**.
   *Exit*: first-time testers tame within three tries; riding feels faster than swimming; two-finger controls only (and the keyboard keys above); the three stall jobs work one-handed; a tired stallion is visibly slower and a cared-for one is back to full speed.
7. **Mending day**.
   *Exit*: done in under 3 minutes with no way to fail; it runs again on Replay.
8. **The Coral Derby** (after the spike passes).
   *Exit*: a decent player (as defined above) wins the first derby in ten of ten runs, whether or not they stop to help; a player who sits still finishes last; Ma Hattie never starts a tired stallion; under budget with six riders on screen.
9. **Sea snails**.
   *Exit*: pearl shells paid once per snail, even across a replay (`ch3paid`); Old Wanderer can't be carried, and finding her pays once; the hold-still pickup works on the snorkel.
10. **Replay, the harder derbies, the hand-over to chapter 4**.
   *Exit*: a replay deletes `ch3` and clears Waterville species' counts, records, firstDepth and seen, deletes `ranch` (the stallion, snails given, derby bests and tiers), and keeps the hat, saddle, bridle, ribbon, `ch3paid`, shells, bait, points and other maps' fish; the full cutscene plays and the compass trade happens again; the player still has at most one stallion; the derby board offers the tiers after the chapter.

---

# As built
What the game says and does that isn't written above. Every spoken line in the game is one from this page; what follows is the main narration, labels and help, not every short label and tip: those are in the chapter's files (`js/sneak.js`, `js/tame.js`, `js/ride.js`, `js/care.js`, `js/mend.js`, `js/derby.js`, `js/snails.js`, `js/satchel.js`, `js/ch3story.js`, `js/ch3end.js`).

**Changes from the design**
- **The ribbon has one place at a time**: your stallion's bridle from the win until the chapter ends, then the gate of corral #1.
- **The snail-shell charm** is on the saddle once all 8 are found in this playthrough, and gone again after a replay until they are.
- **Anyone who offers TALK is at the surface.** Riders out training go under now and then; they offer it only when they are up.
- **Your stallion's name** is picked from suggestions that nobody else's animal has (Waffles, Peaches and Truffle among them).
- **A gallop** is 16 m/s, and a horseshoe pip comes back every 3 s (6 s when tired).
- **Beside a snail**, while you hold still, the camera leans to one side so your own penguin doesn't hide it. It never moves while a card is open, and not at all with reduced motion.
- **From supper to derby day** the screen fades, and folk are at the line when it clears. Picking a race at the board fades the same way.
- **A worn-out stallion** at the end of a race stays with you until the result and Jinx's words are done; then it needs its rest.
- **A game closed between the win and Jinx's words** opens again at the arch with Jinx, not with another race.
- **Under the pier** a ridden stallion ducks, so its head stays below the planks.
- **Kite Skippers** go about in one group and leap now and then, so one is a nice surprise.
- **The Tidal Crown's night** is moonlit blue, with a warm pool of light round each lantern.
- **The font**, Fredoka, comes with the game (`vendor/`, with its licence); nothing is loaded from another site.

**On screen**
| Where | Words |
|---|---|
| Title | "Not affiliated with or endorsed by Pudgy Penguins or Pudgy World." The help: "Shift or E is the BUBBLE button: rings, talking, feeding and more." If the browser blocks saving, under the help: "This browser is not saving: your dive is only kept until you close or reload the page." |
| Taming, the first time | "Lean against each buck. Watch its head and tail.", then "Your right thumb leans: left, right, up and down." or "A, D, W and S lean, or the arrow keys." The first buck waits for the card to close, 25 seconds at most |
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
| Journal | Old Shellback is tagged, never caught, and its page says so: "How to tag it", "Tagged and swam on", "Not tagged yet". Tips that need the headlamp begin "Wear the Scuba Suit" |
| Replay three | "Tap again to replay chapter three: its story, your stallion and Waterville's fish start over (the hat, saddle, bridle and ribbon stay)" |
