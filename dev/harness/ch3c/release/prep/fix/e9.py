from ed import R
T='js/tame.js'
R(T,"clamp(T.t / (TUNE.RISE - 0.5), 0, 1), s = u","clamp(T.t / TUNE.RISE, 0, 1), s = u")
R(T,"""          T.reading -= dt; T.t = Math.min(T.t, TUNE.RISE - 0.5);
          if (T.reading <= 0 && C.parts.story?.kind === 'tame') C.parts.story.hide();
          if (C.parts.story?.kind !== 'tame') T.reading = 0;
        }""","""          const up = C.parts.story?.kind === 'tame';
          T.reading = up ? T.reading - dt : Math.min(T.reading - dt, 0.6);   // (shut: a moment more, then the first buck)
          if (up && T.reading <= 0.6) C.parts.story.hide();
          T.t = Math.min(T.t, TUNE.RISE - 0.001);
        }""")
