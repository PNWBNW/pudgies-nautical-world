from ed import R
F='js/fish.js'
R(F," Squid is the best bait there is for rod fishing.'","'",4)
R(F,"habitat: 'Coral bommies'","habitat: 'Big coral heads'")
R(F,"The dark wall and the abyssal plain","The dark wall and the deep, flat sea floor")
R(F,"habitat: 'Iceberg keels and under the sea ice'","habitat: 'Under icebergs and the sea ice'")
R(F,"'Sweep the headlamp across open water to find it.'","'Wear the Scuba Suit: sweep its headlamp across open water to find it.'")
R(F,"when your light finds it, it ducks back into its hole.'","when the Scuba Suit\\'s light finds it, it ducks back into its hole.'")
R('js/ch2story.js',"Overhead, the berg\\'s keel hangs down in three long points","Overhead, the bottom of the berg hangs down in three long points")
T='js/tame.js'
R(T,"'Biscuit', 'Pebble', 'Clover'","'Waffles', 'Peaches', 'Clover'")
R(T,"'Sprout', 'Puddle', 'Noodle'","'Sprout', 'Truffle', 'Noodle'")
R('js/care.js','"Tom\\\'s saddle and bridle? Let\\\'s see how they sit." They fit like they were made for it.','Tom\\\'s saddle and bridle fit like they were made for it.')
R('js/sneak.js',"C.tip?.('tip-creep', 'Creep: push the left thumb just a little.' + (matchMedia('(pointer: coarse)').matches ? '' : ' <small>Keyboard: hold C to creep.</small>'));","C.tip?.('tip-creep', matchMedia('(pointer: coarse)').matches ? 'Creep: push the left thumb just a little.' : 'Creep: hold C to go slowly.');")
M='js/main.js'
R(M,"// Pudgies Nautical World" ,"// Pudgies Nautical World") if False else None
R(M,"(relics stay, as keepsakes)'","(your treasures stay)'")
R(M,"Shift blows a bubble ring.'","Shift or E is the BUBBLE button: rings, talking, feeding and more.'")
R(M,"  if (n === 2) story.ch2?.reset?.();","  if (G.mode === 'title') P.outfit = G.chosen;   // (nobody has dived yet: the outfit to keep is the one picked)\n  if (n === 2) story.ch2?.reset?.();")
R(M,"      if (id !== MAP_ID) switchMap(id);","      if (id !== MAP_ID) { if (G.chosen !== (saved.outfit || 'snorkel')) saveFromTitle(); switchMap(id); }   // (the outfit just picked comes along)")
R(M,"const COARSE = window.matchMedia?.('(pointer: coarse)').matches;\n","")
C='js/clam.js'
R(C,"That's chapter three.</p>\n    <p class=\"ck-stats\"></p><button class=\"go\" type=\"button\">Keep exploring</button></div></div>`","That's chapter three, and it is unlocked: pick Waterville on the title screen any time.</p>\n    <p class=\"ck-stats\"></p><div class=\"end-btns\"><button class=\"go\" type=\"button\">Keep exploring</button><button class=\"ck-home\" type=\"button\">Main menu</button></div></div></div>`")
R(C,"  endCard.querySelector('.go').addEventListener('click', () => { endCard.classList.add('hidden'); opts.pause?.(false); });","  endCard.querySelector('.go').addEventListener('click', () => { endCard.classList.add('hidden'); opts.pause?.(false); });\n  endCard.querySelector('.ck-home').addEventListener('click', () => opts.home?.());")
R('js/chapter2.js',"player: hooks.player, save: hooks.save }) : null;","player: hooks.player, save: hooks.save, home: hooks.home }) : null;")
R(M,"  slowMo(t) { G.slowT = Math.max(G.slowT, t); },   // ch2: pups","  home: goHome,   // (chapter two's ending offers Main menu, as chapter one's does)\n  slowMo(t) { G.slowT = Math.max(G.slowT, t); },   // ch2: pups")
S='style.css'
R(S,"#ending-home { flex: none;","#ending-home, .ck-home { flex: none;")
R(S,"#ending-home:active {","#ending-home:active, .ck-home:active {")
R(M,"// Deep Breath: the game loop.","// Pudgies Nautical World: the game loop.")
I='index.html'
R(I,'''<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap" rel="stylesheet">
''','''<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='16' fill='%230e4f97'/%3E%3Cpath d='M4 16c3-6 14-9 20-1l5-4v10l-5-4C18 25 7 22 4 16z' fill='%23ffd23f'/%3E%3Ccircle cx='11' cy='14.5' r='1.8' fill='%23141820'/%3E%3C/svg%3E">
<link rel="preload" href="vendor/fredoka-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
''')
s=open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/merged/build/index.html').read()
import re
old=re.search(r'<meta name="claude:search" content="[^"]*">',s).group(0)
new='<meta name="claude:search" content="Pudgies Nautical World (PNW) is an unofficial fan concept: a playable 3D underwater game for kids in three chapters. Swim a cartoon penguin down a coral reef after the echoes of PNW.X, the legendary Shardbearer; meet the seal pups and an old clam with a secret on the icy Rime Coast; then catch, tame and care for your own tide stallion in warm, sunny Waterville and race it in the Coral Derby. Chase fish and dash to catch them, blow bubble rings, watch your air, collect pearl shells and fill a journal of sea creatures. A snorkel free-dives on one breath; the scuba suit goes deep on a tank. Bright toy-like 3D with touch and keyboard controls; not affiliated with or endorsed by Pudgy Penguins or Pudgy World.">\n<meta name="description" content="An unofficial fan concept: a 3D underwater adventure for kids in three chapters, with fish to catch, seal pups to outplay and a tide stallion to befriend.">'
R(I,old,new)
R(I,'<div class="kicker">PNW &middot; unofficial fan concept</div>','<div class="kicker">PNW &middot; unofficial fan concept<small class="fan">Not affiliated with or endorsed by Pudgy Penguins or Pudgy World.</small></div>')
R(I,"<h2>This needs WebGL</h2><p>Your browser couldn't start 3D graphics, so the dive can't load here. Try another browser or device.</p>","<h2>This device can't show the game</h2><p>The browser couldn't start 3D graphics (WebGL). Try another browser or device.</p>")
R(I,'''<script type="module">if (/[?&]prof=1\\b/.test(location.search)) import('./js/prof.js');   // prof: the frame profiler, tests only (js/prof.js)</script>\n''','')
R(S,".kicker { font-size: 12px;",".kicker .fan { display: block; margin-top: 1px; font-size: 10.5px; letter-spacing: 0; text-transform: none; font-weight: 500; opacity: 0.85; }\n.kicker { font-size: 12px;")
s=open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/merged/build/style.css').read()
first=s.split('\n',1)[0]; print(repr(first))
