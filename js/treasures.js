// The four chapter-2 treasures as flat pictures: the clam tray, its sockets, the story cards and the satchel page.
// Hand-drawn coloring-book look to match the world: thin dark ink outlines, flat colour fills, shading as hard
// bands (gradients with stepped stops, never soft airbrush), one highlight, a few inner detail lines.
// Each object is drawn as the real thing first; its mark (the order the riddle gives) is engraved on it, small:
//   compass: a star engraved inside the lid       tooth: waves scrimshawed on the ivory
//   horn:    a spiral carved on the conch's body   lens:  a sun etched on the brass boss below the glass
// TREASURE_SVG holds the full drawings (viewBox 128, read well from 40 px up); TREASURE_SVG_SMALL holds
// simplified ones for 14-27 px. treasureImage(id, px) picks one and returns a data: URL; treasureInline(id) returns
// the full drawing with its ids made unique, for putting straight into the page (any number of copies at once).
// Every def id is prefixed per item (tc-, tt-, tl-) so several can sit inline in one page. Original art, made for this game.
// The colours follow the 3D props the pups carry (js/pups.js): brass, ivory with navy carving, a salmon shell, warm glass.

const INK = '#2a1d17';
const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">';
const f2 = (v) => v.toFixed(2);

// a five-pointed star path centred on (x, y)
function starPath(x, y, r, inner = 0.45) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r;
    d += (i ? 'L' : 'M') + f2(x + Math.cos(a) * q) + ' ' + f2(y + Math.sin(a) * q);
  }
  return d + 'Z';
}
// an eight-pointed compass rose (laid flat later with a transform): each point two half-triangles
function rosePaths(x, y, rl, rs, w) {
  const pts = [];
  for (let k = 0; k < 8; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 4, r = k % 2 ? rs : rl, wa = w * (k % 2 ? 0.7 : 1);
    pts.push({
      k, tip: [x + Math.cos(a) * r, y + Math.sin(a) * r],
      L: [x + Math.cos(a - Math.PI / 2) * wa, y + Math.sin(a - Math.PI / 2) * wa],
      R: [x + Math.cos(a + Math.PI / 2) * wa, y + Math.sin(a + Math.PI / 2) * wa],
    });
  }
  const p = (v) => v.map(f2).join(' ');
  const long = pts.filter((q) => !(q.k % 2)), short = pts.filter((q) => q.k % 2);
  return {
    longL: long.map((q) => `M${x} ${y}L${p(q.L)}L${p(q.tip)}Z`).join(''),
    longR: long.map((q) => `M${x} ${y}L${p(q.tip)}L${p(q.R)}Z`).join(''),
    short: short.map((q) => `M${x} ${y}L${p(q.L)}L${p(q.tip)}L${p(q.R)}Z`).join(''),
  };
}
// a spiral turning in from radius r over `turns`
function spiral(cx, cy, r, turns, a0 = 0, sy = 1) {
  let d = '';
  const N = Math.round(turns * 40);
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = a0 + t * turns * Math.PI * 2, q = r * (1 - t * 0.9);
    d += (i ? 'L' : 'M') + f2(cx + Math.cos(a) * q) + ' ' + f2(cy + Math.sin(a) * q * sy);
  }
  return d;
}
// eight short rays round (x, y), from r1 to r2
function rays(x, y, r1, r2) {
  let d = '';
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    d += `M${f2(x + Math.cos(a) * r1)} ${f2(y + Math.sin(a) * r1)}L${f2(x + Math.cos(a) * r2)} ${f2(y + Math.sin(a) * r2)}`;
  }
  return d;
}

// ---------------------------------------------------------------- brass compass (star engraved inside the lid)
function compassSVG() {
  const cy = 84;   // the dial's centre
  const rose = rosePaths(64, cy, 23, 13, 4.6);
  const flat = `translate(0 ${cy}) scale(1 .7) translate(0 ${-cy})`;   // the dial seen from a little above
  return SVG_OPEN + `<defs>
<linearGradient id="tc-br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe89c"/><stop offset=".22" stop-color="#ffe89c"/><stop offset=".22" stop-color="#eab448"/><stop offset=".68" stop-color="#eab448"/><stop offset=".68" stop-color="#c98a2b"/><stop offset="1" stop-color="#c98a2b"/></linearGradient>
<linearGradient id="tc-lid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c88a2e"/><stop offset=".55" stop-color="#c88a2e"/><stop offset=".55" stop-color="#d99e3a"/><stop offset="1" stop-color="#d99e3a"/></linearGradient>
</defs>
<g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
<!-- the lid, swung open behind: its engraved inside, the star cut into it -->
<ellipse cx="64" cy="34" rx="42" ry="30" fill="url(#tc-br)" stroke-width="2.6"/>
<ellipse cx="64" cy="35" rx="35" ry="24" fill="url(#tc-lid)" stroke-width="1.8"/>
<ellipse cx="64" cy="35" rx="29.5" ry="19.5" fill="none" stroke="#8a5a18" stroke-width="1.2" stroke-dasharray="2.2 2.6"/>
<path d="${starPath(65, 36.6, 15, 0.43)}" fill="#8a5a18" stroke="none"/>
<path d="${starPath(64, 35.5, 15, 0.43)}" fill="#ffd95e" stroke-width="1.8"/>
<path d="${starPath(64, 36.3, 10.6, 0.43)}" fill="none" stroke="#a86d1e" stroke-width="1.5"/>
<path d="M34 22c5-8 14-13 24-14" fill="none" stroke="#fff6cf" stroke-width="2.6" opacity=".9"/>
<!-- the hinge -->
<rect x="54" y="56" width="20" height="9" rx="3.5" fill="#d99e3a" stroke-width="1.8"/>
<path d="M60.5 56v9M67.5 56v9" stroke-width="1.2"/>
<!-- the bow and its ring, on the right (small) -->
<rect x="106.5" y="80.5" width="6.5" height="7" rx="2" fill="#d99e3a" stroke-width="1.6"/>
<circle cx="116.6" cy="84" r="3.9" fill="none" stroke-width="4.8"/>
<circle cx="116.6" cy="84" r="3.9" fill="none" stroke="#eab448" stroke-width="2.4"/>
<!-- the case: its side, then its top -->
<path d="M18 ${cy}v7A46 32 0 0 0 110 ${cy + 7}V${cy}z" fill="#b57722" stroke-width="2.6"/>
<path d="M23 102c7 10 22 17 41 17" fill="none" stroke="#d99e3a" stroke-width="2" opacity=".9"/>
<ellipse cx="64" cy="${cy}" rx="46" ry="32" fill="url(#tc-br)" stroke-width="2.6"/>
<ellipse cx="64" cy="${cy}" rx="39" ry="26" fill="#a86d1e" stroke-width="1.8"/>
<ellipse cx="64" cy="${cy + 1}" rx="35.5" ry="23" fill="#fffaea" stroke-width="1.6"/>
<path d="M29 82c0 11 12 26 35 26c18 0 30-9 34-19c-6 8-18 13-34 13c-20 0-31-9-35-20z" fill="#efe0b8" stroke="none"/>
<!-- the rose, printed light on the card -->
<g transform="${flat}">
<circle cx="64" cy="${cy}" r="29" fill="none" stroke="#c9ad78" stroke-width="1.3"/>
<path d="${rose.short}" fill="#f1e3c0" stroke="#b9975c" stroke-width="1"/>
<path d="${rose.longL}" fill="#fffaea" stroke="#b9975c" stroke-width="1"/>
<path d="${rose.longR}" fill="#dcc08a" stroke="#b9975c" stroke-width="1"/>
</g>
<!-- the needle: red to the north -->
<g transform="rotate(-14 64 ${cy})">
<path d="M64 ${cy - 21}l4.6 21h-9.2z" fill="#e0453a" stroke-width="1.5"/>
<path d="M59.4 ${cy}h9.2l-4.6 20z" fill="#2f4766" stroke-width="1.5"/>
</g>
<circle cx="64" cy="${cy}" r="2.6" fill="#eab448" stroke-width="1.4"/>
<!-- glass glint -->
<path d="M36 79c3-7 9-11.5 17-13.5" fill="none" stroke="#ffffff" stroke-width="3" opacity=".9"/>
<path d="M89 97c-3 4-7 6.5-11 7.5" fill="none" stroke="#ffffff" stroke-width="2" opacity=".7"/>
</g></svg>`;
}

// ---------------------------------------------------------------- whale tooth (scrimshawed waves)
const TOOTH_BODY = 'M12 92C6 58 30 20 82 12c9-1.4 18-1 22 2c4 3 3 8-1 11C86 36 70 52 64 72c-4 13-5 24-4 34C44 118 18 112 12 92z';
function toothSVG() {
  return SVG_OPEN + `<defs>
<clipPath id="tt-clip"><path d="${TOOTH_BODY}"/></clipPath>
<linearGradient id="tt-iv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbef"/><stop offset=".4" stop-color="#fffbef"/><stop offset=".4" stop-color="#f6e8c6"/><stop offset=".72" stop-color="#f6e8c6"/><stop offset=".72" stop-color="#e6d0a0"/><stop offset="1" stop-color="#e6d0a0"/></linearGradient>
</defs>
<g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
<path d="${TOOTH_BODY}" fill="url(#tt-iv)" stroke-width="2.6"/>
<g clip-path="url(#tt-clip)">
  <!-- shade along the inner curve, the yellowed root -->
  <path d="M108 16C88 32 72 50 64 72c-4 12-5 24-4 36l14 4c-2-14 0-28 6-40 10-22 24-40 34-52z" fill="#e3cc98" stroke="none"/>
  <path d="M0 84c16 6 40 8 64 4v40H0z" fill="#ead4a4" stroke="none"/>
  <!-- growth ring near the root -->
  <path d="M10 82c14 5 34 7 52 2" fill="none" stroke="#b99a62" stroke-width="1.2"/>
  <!-- the scrimshaw: rows of curling waves cut right across the ivory and inked dark -->
  <g fill="none" stroke="#1d2f4e" stroke-width="2.4" transform="rotate(28 44 58)">
    <path d="M-12 34${'c3 -5 6 -5 9 0s6 5 9 0'.repeat(11)}"/>
    <path d="M-12 46${'c3 -5 6 -5 9 0s6 5 9 0'.repeat(9)}"/>
    <path d="M-12 58${'c3 -5 6 -5 9 0s6 5 9 0'.repeat(9)}"/>
    <path d="M-12 70${'c3 -5 6 -5 9 0s6 5 9 0'.repeat(9)}"/>
  </g>
</g>
<path d="${TOOTH_BODY}" fill="none" stroke-width="2.6"/>
<!-- the open root: the dark pulp hollow -->
<path d="M13 93c8 11 29 17 47 13" fill="none" stroke-width="1.8"/>
<path d="M18 96c9 7 23 10 36 7c-7-6-25-9-36-7z" fill="#5e4427" stroke-width="1.4"/>
<path d="M23 97.5c6-1 13 0 19 2" fill="none" stroke="#8d6c44" stroke-width="1.2"/>
<!-- highlight down the back -->
<path d="M17 62c4-18 18-34 40-42" fill="none" stroke="#ffffff" stroke-width="3" opacity=".95"/>
<path d="M88 15c4-.8 8-.8 11 .4" fill="none" stroke="#ffffff" stroke-width="2.2" opacity=".9"/>
</g></svg>`;
}

// ---------------------------------------------------------------- shell horn (a spiral carved on the conch)
// drawn lying along x, spire and mouthpiece to the left, then tilted up to the right
function hornSVG() {
  const sx = 91, sy = 58;   // the carved spiral, on the body whorl
  return SVG_OPEN + `<g stroke-linejoin="round" stroke-linecap="round" transform="translate(10 0) rotate(-28 64 66) scale(.88)">
  <!-- the cord, slung under it, with a brass bead and a tassel -->
  <path d="M10 72C16 100 44 110 60 90" fill="none" stroke="${INK}" stroke-width="5"/>
  <path d="M10 72C16 100 44 110 60 90" fill="none" stroke="#3f7fc0" stroke-width="2.6"/>
  <path d="M33 101l-2 11M36 101l1 11M39 100l4 9" stroke="${INK}" stroke-width="4.2"/>
  <path d="M33 101l-2 11M36 101l1 11M39 100l4 9" stroke="#3f7fc0" stroke-width="2"/>
  <circle cx="36" cy="100.5" r="4" fill="#e2a83f" stroke="${INK}" stroke-width="1.6"/>
  <!-- the flared lip and the pink mouth -->
  <path d="M56 84C58 104 80 117 104 111C117 106 122 90 116 70L70 82Z" fill="#ffe0cf" stroke="${INK}" stroke-width="2.6"/>
  <path d="M64 86C70 100 88 107 103 101C110 95 112 85 110 74C95 80 80 84 64 86Z" fill="#f2879f" stroke="#a8425e" stroke-width="1.4"/>
  <path d="M74 95c8 5 17 5 25 1" fill="none" stroke="#ffc3cf" stroke-width="2"/>
  <!-- the spikes on the shoulder -->
  <g fill="#f6b48f" stroke="${INK}" stroke-width="1.8">
    <path d="M53 40L57 25L64 35Z"/><path d="M66 34L71 19L78 31Z"/><path d="M80 31L86 18L92 33Z"/>
  </g>
  <!-- the body whorl -->
  <path d="M48 42C58 34 72 28 86 30C100 32 112 46 123 60L123 66C110 72 98 78 86 84C72 91 58 90 48 86Z" fill="#f6b48f" stroke="${INK}" stroke-width="2.6"/>
  <path d="M52 82C64 88 76 86 88 80C98 74 110 68 122 65L123 66C110 72 98 78 86 84C72 91 58 90 48 86Z" fill="#dc8d6a"/>
  <path d="M54 50C66 44 76 42.5 80 42.5M106 50.5C110 53 113 56 116 59M52 66C64 62 70 62 76 62" fill="none" stroke="#fff0e2" stroke-width="3.2"/>
  <!-- the spiral, carved in a pale cartouche -->
  <ellipse cx="${sx}" cy="${sy}" rx="14.5" ry="14" fill="#fff1df" stroke="#c97a58" stroke-width="1.5"/>
  <path d="${spiral(sx, sy, 11.2, 2.2, 0.3)}" fill="none" stroke="#5a2614" stroke-width="2.4"/>
  <!-- the spire, its whorls stepping down to the tip -->
  <path d="M8 64L9 61Q12.5 56.5 17 57Q21.5 52 27 52Q31 47 38 46Q42 42 48 41L48 87Q42 85.5 38 82Q31 81 27 76Q21.5 76 17 71Q12.5 71.5 9 67Z" fill="#f6c3a2" stroke="${INK}" stroke-width="2.6"/>
  <path d="M17 57C19 60 19.4 68 17 71M27 52C30 57 30.4 71 27 76M38 46C41.5 53 42 75 38 82" fill="none" stroke="#a8573a" stroke-width="1.8"/>
  <path d="M44 43.5C46.5 53 46.5 76 44 85" fill="none" stroke="#c97a58" stroke-width="1.3"/>
  <path d="M12.5 59.2Q14.5 57.8 16.5 58.3M20.5 55Q23.5 53.2 26.5 53.4M30.5 49.6Q34.5 47.4 37.5 47.2" fill="none" stroke="#fff0e2" stroke-width="1.8"/>
  <!-- the brass mouthpiece -->
  <path d="M-11 60.5L9 58.5V69.5L-11 67.5Z" fill="#e0ac48" stroke="${INK}" stroke-width="2.2"/>
  <path d="M-8 61.4L7 60.2" stroke="#fff3c4" stroke-width="1.8"/>
  <path d="M2 59v10" stroke="#8a5a17" stroke-width="1.3"/>
  <ellipse cx="-11" cy="64" rx="2.4" ry="5.4" fill="#9c6b22" stroke="${INK}" stroke-width="1.8"/>
</g></svg>`;
}

// ---------------------------------------------------------------- lantern lens (a sun etched on the brass)
function lensSVG() {
  const cx = 62, cy = 54;
  const rings = [
    [29, '#7fb3b4'], [22.5, '#9cbfa8'], [16, '#d2a548'],
  ].map(([r, c]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="1.4"/><circle cx="${cx - 0.9}" cy="${cy - 1}" r="${r - 1.7}" fill="none" stroke="#ffffff" stroke-width="1" opacity=".8"/>`).join('');
  const sx = 62, sy = 108;   // the boss with the sun on it
  return SVG_OPEN + `<defs>
<linearGradient id="tl-br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe89c"/><stop offset=".24" stop-color="#ffe89c"/><stop offset=".24" stop-color="#e5ab42"/><stop offset=".7" stop-color="#e5ab42"/><stop offset=".7" stop-color="#c3832a"/><stop offset="1" stop-color="#c3832a"/></linearGradient>
<radialGradient id="tl-gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe6"/><stop offset=".2" stop-color="#fffbe6"/><stop offset=".2" stop-color="#ffe7a0"/><stop offset=".44" stop-color="#ffe7a0"/><stop offset=".44" stop-color="#d9f1ea"/><stop offset=".8" stop-color="#d9f1ea"/><stop offset=".8" stop-color="#b6e0df"/><stop offset="1" stop-color="#b6e0df"/></radialGradient>
<clipPath id="tl-clip"><circle cx="${cx}" cy="${cy}" r="35"/></clipPath>
</defs>
<g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
<g transform="translate(6.2 12) scale(.9)">
<!-- the ring's depth, then its face -->
<circle cx="67" cy="57" r="45" fill="#a86d1e" stroke-width="2.6"/>
<circle cx="${cx}" cy="${cy}" r="45" fill="url(#tl-br)" stroke-width="2.6"/>
<circle cx="${cx}" cy="${cy}" r="40.5" fill="none" stroke="#a86d1e" stroke-width="1.2"/>
<!-- the thick glass: stepped fresnel rings, pale sea-glass outside, warm only at the bull's-eye -->
<circle cx="${cx}" cy="${cy}" r="35" fill="url(#tl-gl)" stroke-width="2"/>
${rings}
<circle cx="${cx}" cy="${cy}" r="10" fill="#fffbe6" stroke="#d2a548" stroke-width="1.4"/>
<g clip-path="url(#tl-clip)" stroke="none">
  <path d="M20 66L70 8L84 16L34 78Z" fill="#ffffff" opacity=".42"/>
  <path d="M40 92L96 30L100 36L46 98Z" fill="#ffffff" opacity=".3"/>
</g>
<!-- the bull's-eye's dome highlight -->
<ellipse cx="${cx - 3.4}" cy="${cy - 3.6}" rx="4.2" ry="2.6" fill="#ffffff" stroke="none" transform="rotate(-40 ${cx - 3.4} ${cy - 3.6})"/>
<path d="M33 40c4-9 11-15 20-18" fill="none" stroke="#ffffff" stroke-width="3.2" opacity=".95"/>
<!-- the boss below the glass, with the sun etched in it -->
<path d="M50 98h24l-2 4H52z" fill="#c3832a" stroke-width="1.6"/>
<circle cx="${sx}" cy="${sy}" r="15" fill="url(#tl-br)" stroke-width="2.2"/>
<circle cx="${sx}" cy="${sy}" r="4.6" fill="#ffd95e" stroke-width="1.6"/>
<path d="${rays(sx, sy, 6.8, 11)}" fill="none" stroke-width="2.4"/>
</g>
<!-- the lantern's wire bail and the brass hood over the ring's top -->
<path d="M42 22C45 -1 81 -1 84 22" fill="none" stroke-width="5.4"/>
<path d="M42 22C45 -1 81 -1 84 22" fill="none" stroke="#e5ab42" stroke-width="2.6"/>
<path d="M30 31C36 10 90 10 96 31L89 33C82 21 44 21 37 33Z" fill="#c3832a" stroke-width="2.2"/>
<path d="M38 24C48 16 70 15 84 20" fill="none" stroke="#ffe89c" stroke-width="2"/>
<circle cx="42" cy="22" r="2.6" fill="#ffe89c" stroke-width="1.4"/><circle cx="84" cy="22" r="2.6" fill="#ffe89c" stroke-width="1.4"/>
</g></svg>`;
}

// ---------------------------------------------------------------- small versions (14-27 px): fewer lines, thicker ink
const smallOpen = (vb) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">`;
function compassSmall() {
  // front-on: the bow ring on top, the brass case, a white face and the red needle
  return smallOpen('6 0 116 124') + `<g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
<circle cx="64" cy="14" r="9" fill="none" stroke-width="13"/><circle cx="64" cy="14" r="9" fill="none" stroke="#eab448" stroke-width="5"/>
<circle cx="64" cy="70" r="52" fill="#eab448" stroke-width="7"/>
<circle cx="64" cy="70" r="37" fill="#fffaea" stroke-width="5"/>
<path d="M64 36l9 34h-18z" fill="#e0453a" stroke-width="4.5"/>
<path d="M55 70h18l-9 34z" fill="#2f4766" stroke-width="4.5"/>
</g></svg>`;
}
function toothSmall() {
  // the same crescent, fatter at the tip and the root so it is not a thin hook
  const body = 'M8 94C2 56 30 16 84 8c11-1.6 21 0 24 5c3 6-1 12-7 15C86 40 74 56 70 76c-3 13-4 22-3 32C46 122 14 116 8 94z';
  return smallOpen('0 2 116 122') + `<g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
<path d="${body}" fill="#f6e8c6" stroke-width="7"/>
<path d="M20 74c4-6 9-6 12-1s8 5 11 0 9-6 12-1" fill="none" stroke="#1d2f4e" stroke-width="5.5" transform="rotate(-38 38 70)"/>
<path d="M14 97c9 9 26 12 40 7" fill="#5e4427" stroke-width="5"/>
</g></svg>`;
}
function hornSmall() {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' + `<g stroke-linejoin="round" stroke-linecap="round" transform="rotate(-28 16 16.5)">
  <path d="M14 21.5C14.5 26 20 29 26 27.8C29.5 26.5 30.5 22.5 29 17.5Z" fill="#f2879f" stroke="${INK}" stroke-width="1.2"/>
  <path d="M14 10L15 5.5L17.5 8.5ZM18 8.5L19.5 4.2L21.5 8Z" fill="#f6b48f" stroke="${INK}" stroke-width="0.9"/>
  <path d="M12 10.5C14.5 8.5 18 7 21.5 7.5C25 8 28 11.5 30.8 15L30.8 16.5C27.5 18 24.5 19.5 21.5 21C18 22.8 14.5 22.5 12 21.5Z" fill="#f6b48f" stroke="${INK}" stroke-width="1.3"/>
  <path d="M3.5 16L4 15Q5 13 7 13.5Q8.5 11.5 12 10.4L12 21.6Q9 21 8 19Q5.5 18.8 4.2 17Z" fill="#f6c3a2" stroke="${INK}" stroke-width="1.2"/>
  <path d="M7 13.5C8 15 8.2 17.5 8 19" fill="none" stroke="#a8573a" stroke-width="0.9"/>
  <rect x="0" y="14.5" width="4.4" height="3" rx="1" fill="#e0ac48" stroke="${INK}" stroke-width="0.9"/>
</g></svg>`;
}
function lensSmall() {
  // a thin brass ring round a big pale-blue glass with a warm centre (so the pip is not the compass's brass)
  return smallOpen('10 4 108 112') + `<g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
<path d="M28 24C40 6 88 6 100 24" fill="none" stroke-width="7"/>
<circle cx="64" cy="62" r="48" fill="#e5ab42" stroke-width="7"/>
<circle cx="64" cy="62" r="38" fill="#bfe6ec" stroke-width="5"/>
<circle cx="64" cy="62" r="19" fill="#ffd96a" stroke="#d2a548" stroke-width="4"/>
<path d="M38 50c3-8 9-13 16-15" fill="none" stroke="#ffffff" stroke-width="7"/>
</g></svg>`;
}

export const TREASURE_SVG = { compass: compassSVG(), tooth: toothSVG(), horn: hornSVG(), lens: lensSVG() };
export const TREASURE_SVG_SMALL = { compass: compassSmall(), tooth: toothSmall(), horn: hornSmall(), lens: lensSmall() };

// a data: URL of the picture for a given on-screen size (the small drawing below 28 px)
export function treasureImage(id, px = 64) {
  const svg = (px < 28 ? TREASURE_SVG_SMALL : TREASURE_SVG)[id];
  if (!svg) return '';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// the full drawing for putting straight into the page, its ids made unique to this copy (so a copy inside a hidden card
// never steals another's gradients), hidden from screen readers (the card around it says what it is)
let copies = 0;
export function treasureInline(id) {
  const svg = TREASURE_SVG[id];
  if (!svg) return '';
  const n = ++copies;
  return svg.replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
    .replace(/id="([\w-]+)"/g, `id="$1-${n}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${n})`);
}

// a line for each, warm and short, for the name tag in the tray (the satchel page has the longer story line)
export const TREASURE_LINE = {
  compass: 'Scoot\'s favourite. The needle still swings north.',
  tooth: 'Nook\'s hidey treasure. The carved waves feel smooth as ice.',
  horn: 'Tootles loves to show it off. Hold it close and it hums the sea.',
  lens: 'Glimmer found it in the deep. It glows like a little caught sun.',
};
