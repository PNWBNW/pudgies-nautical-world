from ed import R
F='js/fish.js'
R(F,"fin({ y0: 0.4, y1: 0.66, n: 6, m: 6, thick: 0.01, color: cream, edge: gold, lead: (u) => -0.09 - u * 0.36, trail: (u) => -0.15 - u * 0.33 }) });   // the streamer","fin({ y0: 0.36, y1: 0.62, n: 6, m: 6, thick: 0.02, color: cream, lead: (u) => -0.07 - u * 0.29, trail: (u) => -0.19 - u * 0.24 }) });   // the streamer")
R(F,"pectorals(p, B, 0.58, -0.35, 0.15, gold, cream, { n: 4, m: 6 });","pectorals(p, B, 0.56, -0.3, 0.17, gold, cream, { n: 4, m: 6, roll: 0.35, down: 0.15, chord: 0.75 });")
W='js/wvlife.js'
R(W,"[0, 0.2]], RED, 0.011);","[0, 0.2]], '#b8664a', 0.011);")
R(W,"f(bar(0, 0.2, -0.012, 0.012), NAVY, 0.015); f(bar(0.055, 0.2, 0, 0.062), NAVY, 0.015); f(bar(0.068, 0.188, 0.014, 0.05), '#fff3c8', 0.019); }","f(bar(0, 0.205, -0.01, 0.01), NAVY, 0.015); f(bar(0.045, 0.205, 0, 0.088), NAVY, 0.015); f(bar(0.055, 0.195, 0.01, 0.078), '#fffbe8', 0.019); }")
