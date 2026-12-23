import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/mend.js',[
("""        case 'hattie': return [q('hattie', 'A big swell has knocked loose the posts of corral #3.'), q('hattie', 'Broken coral pieces lie in the sand near the corral.'), q('hattie', 'Everybody helps, everybody eats.')];
""","""        // (the design tells the swell, the pieces and the rope in its own voice; what they say in quotes is only the rule, and Hollis's planting)
        case 'hattie': return [told('hattie', q, 'A big swell has knocked loose the posts of corral #3.', 'Broken coral pieces lie in the sand near the corral.'), q('hattie', 'Everybody helps, everybody eats.')];
"""),
("""return roped() ? null : holdStrand ? [q('sunny', 'One gate needs new rope.')] : [q('sunny', 'One gate needs new rope.'), q('sunny', 'Fetch a strand from the kelp by Saddle Key.')];""",
"""return roped() ? null : holdStrand ? [told('sunny', q, 'One gate needs new rope.')] : [told('sunny', q, 'One gate needs new rope.', 'Fetch a strand from the kelp by Saddle Key.')];"""),
("""    pagesFor(id, q) {
      if (!on || !q) return null;
""","""    pagesFor(id, q) {
      if (!on || !q) return null;
      const told = (who, q, ...lines) => ({ title: q(who, '').title, html: lines.map((t) => `<span class="ch3-p">${t}</span>`).join('') });   // (a page of narration under their name: no quotation marks)
"""),
])
ed('js/main.js',[
("""catch (_) { document.getElementById('how').textContent = 'This browser is not saving: your dive is only kept until you close or reload the page.'; }""",
"""catch (_) { document.getElementById('nosave').hidden = false; }   // (under the controls help: "This browser is not saving ...")"""),
])
ed('index.html',[
("""    <p class="how" id="how"></p>
""","""    <div class="hows"><p class="how" id="how"></p><p class="how nosave" id="nosave" hidden>This browser is not saving: your dive is only kept until you close or reload the page.</p></div>
"""),
])
ed('style.css',[
("""#title .how { grid-area: w; margin: 4px 0 0; font-size: 12px; }""","""#title .hows { grid-area: w; } #title .how { margin: 4px 0 0; font-size: 12px; }"""),
("""  #title .panel:has(#replays:not(.hidden)) .how { display: none; }""","""  #title .panel:has(#replays:not(.hidden)) .how:not(.nosave) { display: none; }
  #title .panel:has(#replays:not(.hidden)):has(#nosave:not([hidden])) { grid-template-areas: "k o" "h o" "l m" "r g" "w w"; }"""),
(""".how { margin: 12px 0 0; font-size: 13px; opacity: 0.8; text-wrap: pretty; }
""",""".how { margin: 12px 0 0; font-size: 13px; opacity: 0.8; text-wrap: pretty; }
.how.nosave { margin-top: 6px; color: var(--sun); opacity: 1; }   /* (only where the browser won't save) */
"""),
])
ed('js/inkstyle.js',[
("""// One switch: localStorage 'ink' = '0' turns it all off, '1' on (unset: DEFAULT_ON); ?ink=0 / ?ink=1 in the URL wins
// and is remembered. Read once, as the page loads.""","""// One switch, for this page load only: ?ink=0 / ?ink=1 in the URL (with neither, DEFAULT_ON). Nothing is remembered: an
// 'ink' saved by an older version is ignored and cleared, since nothing in the game could turn it back. Read once, as
// the page loads."""),
("""const DEFAULT_ON = true;   // with nothing saved: on (false: off until 'ink' = '1')
const readSwitch = () => {
  try {
    const q = new URLSearchParams(location.search).get('ink');
    const v = q === '0' || q === '1' ? q : localStorage.getItem('ink');
    return v === null ? DEFAULT_ON : v !== '0';
  } catch (_) { return DEFAULT_ON; }
};""","""const DEFAULT_ON = true;
const readSwitch = () => {
  try { localStorage.removeItem('ink'); } catch (_) { /* no storage: nothing to clear */ }
  try {
    const q = new URLSearchParams(location.search).get('ink');
    return q === '0' || q === '1' ? q !== '0' : DEFAULT_ON;
  } catch (_) { return DEFAULT_ON; }
};"""),
])
ed('js/hud.js',[
("""          inkSpot = INK_SPOTS[window.innerHeight > window.innerWidth ? 1 : 0][inkTurn++ % 4];
          blobEls.forEach((e, i) => { const [x, y] = inkSpot[i]; e.style.left = x + '%'; e.style.top = y + '%'; });
        }
""","""          inkTurn++; layInk();
        }
"""),
])
