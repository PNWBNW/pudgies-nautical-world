// All sound is synthesised: no audio files.
export function createAudio() {
  let swishLp = null, swishGain = null, swishPh = 0;
  let ctx = null, master = null, wet = null, ambient = null, drone = null, muted = false, blind = 0;
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7;
      // everything passes through a low-pass that closes as you go deeper
      wet = ctx.createBiquadFilter(); wet.type = 'lowpass'; wet.frequency.value = 5200;
      wet.connect(master); master.connect(ctx.destination);
      // kelp brushing past: one continuous soft hiss whose loudness and brightness follow the diver's speed
      // (no separate hits, so nothing rings or knocks)
      {
        const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), w = b.getChannelData(0);
        for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
        const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 350;
        swishLp = ctx.createBiquadFilter(); swishLp.type = 'lowpass'; swishLp.frequency.value = 900; swishLp.Q.value = 0.3;
        swishGain = ctx.createGain(); swishGain.gain.value = 0;
        s.connect(hp); hp.connect(swishLp); swishLp.connect(swishGain); swishGain.connect(wet); s.start();
      }
      // ambient rumble: looped filtered noise
      const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = last * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = last * 6; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
      ambient = ctx.createGain(); ambient.gain.value = 0.22;
      src.connect(lp); lp.connect(ambient); ambient.connect(master);
      src.start();
      // the deep drone: two low notes a hair apart, so they beat slowly, and a faint fifth that
      // small speakers can still carry. Silent until the dark (setDepth opens it).
      drone = ctx.createGain(); drone.gain.value = 0;
      const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 260;
      dlp.connect(drone); drone.connect(master);
      for (const [freq, type, vol] of [[41.2, 'sine', 0.9], [41.75, 'sine', 0.8], [61.9, 'triangle', 0.35], [123.6, 'sine', 0.2], [185.8, 'sine', 0.07]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.value = freq; g.gain.value = vol;
        o.connect(g); g.connect(dlp); o.start();
      }
      const sw = ctx.createOscillator(), swg = ctx.createGain();   // a slow swell
      sw.frequency.value = 0.07; swg.gain.value = 60; sw.connect(swg); swg.connect(dlp.frequency); sw.start();
    } catch (_) { ctx = null; }
  }

  function tone({ freq = 440, to = null, dur = 0.15, type = 'sine', vol = 0.2, delay = 0, attack = 0.005 }) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(wet);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise({ dur = 0.2, vol = 0.2, from = 1800, to = 300, delay = 0, attack = 0 }) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, (ctx.sampleRate * dur) | 0), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    if (attack > 0) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); } else g.gain.setValueAtTime(vol, t);   // (a soft start, for sounds that should not knock)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(wet); src.start(t);
  }
  const note = (step) => 392 * Math.pow(2, PENTA[Math.min(step, PENTA.length - 1)] / 12);

  return {
    start,
    synth: { tone: (o) => tone(o), noise: (o) => noise(o) },   // ch2: pups (their chirps, barks and splashes are made from these)
    suspend() { ctx?.suspend().catch(() => {}); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.7; },
    get muted() { return muted; },
    setDepth(depth) {
      if (!ctx) return;
      // the deeper, the more muffled: 5200 Hz at the surface, ~1100 at 45 m, ~450 at the bottom
      const f = depth < 45 ? 5200 - (depth / 45) * 4100 : 1100 - Math.min(1, (depth - 45) / 55) * 650;
      // (and ink on the mask closes it a little further: everything is duller for a moment, never cut off)
      wet.frequency.setTargetAtTime(Math.max(160, f * (1 - 0.5 * blind)), ctx.currentTime, blind > 0 ? 0.12 : 0.4);
      ambient.gain.setTargetAtTime((0.16 + Math.min(1, depth / 50) * 0.2) * (1 - 0.25 * blind), ctx.currentTime, 0.5);
      const d = Math.min(1, Math.max(0, (depth - 42) / 45));
      drone.gain.setTargetAtTime(d * d * (3 - 2 * d) * 0.3, ctx.currentTime, 0.8);
    },
    // crossing into a deeper layer: a low, falling swell (lower each layer)
    zone(level) {
      const f = [0, 220, 165, 110][level] || 110;
      tone({ freq: f, to: f * 0.5, dur: 1.6, type: 'sine', vol: 0.16, attack: 0.25 });
      tone({ freq: f * 1.5, to: f * 0.75, dur: 1.3, type: 'triangle', vol: 0.05, attack: 0.3, delay: 0.08 });
    },
    dash(charge) { noise({ dur: 0.28 + charge * 0.15, vol: 0.3, from: 2400 + charge * 1200, to: 260 }); tone({ freq: 300 + charge * 200, to: 120, dur: 0.22, type: 'triangle', vol: 0.08 }); },
    chargeTick(charge) { tone({ freq: 240 + charge * 380, dur: 0.05, type: 'triangle', vol: 0.05 }); },
    catchNote(step) { tone({ freq: note(step), dur: 0.32, type: 'triangle', vol: 0.24 }); tone({ freq: note(step) * 2, dur: 0.2, type: 'sine', vol: 0.1, delay: 0.03 }); noise({ dur: 0.07, vol: 0.14, from: 3000, to: 1200 }); },
    bankNote(step) { tone({ freq: note(step), dur: 0.22, type: 'sine', vol: 0.2 }); noise({ dur: 0.05, vol: 0.08, from: 4200, to: 2400 }); },
    tag() { tone({ freq: 660, to: 990, dur: 0.14, type: 'square', vol: 0.07 }); noise({ dur: 0.1, vol: 0.14, from: 2600, to: 900 }); },
    bigCatch() { [0, 2, 4, 5, 7, 9].forEach((s, i) => tone({ freq: note(s) * 1, dur: 0.4, type: 'triangle', vol: 0.2, delay: i * 0.08 })); },
    newCard() { [4, 7, 9].forEach((s, i) => tone({ freq: note(s), dur: 0.3, type: 'sine', vol: 0.16, delay: 0.12 + i * 0.07 })); },
    bubble() { tone({ freq: 220, to: 720, dur: 0.24, type: 'sine', vol: 0.18 }); noise({ dur: 0.25, vol: 0.1, from: 900, to: 2600 }); },
    stare() { tone({ freq: 880, to: 1320, dur: 0.12, type: 'sine', vol: 0.1 }); },
    miss() { tone({ freq: 260, to: 180, dur: 0.12, type: 'sine', vol: 0.07 }); },
    gurgle() { for (let i = 0; i < 4; i++) tone({ freq: 180 + Math.random() * 160, to: 420 + Math.random() * 200, dur: 0.09, type: 'sine', vol: 0.12, delay: i * 0.07 }); },
    lowAir() { tone({ freq: 520, dur: 0.09, type: 'square', vol: 0.05 }); tone({ freq: 520, dur: 0.09, type: 'square', vol: 0.05, delay: 0.16 }); },
    breath() { noise({ dur: 0.45, vol: 0.12, from: 500, to: 2200 }); },
    // into a vent's bubbles or a spring's column: a deep breath and a run of rising bubble pops
    refill() { noise({ dur: 0.5, vol: 0.13, from: 400, to: 2400 }); [0, 1, 2, 3].forEach((i) => tone({ freq: 300 + i * 140, to: 700 + i * 220, dur: 0.1, type: 'sine', vol: 0.1, delay: 0.08 + i * 0.07 })); },
    // and full again: two bright notes
    full() { tone({ freq: 1046.5, dur: 0.16, type: 'sine', vol: 0.1 }); tone({ freq: 1568, dur: 0.24, type: 'sine', vol: 0.09, delay: 0.09 }); },
    splash() { noise({ dur: 0.5, vol: 0.22, from: 3000, to: 500 }); },
    swap() { tone({ freq: 440, to: 660, dur: 0.12, type: 'triangle', vol: 0.12 }); tone({ freq: 660, to: 880, dur: 0.14, type: 'triangle', vol: 0.12, delay: 0.1 }); },
    // a pearl shell: two glassy notes, a third for a big one
    shell(value = 1) {
      tone({ freq: 1568, dur: 0.16, type: 'sine', vol: 0.16 }); tone({ freq: 2093, dur: 0.24, type: 'sine', vol: 0.14, delay: 0.07 });
      tone({ freq: 3136, dur: 0.3, type: 'triangle', vol: 0.05, delay: 0.07 });
      if (value > 1) { tone({ freq: 2637, dur: 0.34, type: 'sine', vol: 0.14, delay: 0.15 }); tone({ freq: 3136, dur: 0.5, type: 'sine', vol: 0.1, delay: 0.24 }); }
    },
    // kelp brushing past: a short soft swish
    // k: how deep in the kelp (0..1); speed: 0 still .. 1 flat out; dt: frame time
    kelp(k, speed, dt) {
      if (!ctx || !swishGain) return;
      swishPh += dt * (2 + speed * 5);
      const flutter = 0.72 + 0.28 * Math.sin(swishPh) * Math.sin(swishPh * 0.37 + 1);   // fronds brush past unevenly
      const vol = muted ? 0 : 0.06 * k * Math.pow(speed, 1.6) * flutter;
      swishGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.09);
      swishLp.frequency.setTargetAtTime(700 + 2600 * speed, ctx.currentTime, 0.12);
    },
    rustle() {},
    // the Shardbearer's ghost: a soft, far-off chime
    ghost() { [[1318.5, 0], [1760, 0.13], [2637, 0.27], [1975.5, 0.42]].forEach(([f, d]) => { tone({ freq: f, dur: 0.9, type: 'sine', vol: 0.055, delay: d, attack: 0.03 }); tone({ freq: f * 2.01, dur: 0.5, type: 'sine', vol: 0.014, delay: d, attack: 0.03 }); }); },
    lamp() { tone({ freq: 1200, dur: 0.04, type: 'square', vol: 0.05 }); },
    // ---- squid ---- (all soft: breathy noise and low, slow-starting notes; `near` 0..1 is how close it happened)
    // how much ink is on the diver's mask, 0..1: the whole mix goes a little dull (setDepth applies it)
    setBlind(k) { blind = Math.min(1, Math.max(0, k)); },
    // a squid jets off: a short breathy whoosh that falls away
    squidJet(near = 1) { noise({ dur: 0.34, vol: 0.13 * near, from: 900, to: 180, attack: 0.03 }); tone({ freq: 150, to: 70, dur: 0.3, type: 'sine', vol: 0.07 * near, attack: 0.04 }); },
    // ink: a soft, low puff that spreads
    inkPuff(near = 1) { noise({ dur: 0.7, vol: 0.14 * near, from: 520, to: 110, attack: 0.07 }); tone({ freq: 96, to: 58, dur: 0.6, type: 'sine', vol: 0.1 * near, attack: 0.08 }); },
    // ink on the mask: a slow dark swell
    blinded() { tone({ freq: 132, to: 66, dur: 1.5, type: 'sine', vol: 0.17, attack: 0.3 }); tone({ freq: 198, to: 99, dur: 1.2, type: 'triangle', vol: 0.04, attack: 0.35, delay: 0.05 }); noise({ dur: 1.3, vol: 0.08, from: 320, to: 90, attack: 0.35 }); },
    // a squid for the bait box: two warm round notes and a little blub
    bait() { tone({ freq: 330, to: 392, dur: 0.22, type: 'sine', vol: 0.15, attack: 0.03, delay: 0.1 }); tone({ freq: 494, to: 523, dur: 0.34, type: 'sine', vol: 0.13, attack: 0.04, delay: 0.26 }); noise({ dur: 0.16, vol: 0.05, from: 500, to: 1300, attack: 0.03, delay: 0.1 }); },
    // a record catch: three quick rising notes
    record() { [2, 4, 7].forEach((s, i) => tone({ freq: note(s), dur: 0.26, type: 'triangle', vol: 0.13, attack: 0.02, delay: 0.2 + i * 0.09 })); },
    // a flatfish breaks out of the sand
    sandPuff(near = 1) { noise({ dur: 0.25, vol: 0.09 * near, from: 1400, to: 400, attack: 0.02 }); },
    // ch2: the old clam (js/clam.js). A socket lighting: a round bell, higher for each socket (i 0..3, 4 = the key)
    socketChime(i = 0, k = 1) { const f = note(4 + i * 2); tone({ freq: f, dur: 1.1, type: 'sine', vol: 0.16 * k, attack: 0.01 }); tone({ freq: f * 2.76, dur: 0.5, type: 'sine', vol: 0.04 * k, attack: 0.01 }); tone({ freq: f * 0.5, dur: 0.8, type: 'triangle', vol: 0.05 * k, attack: 0.02 }); },
    // ch2: the clam groans open: a low creaking slide with a rumble under it
    clamGroan() { tone({ freq: 74, to: 52, dur: 2.4, type: 'sawtooth', vol: 0.07, attack: 0.3 }); tone({ freq: 111, to: 70, dur: 2.0, type: 'triangle', vol: 0.06, attack: 0.4, delay: 0.2 }); noise({ dur: 2.2, vol: 0.06, from: 300, to: 120, attack: 0.4 }); for (let i = 0; i < 9; i++) tone({ freq: 95 + Math.random() * 60, dur: 0.07, type: 'square', vol: 0.025, delay: 0.3 + i * 0.19 + Math.random() * 0.06 }); },
    // ch2: the clam snaps shut: a hard clack, a thud, and the sand thrown up
    clamSnap() { noise({ dur: 0.09, vol: 0.4, from: 2600, to: 900 }); tone({ freq: 150, to: 46, dur: 0.35, type: 'sine', vol: 0.3 }); noise({ dur: 0.7, vol: 0.14, from: 900, to: 200, delay: 0.05, attack: 0.03 }); tone({ freq: 220, to: 720, dur: 0.24, type: 'sine', vol: 0.1, delay: 0.12 }); },
  };
}
