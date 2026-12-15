// Chapter two lives on the Rime Coast. Its story is not built yet (js/story.js is chapter one, and runs only on the
// reef); this stands in for it there, with the same face main.js talks to: no echoes, no ghost, no clue button,
// just the trench's jellyfish (which sting, as on the reef) and a card that says the chapter is coming.
// The reef's saved story passes through untouched, so going back to the reef finds it where it was.
import * as THREE from '../vendor/three.module.min.js';
import { jellyKit } from './story.js';

export function createChapter2(scene, world, fish, fx, audio, hud, hooks) {
  const el = { card: document.getElementById('story'), cardTitle: document.getElementById('story-title'), cardText: document.getElementById('story-text') };
  let reefState = null, active = false, time = 0, cardT = 0, told = false;
  const far = new THREE.Vector3(0, 1e6, 0);

  // ---------- jellyfish down the trench ----------
  const kit = jellyKit(), jellies = [];
  (world.jellySpots || []).forEach((sp, i) => {
    const g = kit.make(kit.tints[i % kit.tints.length]);
    g.userData = { x: sp.x, y: sp.y, z: sp.z, s: sp.s, ph: i * 1.7 };
    g.scale.setScalar(sp.s); g.visible = false; scene.add(g); jellies.push(g);
  });

  document.getElementById('story-x').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cardT = 0; el.card.classList.add('hidden'); });

  function say(title, text, seconds = 0) {
    el.cardTitle.textContent = title; el.cardText.textContent = text;
    el.card.classList.remove('hidden'); el.card.classList.remove('in'); void el.card.offsetWidth; el.card.classList.add('in');
    cardT = seconds;
  }

  return {
    chapter: 2,
    get step() { return 0; }, get done() { return false; },
    get target() { return far; }, get where() { return null; },
    ghost: { on: false, visible: false, stop() {} },
    ruins: null, steps: 0, guide: () => [], replay: () => false,
    get hintsLeft() { return 0; },
    // the reef's chapter, kept as it was saved
    load(s) { reefState = s && typeof s === 'object' ? s : null; },
    saveState() { return reefState; },
    restart() { reefState = null; },
    begin() {
      active = true;
      if (!told) { told = true; say('The Rime Coast: an early look', 'Sawyer\'s Seal Pups are still on their way: they are not in the water yet. For now, explore the cold coast, catch its eight creatures, and mind the jellyfish. Chapter two\'s story is coming soon.'); }
    },
    onCatch() {}, onRing() {},
    update(dt, P) {
      time += dt;
      kit.update();
      for (const g of jellies) {
        const u = g.userData, pulse = Math.sin(time * 1.3 + u.ph);
        g.visible = (u.x - P.pos.x) ** 2 + (u.z - P.pos.z) ** 2 + (u.y - P.pos.y) ** 2 < 75 * 75;
        if (!g.visible) continue;
        g.position.set(u.x + Math.sin(time * 0.11 + u.ph) * 3, u.y + Math.sin(time * 0.4 + u.ph) * 1.4, u.z + Math.cos(time * 0.09 + u.ph) * 3);
        g.scale.set(u.s * (1 + pulse * 0.08), u.s * (1 - pulse * 0.1), u.s * (1 + pulse * 0.08));
        if (active) {   // the bell and the trailing tentacles sting
          const dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, dy = P.pos.y - g.position.y;
          if (dx * dx + dz * dz < (u.s * 0.95 + 0.4) ** 2 && dy < u.s * 0.7 && dy > -u.s * 3.4) hooks.sting(g.position);
        }
      }
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) el.card.classList.add('hidden'); }
    },
  };
}
