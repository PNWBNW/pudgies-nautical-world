import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/waterville.js',[
("""    // sea stars, urchins and cucumbers
""","""    // sea stars, urchins and cucumbers (on the sand as it is drawn: between its corners it can lie a few centimetres
    // over the true depth, enough to swallow a star)
    const lift = (x, z) => {
      const gx = (x + SIZE / 2) / (SIZE / SEG), gz = (z + SIZE / 2) / (SIZE / SEG), i = Math.floor(gx), j = Math.floor(gz), u = gx - i, w = gz - j, Y = (a, b) => fp.getY(b * (SEG + 1) + a);
      const y = u + w <= 1 ? Y(i, j) + u * (Y(i + 1, j) - Y(i, j)) + w * (Y(i, j + 1) - Y(i, j)) : Y(i + 1, j + 1) + (1 - u) * (Y(i, j + 1) - Y(i + 1, j + 1)) + (1 - w) * (Y(i + 1, j) - Y(i + 1, j + 1));
      return clamp(y + floorDepth(x, z) - sunk(x, z), 0, 0.25);
    };
"""),
("put('star', x, -d + 0.02, z","put('star', x, -d + 0.02 + lift(x, z), z"),
("put('urchin', x, -d, z","put('urchin', x, -d + lift(x, z), z"),
("put('cucumber', x, -d, z","put('cucumber', x, -d + lift(x, z), z"),
])
