# Squid ink: blobs on the mask, not a blackout
Changed: js/hud.js (the blobs, setInk), js/main.js (when a splat happens, lock ring), js/fx.js (the cloud thins from inside), js/audio.js (less muffled).
Text: nothing changed. The journal's "mind the ink", the jetter's "go round its ink" and the toast are still true.

- Coverage at the biggest moment, by layout (cover.js, cover.py): laptop 32-35 %, phone landscape 35-39 %, phone upright 27-30 %. Over the diver: 0 %.
- Whole-frame brightness kept with blobs and cloud, % of the same view with no ink (0.3 s / 1 s; before in brackets):
  squib 75/69 (8/7), jetter 103/93 (24/23), shiver 64/60 (7/7), wvsquid 74/72 (6/5).
- The cloud alone, diver in its middle, 1 s: squib 92 (was 74), jetter 84 (74), shiver 77 (34), wvsquid 96 (89). Four clouds: 75/87/94/80 (was 45/84/88/59). (The shiver four-cloud pair was taken in another spot of the trench.)
- From outside (7 m ahead) the cloud is as dark as before: 98 and 81, before and after.
- Lock ring off for 1 s after a hit (was 1.8 s, and for as long as one stayed in the cloud). A diver who stays in is splatted again every 3.6 s, in another layout.
- Muffling: cutoff down by half at most (was 86 %), ambience by a quarter (was 45 %).
- Same draw calls (the cloud is still one); 7 page elements moved, about 0.03-0.12 ms a call on this machine.

Tests: look.js (before and after of one moment; maps.sh runs it over the four squid's waters), rules.js (lock, target, repeats, taps, reset, reduced motion, a real squid), live.js (the game running by itself), cover.js, dark.py. splat.py draws the shapes.
apply.py and mk.sh rebuild build/js from base: do not run them after editing build by hand.
Pictures: shots/before-after.png, shots/timeline.png.
