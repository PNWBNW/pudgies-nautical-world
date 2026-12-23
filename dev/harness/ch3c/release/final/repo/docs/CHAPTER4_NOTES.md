# Chapter 4: early notes (the dolphin surfers)

Status: early notes, not a design. Written 2026-12-19, after Joshua's answers on chapter 3.

**How to read this.** What Joshua has decided is written plainly. Anything these notes add is marked *(proposed)*. The most important part is section 3, **Doing it right**: this chapter is inspired by real, living peoples, so how we build it matters as much as what we build.

## What is decided
- The rival racer, **Jinx Tanner**, has seen the hat before, on a famous rider with the fastest stallion. That rider **is the Shardbearer, PNW.X**. He rode off into the sunset to meet the **dolphin surfers**.
- The destination is a coast inspired by the **Salish Sea** (Joshua calls it the Salish Coast). The dolphin surfers are modelled on **Pacific white-sided dolphins**. Their community is inspired by **Coast Salish peoples**, and it **highly values the salmon**.
- The game should carry a **life lesson**, the way a good children's book does (Joshua's mom's point). Joshua leans toward: caring for the land and sea, looking after all the animals, and appreciating all the different kinds of "people" and the differences between communities. Chapter 3 shows it through the cowboys' care for their animals; chapter 4 goes deeper: the salmon, taking care of nature, being one with nature. Slowly, the player discovers that life is more than silly games and catching fish. The exact lesson isn't settled; these notes shape it, they don't fix it. (In the game, "being one with nature" shows as knowledge and hard work, never as a phrase or as mysticism: see section 3.)
- The derby prize in chapter 3 is a **blue ribbon**. The snail quest pays in **purple shells**: the same violet shells that already lie on the sea floor in every map (the code calls them *pearl shells*: a violet turban shell with a pale pearl in its mouth, `js/reef.js` and the shell counter in `js/hud.js`). So no new currency: "purple shells" and the existing shells are one thing.

## The lesson, across the chapters
The chapter-by-chapter table lives in one place only: `STORY_ARC.md`, section 2. Show it, never say it; no character ever states the moral.

Chapter 4's part of it *(proposed)*: the player surfs with the dolphins and helps the salmon home, and quietly learns that everything on the coast is connected (the salmon feed the whole coast), and to take only what you need.

**A thread through it all** *(proposed)*: PNW.X followed the same path. He was the fastest rider the warm water ever saw, and one day he stopped racing and kept travelling. On the coast he was a guest: welcomed, helping where he was asked, and then moving on, as he did everywhere else. The legend the player has chased since chapter 1 turns out to be someone who found something better than winning. The player discovers that by following in his footsteps, not by being told.

## 1. Opening cutscene: "I've seen that hat before"
Still pictures, light animation, tap to advance, as chapter 3's `stills` player. This is the only version: `CHAPTER3.md` points here. All wording *(proposed)*.

| # | Picture and motion | Words |
|---|---|---|
| 1 | The Coral Derby finish arch at sunset; a blue ribbon on your stallion's bridle. Slow push-in, flags flutter | *The Coral Derby is over. The crowd's gone home.* |
| 2 | Jinx Tanner at the corral fence, a reed bobbing in that beak, eyes on your hat | Jinx: "That hat. I've seen it before." |
| 3 | An old painted poster on the Wet Barn wall: rider and stallion mid-leap, the brim hiding the face. Zoom in to the saddle, where the Shardbearer's mark is burned in (the mark from the key and the Lamp House) | Jinx: "Belonged to the finest rider these waters ever saw. Folks just called him X." |
| 4 | The poster comes alive in warm sepia; parallax gallop, spray flying | Jinx: "Him and that stallion, fastest in the warm water. Won every derby there was." |
| 5 | You, eyes wide; the key and the hat side by side in your satchel. A small glint | *X. The Shardbearer.* |
| 6 | Sepia: X at the finish arch, a pile of ribbons on a post, looking past them, out to sea | Jinx: "Then one year he stopped racing. Said there was more out there than ribbons." |
| 7 | Sepia: rider and stallion heading up the coast toward a huge low sun; silhouettes shrink | Jinx: "Rode off up the coast, where the water turns cold and green. Good folks up there. They trade us herring for sea grapes every spring." |
| 8 | Sepia: dolphins leaping along a great rolling wave, the pod and the wave only; a tiny hatted figure watching from the shore, dark cedar hills behind | Jinx: "Word is he went to visit the dolphin surfers, and kept on travelling." |
| 9 | Back at the fence. Jinx tips that black hat to you | Jinx: "Reckon he'd want somebody to come looking. Might as well be the one wearing his hat." |
| 10 | Ma Hattie hands you a pack; your stallion nuzzles you goodbye at the corral gate | Ma: "Your stallion'll be right here when you're back. Go on." |
| 11 | You dive off the pier into the sunset water; iris close | *Chapter four.* |

The face stays in shadow *(proposed)*: the Shardbearer is still a mystery, just a closer one.

## 2. The dolphin surfers
**The real animal** (keep in-game facts to these; checked against general reference knowledge, worth a second look before any appear as journal text):
- Pacific white-sided dolphins live in cool, temperate waters across the **North Pacific**, from Japan to Alaska and down the west coast of North America.
- They're medium-sized dolphins with a short beak, a dark grey back, pale grey stripes on the sides and a white belly. The tall, hooked fin on the back is two-toned, dark at the front and pale grey behind.
- They're **acrobats**: they leap, spin, splash and somersault, and love to **ride the bow waves** of boats and swells.
- They're **social** and travel in groups, from a handful to many hundreds, and sometimes swim with other dolphins and whales.
- They mostly eat **small schooling fish and squid**.
- In the **Salish Sea**: for many years they were rare in its inner waters, and in recent years they've been seen there more often. *(Check a current source, such as a local whale-research group, before putting this in the game.)*

So the community values the salmon not because the dolphins eat a lot of it, but because **the salmon feed the whole coast**: orcas, bears, eagles, people and even the forest. That's true, and it's a lovely way in for kids: the salmon are everybody's.

**Names** *(proposed; original, no real tribe's name, no word from any Salish language; to be settled only after the advice in section 3)*:
- The coast: **the Far Breakers** *(proposed)*. Others: Cedar Reach, Long Wave Bay.
- The community: a village or town, never a "pod": for example **Brightwake** *(proposed)*, after the shining trail the dolphins leave in the water, or "the village at the Far Breakers". "Pod" is only for a group of dolphins out surfing, as "the riders" is for the cowboys out training.

**How they feel** *(proposed)*: playful, cheeky, fast, funny and generous, the best surfers on any coast, who tease the player's slow swimming the way the cowboys teased their hat. Characters get ordinary names like everyone else in the game (for example **Ripple**, a young surfer who becomes the player's friend, and **Old Fathom**, who looks after the river and tells terrible jokes), never made-up "native-sounding" names.

**Who lives there** *(proposed; settled in these notes as a mixed village)*: dolphins and penguins together. Penguin families have lived and fished there for generations, not only "married in", and the coast's ways belong to its penguins as much as to its dolphins. The dolphin surfers stay Joshua's idea; they're just not the only people who carry the culture. That keeps the coast from reading as a strange "other" next to an all-penguin cast.

**Neighbours, not a frontier** *(proposed)*: Waterville and the coast already know and like each other. A Waterville rider has visited; they trade herring for sea grapes. The trip in chapter 4 is a visit to friends up the coast, never a journey "out west" into someone else's land.

**Living today** *(proposed)*: the village has the same everyday life as any other town in the game: a boat with a motor, a radio, a school, a snack stand, kids glued to a game, alongside cedar and canoes. And it has goals and problems of its own that have nothing to do with the player: a surf contest coming up, a leaky roof, a lost dog.

## 3. Doing it right
Joshua asked for a "native American vibe". Here is what that should mean in practice, and what it must not.

**Many nations, not one culture.** "Coast Salish" isn't one tribe. It's many distinct nations on both sides of the US and Canada border, around the Salish Sea and its rivers, with their own languages, histories, governments and families. They're living communities today, not people of the past. And they're very different from, say, the Plains nations, which is where most "Native American" stereotypes come from. So the vibe should be specifically **coast, cedar, canoe, river and salmon**, never a generic "Indian" look.

**Never use** (pan-Indian stereotypes and tropes):
- Feather headdresses, teepees, tomahawks, "war paint", "war whoops", totem-pole-as-decoration, dreamcatchers as set dressing.
- "How", broken English, characters who speak only in riddles or proverbs.
- The "mystical, vanishing, ancient" people; the wise elder who exists only to teach the hero.
- **The "nature people" trope**: a community whose role in the story is to be "one with nature" for the hero. Never use "one with nature" in game text. Their care for the coast is **knowledge and hard work**: Old Fathom knows when each run comes and why the log pools matter, the way Dusty knows stallions.
- **The outsider who joins them, becomes their saviour or their best surfer.** PNW.X came as a guest, and so does the player. The player helps under the community's lead, then goes on their way.
- Northern Northwest Coast art by default: tall totem poles and **formline** design are mostly from nations further north (Haida, Tlingit, Tsimshian and others). Coast Salish art has its own distinct style. Either way, these are living art traditions owned by their nations: **don't imitate any of them.** Draw everything in the game's own ink style (thin outlines, flat fills, banded shading).

**Draw only on a few widely shared, public themes**, in general terms (these are themes, not a description of a people):
- **Salmon**: they come home every year to the river where they hatched, and that return feeds everyone.
- **Cedar**: houses, canoes, baskets, rope. A cedar building on the map is a home, a canoe shed or a school. Ask advisers before showing any longhouse interior; for many Coast Salish communities today the longhouse is where winter ceremonies are held.
- **Canoes** and travelling together by water.
- **Weaving** (blankets, baskets), in our own patterns, not copied designs.
- **Sharing**, shown in small everyday acts: a neighbour's extra fish, a hand with a net.
- **Care**: taking only what you need, leaving enough for next year.

**Keep out of the game entirely:**
- **Ceremonies.** Many Coast Salish nations honour the first salmon of the season with a ceremony. That's sacred, and it must not become a mechanic, a cutscene or a quest step. No character makes a gesture of thanks toward the river or the salmon; any spiritual meaning is for cultural advisers to decide on, or to leave out.
- **Potlatch.** Giving feasts are ceremonial and law-bound, and were banned for decades by the Canadian government (roughly 1884 to 1951). Don't use the word or stage one: no gathering where guests bring gifts and generosity earns standing. A family supper outside is fine.
- **Sacred songs, real crests, real family names, real designs, real place names in Salish languages.**
- **The Tribal Canoe Journeys** (the big yearly canoe gatherings many nations host): inspiring, but they have their own protocols. Don't turn them into a race.

**Ask before building.**
- Before chapter 4's names, setting or art are fixed, ask a Coast Salish nation's cultural or education department (on the US or Canadian side, near Joshua), or an educator they recommend; pay for their time and credit them as they wish. Explain the game honestly: a free fan project for kids, about caring for the sea and the salmon, with fictional dolphin characters inspired by the region. Ask what's okay, what isn't, and whether they'd like to be involved. Be ready to hear "no" or "change this".
- **If no one is available, or they say no**: keep the salmon and sea-care story, but make the community fully fictional, with no stated link to Coast Salish peoples.
- **Until then**, "Salish" stays out of all in-game text and promotion. ("The Salish-inspired coast" in `STORY_ARC.md` is a working label only.)
- Say clearly, in the game's credits and in the chapter's opening card, that the dolphins are **fictional characters inspired by the region**, not a portrayal of any real people.
- A good starting point to read first: Washington State's **"Since Time Immemorial"** curriculum, published by the state's education office (OSPI) with tribes, and free online. It was written for schools, so it suits a kids' game. *(As far as these notes know, state law requires it to be taught in Washington schools; check before quoting.)* Also look at the nearest tribe's or First Nation's own public education pages and museums (for example a tribal museum or cultural centre), which speak for themselves.
- A small honest note: the game is called *Pudgies Nautical World*, PNW, which also reads as **Pacific Northwest**. That's a nice link to this chapter, and one more reason to get it right.

## 4. Gameplay sketch *(all proposed)*
Fun first. Each activity carries a piece of the lesson without saying it.

**The map.** A cool, green coast: rocky shores, cedar hills, the village on the beach (cedar homes, a canoe shed, a school, a snack stand, boats with motors at the dock), kelp forests, eelgrass meadows, and a **river mouth** where fresh water meets the sea. Cold like the Rime Coast, so a wetsuit look, not the warm-water snorkel style. Fish to catch and journal like every map: herring, rockfish, a lingcod (big fish), a sea star, a harbour seal to wave at.

**Surfing with the dolphins.** The big new fun. Ripple teaches you to ride the swells: catch a wave at the right moment, ride the face, leap off the lip, chain tricks. Dolphins **bow-ride** alongside and copy your leaps. A "surf with the pod" challenge: keep up with Ripple's group through a run of waves. No winner and loser; the score is how well the pod stays together. The village's own surf contest is coming up, and Ripple is nervous about it; that's their story, not yours.

**Helping the salmon home.** The heart of the chapter. In autumn the salmon come home, but the river mouth is in trouble:
- **Clear the way**: drag out **ghost nets** and junk tangled in the stream. Not the fallen logs, though: Old Fathom shows you the salmon *rest* in the pools behind them. (True: wood in rivers helps salmon.)
- **Make steps**: roll stones to turn a rockfall into small pools the salmon can leap up.
- **Replant eelgrass** in the bay, where baby salmon hide and grow. Weeks later (in game), you see little fish there.
- **Guide the run**: swim beside the salmon and lead them through the safe channel you built, and watch them leap the steps. The run reaches the river with plenty to spare, while the gulls and a seal take a few as their share. Old Fathom laughs: "Leave 'em be, they've got kids to feed too."

**Take only what you need.** On this map the existing catch game changes gently:
- The village asks for **enough herring for supper**: a small basket (say 6). Catching more earns no more points, and Ripple says "That's plenty, the rest are for tomorrow."
- **Salmon are never caught for points** here. They get a journal page you fill by *helping* (guiding, watching them leap), using the tag-only mechanic proposed for chapter 3's sea turtle (`CHAPTER3.md`, Build notes).
- **Fish going home**: one model for the whole series, in `STORY_ARC.md` (Later chapters, and its open question 3). No separate choice here.
- **Bait**: the squid you keep as bait can be **given** to a hungry family in the village. That would be the first use of bait in the game.

**The shared supper.** The chapter ends outside, round a beach fire below a family's front deck: dolphins, penguins, the player. You bring the herring you caught. Nothing is bought or won; your reward is your place at the fire. And one more clue about X, left with an ordinary family: a little carving he made for their kid years ago, and a grandparent who remembers him as a guest who helped mend a net and asked a lot of questions, then paddled on further up the coast.

**Your stallion.** Tide stallions are warm-water animals, so yours stays home in corral #1. A postcard from Ma Hattie shows it's doing fine (looking after animals means knowing what's right for them).

## 5. Open questions
1. **Who to ask**: does Joshua know anyone (a teacher, a tribal museum, a nation's cultural or education department) to approach first? The art and names wait until they've talked (section 3).
2. **The names**: the Far Breakers and Brightwake, or others? Ripple and Old Fathom?
3. **The lesson in one line** for the team (not for the game): for example, "take care of the sea and each other, and the sea takes care of you". Does that fit?
4. **Salmon**: a real salmon species (which one?), or a made-up one like the game's other fish? Real fits the theme; made-up fits the game so far.
5. **X's trail**: does chapter 4 end with a fresh clue (the carving, a canoe gone further up the coast), and how many chapters are left?
6. **Joshua's daughter**: would she like to draw a dolphin surfer, the way she drew Tom Finley?

(Fish going home is one question, in `STORY_ARC.md`, open question 3.)
