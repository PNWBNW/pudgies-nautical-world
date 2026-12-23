// Chapter three's story part (build-plan part 4): the card (#story: one-off cards and paged ones, as chapter two's),
// the '?' goal, the one-time tips, the steps 'arrive' -> 'grapes' (Ma Hattie's hello, then Dusty's card), what each
// of the ranch folk says, and Ma Hattie's rules board. Every line of speech is the design's (docs/CHAPTER3.md),
// word for word. It never moves the camera or the penguin: while a card is open the penguin hovers and holds its
// breath (js/chapter3.js hold()/noAir()), and the card shuts by itself if you swim well away.
//   createCh3Story(C) -> { begin, end, update, say, card, paged, hide, next, tip, talkTo(id), readBoard(), goalText(), inOpenAir(P),
//                          open (a card is up), speaker (who is talking, or null), TUNE }
// Saved (js/ch3state.js, through its API only): ch3.step, and in ch3.talked the people met ('hattie', 'dusty', ...),
// 'hello' (Ma Hattie's first hello shown), 'board' (the rules read), and each tip's id.
import * as THREE from '../vendor/three.module.min.js';

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// ---------- the words (docs/CHAPTER3.md; nothing here is ours) ----------
export const PEOPLE = {
  hattie: 'Ma Hattie Marlow', dusty: 'Dusty Reed', hollis: 'Hollis Quill', pip: 'Pip', tumble: 'Tumble',
  sunny: 'Sunny Marlow', rosa: 'Rosa Driftwood', abe: 'Little Abe Sprocket', barnaby: 'Barnaby Gale', jinx: 'Jinx Tanner',
};
export const HELLO = [
  'Tom Finley sent you? Then any friend of Tom\'s gets a seat at my table.',
  'Well, look what the tide dragged in. Nice hat, stranger. Derby\'s coming up, the Coral Derby, biggest race on the warm water.',
  'You\'ve got the saddle for it, I see. Trouble is, a saddle needs a seahorse under it, and ours are spoken for. You\'ll have to catch your own.',
  'Wild tide stallions graze the shallows west of here. Skittish as a sneeze, and who can blame \'em. Treat \'em gentle. Dusty down at the Wet Barn can tell you what they can\'t resist.',
];
export const GRAPES = [
  'Sea grapes. Little green bubbles that grow on the rocks out on the flats. Sweet and tangy, and a wild stallion\'ll cross the whole lagoon for a mouthful.',
  'Pick the plump ones and leave the little ones to grow. Drop three bunches by the tall weed, then hide in it and wait.',
  'Move slow as a sunbeam. You scare \'em, they\'re gone, and you can\'t hardly blame \'em.',
];
export const LINES = {
  tame: 'It ain\'t mad at you, it\'s scared of you. Ride it out soft, and give it a grape when it settles.',   // Dusty, before the first try
  hollis: ['Kids keep asking for a pet sea snail. Can\'t say I blame \'em, they\'re good company and they never talk back.', 'But a pet ain\'t a toy. Bring one by, and we\'ll learn \'em how to keep it right.'],
  pip: 'Is it a boy snail or a girl snail?', tumble: 'It\'s a SNAIL snail.',
  kids: 'No sea grapes, those are for the stallions!',
  hat: 'That hat... nah. Couldn\'t be.',
  rosa: 'Comet gets the first brush, I get the second. That\'s ranch law.',
  abe: 'I\'m gonna win next year. Or the one after.',
  barnaby: 'Old Molasses is slow \'cause she\'s old. And she\'s earned it.',
  jinx: 'They jingle. That\'s all they\'re for.',
  supper: 'Derby\'s tomorrow. Tonight, we\'re just neighbours.',
  tom: 'Head for warm water. There\'s a place called Waterville, where folks ride the rolling shores on seahorses. Tell \'em Tom sent you.',
  dustyNext: 'Dusty down at the Wet Barn can tell you what they can\'t resist.',
};
export const RULES = ['Critters eat before cowpokes do.', 'Gentle hands, quiet voice.', 'Take some, leave some.', 'Everybody helps, everybody eats.', 'Win fair, lose kind.'];
export const RULES_TITLE = 'Ma Hattie\'s ranch rules';
// the goal '?' keeps, by step (the design's wording: its examples, else the beat's own line from its table)
export const GOALS = {
  arrive: 'Explore, meet the cowboys.',
  grapes: 'Find sea grapes on the flats.',
  catch: 'Drop grapes by tall seaweed and hide.',
  tame: 'Stay calm while it bucks until it trusts you.',
  rideback: 'Ride your stallion back to the Wet Barn.',
  care: 'Feed, brush and bed it down in the Wet Barn.',
  mend: 'Mending day: the ranch fixes corral #3 together.',
  derby: 'Saddle and bridle on; race the Coral Derby.',   // ch3 part 8: (the beat's own line)
  done: 'The blue ribbon hangs on the gate of corral #1.',
};

// how to lean while it bucks, and with what (the taming card, and '?' meanwhile)
const LEAN = 'Lean against each buck. Watch its head and tail.';
const leanWith = () => (matchMedia('(pointer: coarse)').matches ? 'Your right thumb leans: left, right, up and down.' : 'A, D, W and S lean, or the arrow keys.');

const CSS = `
body.map-waterville #quest.ch3 { display: flex; }
#story .ch3-p { display: block; margin: 0 0 5px; }
#story .ch3-p:last-child { margin-bottom: 0; }
#story .ch3-q { font-style: italic; color: #e6f6ff; }
#story .ch3-rules { margin: 2px 0 0; padding-left: 1.5em; }
#story .ch3-rules li { margin: 0 0 3px; }
#story.ch3-paged #story-text { max-height: calc(100dvh - 128px - var(--sat) - var(--sab)); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; pointer-events: auto; }
#ch3-nav { display: none; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; pointer-events: auto; }
#story.ch3-paged #ch3-nav { display: flex; }
#ch3-nav button { min-width: 48px; min-height: 44px; padding: 0 12px; border-radius: 999px; border: 2px solid rgba(255, 215, 102, 0.75); background: rgba(255, 255, 255, 0.08); color: #fff; font: 700 15px/1 inherit; font-family: inherit; touch-action: manipulation; cursor: pointer; }
#ch3-nav button:disabled { opacity: 0.28; cursor: default; }
#ch3-nav button.go2 { background: linear-gradient(180deg, #ffc163, var(--orange, #ff8a2b)); border-color: #fff; color: #06224a; }
#ch3-nav button { flex: none; }
#ch3-nav .ch3-dots { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; min-width: 0; }
#ch3-nav .ch3-dots i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: rgba(255, 255, 255, 0.3); }
#ch3-nav .ch3-dots i.on { background: var(--sun); }
#story.ch3-paged #story-x { width: 44px; height: 44px; }
`;

export function createCh3Story(C) {
  const { hud, audio, ch3, hooks } = C;
  const L = C.L || {};
  // metres: Ma Hattie's hello fires this near her, only with your head at the open surface (no deeper than HELLO_DEEP,
  // not under the pier's planks, not in or under the Wet Barn: she waves from the pier, so you must be able to see her);
  // an open card shuts this far from where it opened
  const TUNE = { HELLO_R: 16, HELLO_DEEP: 1, LEAVE_R: 14, PIER_HALF: 1.3 + 0.8, BARN_M: 1 };
  const $ = (id) => document.getElementById(id);
  const el = { card: $('story'), title: $('story-title'), text: $('story-text'), x: $('story-x'), quest: $('quest') };
  if (!$('ch3-css')) { const st = document.createElement('style'); st.id = 'ch3-css'; st.textContent = CSS; document.head.appendChild(st); }

  // ---------- the card ----------
  const nav = document.createElement('div');
  nav.id = 'ch3-nav';
  nav.innerHTML = '<button type="button" data-go="-1" aria-label="Back">&lsaquo;</button><span class="ch3-dots"></span><button type="button" data-go="1" aria-label="Next">&rsaquo;</button>';
  el.card.appendChild(nav);
  const dots = nav.querySelector('.ch3-dots'), prevB = nav.querySelector('[data-go="-1"]'), nextB = nav.querySelector('[data-go="1"]');
  // up: what the card shows now ({ kind: 'talk' | 'hello' | 'board' | 'goal' | 'say', who, x, z }), or null
  let up = null, pager = null, cardT = 0, active = false;
  const P = hooks.player;
  function show(title, html) {
    document.getElementById('toasts')?.replaceChildren();   // (a card opening clears the toasts that came just before it: nothing sits over it)
    el.title.textContent = title; el.text.innerHTML = html;
    el.card.classList.remove('hidden'); el.card.classList.remove('in'); void el.card.offsetWidth; el.card.classList.add('in');
    el.text.scrollTop = 0;
  }
  function hide() { up = null; pager = null; cardT = 0; el.card.classList.add('hidden'); el.card.classList.remove('ch3-paged'); }
  // (stay: a card that shuts only when it is tapped, never by swimming or riding away; ch3 part 10: a derby's result)
  function mark(kind, who, stay = false) { el.card.dataset.kind = kind; up = { kind, who: who || null, x: P ? P.pos.x : 0, z: P ? P.pos.z : 0, stay }; }
  function card(title, html, seconds = 0, kind = 'say', who = null) {
    pager = null; el.card.classList.remove('ch3-paged');
    show(title, html); cardT = seconds; mark(kind, who);
  }
  function showPage() {
    const p = pager.pages[pager.i], n = pager.pages.length, last = pager.i === n - 1;
    show(p.title, p.html);
    el.card.classList.add('ch3-paged');
    dots.innerHTML = n > 1 ? pager.pages.map((_, k) => `<i class="${k === pager.i ? 'on' : ''}"></i>`).join('') : '';
    prevB.disabled = pager.i === 0; prevB.style.visibility = n > 1 ? '' : 'hidden';
    nextB.innerHTML = last ? 'Close' : '&rsaquo;';
    nextB.classList.toggle('go2', last);
    nextB.setAttribute('aria-label', last ? 'Close' : 'Next');
  }
  function paged(pages, kind = 'say', who = null, opts = null) { pager = { pages, i: 0 }; cardT = 0; mark(kind, who, !!opts?.stay); showPage(); }
  // the next page, or shut on the last one (the card's own button, and BUBBLE while it reads TALK)
  function next() {
    if (!up) return;
    if (pager?.pages[pager.i]?.wait?.()) return;   // ch3 part 9: a page that waits on a pick (the baby's name tag)
    if (!pager || pager.i >= pager.pages.length - 1) { hide(); return; }
    pager.i++; showPage(); audio.stare?.();
  }
  nav.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b || !pager) return;
    e.preventDefault(); e.stopPropagation();
    if (+b.dataset.go > 0) { next(); return; }
    if (pager.i > 0) { pager.i--; showPage(); audio.stare?.(); }
  });
  el.x.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); hide(); });
  const say = (title, text, seconds = 0) => card(title, `<span class="ch3-p">${esc(text)}</span>`, seconds, 'say');

  // ---------- what is remembered ----------
  const has = (id) => ch3.s.talked.includes(id);
  function remember(...ids) {
    const add = ids.filter((id) => !has(id));
    if (add.length) ch3.patch({ talked: [...ch3.s.talked, ...add] });
    // 'arrive' -> 'grapes': Ma Hattie has said her hello and Dusty has told you about the grapes (in either order)
    if (ch3.s.step === 'arrive' && has('hello') && has('dusty')) { ch3.setStep('grapes'); glow(); }
  }
  // a tip: a toast, once ever (its id goes in ch3.talked)
  function tip(id, html) { if (has(id)) return false; remember(id); hud.toast(html); return true; }

  // ---------- the people ----------
  const q = (who, line) => ({ title: PEOPLE[who], html: `<span class="ch3-p ch3-q">"${esc(line)}"</span>` });
  function pagesFor(id) {
    const step = ch3.s.step;
    const sn = C.parts.snails?.pagesFor?.(id, q); if (sn) return sn;   // ch3 part 9: the snails given (or Old Wanderer's line, the baby)
    const own = C.parts.mend?.pagesFor?.(id, q); if (own) return own;   // ch3 part 7: mending day's words (js/mend.js)
    const race = C.parts.derby?.pagesFor?.(id, q); if (race !== undefined) return race;   // ch3 part 8: the derby's (null: no card, it has started the race)
    // (with a stallion of your own, "you'll have to catch your own" and how to catch one are behind you: one of the rules)
    if (id === 'hattie' && (step === 'rideback' || step === 'care' || step === 'done')) return [q('hattie', RULES[step === 'done' ? 4 : 0])];
    if (id === 'dusty' && ch3.ranch?.stallion) return [q('dusty', RULES[1])];
    switch (id) {
      case 'hattie': return step === 'derby' ? [q('hattie', LINES.supper)] : HELLO.map((t) => q('hattie', t));
      case 'dusty': return [...(step === 'catch' || step === 'tame' ? [q('dusty', LINES.tame)] : []), ...GRAPES.map((t) => q('dusty', t))];
      case 'hollis': return C.parts.snails?.hollisPages?.(q) || LINES.hollis.map((t) => q('hollis', t));   // ch3 part 9 fix: once any are given, his first line and the tank
      case 'pip': return [q('pip', LINES.pip), q('tumble', LINES.tumble)];
      case 'tumble': return [q('tumble', LINES.kids)];
      case 'sunny': return [q('sunny', LINES.hat)];
      case 'rosa': return [q('rosa', LINES.rosa)];
      case 'abe': return [q('abe', LINES.abe)];
      case 'barnaby': return [q('barnaby', LINES.barnaby)];
      case 'jinx': return [q('jinx', LINES.jinx)];
      default: return null;
    }
  }
  // TALK (the speech mark, BUBBLE, E): open their card; again while it is up: the next page, then shut
  function talkTo(id) {
    if (!active) return false;
    // while somebody's card is up, TALK reads on in it (whoever is nearest now): one card is never swapped for another
    // under a thumb, so Ma Hattie's hello, or anyone's, is read to its end or shut, never cut off
    if (up && (up.kind === 'talk' || up.kind === 'hello')) { next(); return true; }
    const pages = pagesFor(id);
    if (!pages) return false;
    paged(pages, 'talk', id);
    audio.stare?.();
    remember(id, ...(id === 'hattie' ? ['hello'] : []));   // (tapping Ma Hattie first is her hello too)
    return true;
  }
  function hello() {
    paged(HELLO.map((t) => q('hattie', t)), 'hello', 'hattie');
    audio.stare?.();
    remember('hello', 'hattie');
  }
  // the first ride on a wild one: Dusty's word and how to lean (js/tame.js holds the bucks back while this is up)
  function tameCard() {
    if (has('tip-tame')) return false;
    remember('tip-tame');
    paged([{ title: PEOPLE.dusty, html: `<span class="ch3-p ch3-q">"${esc(LINES.tame)}"</span><span class="ch3-p">${LEAN} <b>${leanWith()}</b></span>` }], 'tame');
    return true;
  }
  function readBoard() {
    if (!active) return false;
    if (up && up.kind === 'board') { hide(); return true; }
    paged([{ title: RULES_TITLE, html: `<ol class="ch3-rules">${RULES.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>` }], 'board');
    audio.stare?.();
    remember('board');
    return true;
  }

  // ---------- '?' : the goal ----------
  function goalText() { return GOALS[ch3.s.step] || GOALS.arrive; }
  function goalHtml() {
    if (ch3.s.step === 'tame') return `<span class="ch3-p">${esc(goalText())}</span><span class="ch3-p">${LEAN} ${leanWith()}</span>`;
    const step = ch3.s.step;
    if (step === 'mend' && C.parts.mend?.goalHtml) return `<span class="ch3-p">${esc(goalText())}</span>` + C.parts.mend.goalHtml(esc) + (C.parts.snails?.goalHtml?.(esc) || '');   // ch3 part 7: the jobs left (ch3 part 9 fix: and the snails found)
    let h = '';
    if (step === 'arrive' && !has('hello')) h += `<span class="ch3-p ch3-q">Tom: "${esc(LINES.tom)}"</span>`;
    else if (step === 'arrive') h += `<span class="ch3-p ch3-q">Ma Hattie: "${esc(LINES.dustyNext)}"</span>`;
    if (!(step === 'arrive' && has('hello'))) h += `<span class="ch3-p">${esc(goalText())}</span>`;
    if (step === 'done') h += C.parts.derby?.goalHtml?.(esc) || '';   // ch3 part 10: the derby board's races
    h += C.parts.snails?.goalHtml?.(esc) || '';   // ch3 part 9: the snails found
    return h;
  }
  let glowT = 0;
  function glow() { glowT = 6; el.quest?.classList.add('near'); }   // the goal has changed: '?' glows a while
  el.quest?.addEventListener('pointerdown', (e) => {
    if (!active) return;
    e.preventDefault(); e.stopPropagation();
    if (up && up.kind === 'goal') { hide(); return; }
    card('Waterville', goalHtml(), 0, 'goal');
    glowT = 0; el.quest.classList.remove('near');
  });

  // the rules board: its own mark, read only if tapped (no word on BUBBLE: nothing in the design names one)
  const board = L.pier?.board;
  let boardRow = false;
  function addBoard() {   // (at the dive's start: js/talk.js, which keeps the rows, is made after this part)
    if (boardRow || !board) return;
    boardRow = true;
    const at = new THREE.Vector3(board.x, -0.3, board.z + 1.2), top = new THREE.Vector3(board.x, board.y + 1.9, board.z);
    C.act.add({
      id: 'board', word: null, label: 'Read the rules board', glyph: 'board',
      near(p) { const dx = p.pos.x - at.x, dy = p.pos.y - at.y, dz = p.pos.z - at.z, d2 = dx * dx + dy * dy + dz * dz; return d2 < 36 ? Math.sqrt(d2) : null; },
      run() { readBoard(); },
      mark(out) { out.copy(top); return true; },
    });
  }

  // your head is up in the open air, where Ma Hattie, treading water off the pier, can be seen: the sea's own surface (not the Wet Barn's
  // air pocket, not a cave), not under the pier's planks, not over the barn's roof and platform
  const pier = L.pier, barn = L.wetBarn;
  function inOpenAir(p) {
    const x = p.pos.x, z = p.pos.z;
    if (p.surf !== 0 || p.cave || p.pos.y <= -TUNE.HELLO_DEEP) return false;
    if (barn && x > barn.x0 - TUNE.BARN_M && x < barn.x1 + TUNE.BARN_M && z > barn.z0 - TUNE.BARN_M && z < barn.z1 + TUNE.BARN_M) return false;
    if (pier && x > Math.min(pier.x0, pier.x1) && x < Math.max(pier.x0, pier.x1) && Math.abs(z - pier.z) < TUNE.PIER_HALF) return false;
    return true;
  }

  const api = {
    TUNE, PEOPLE,
    begin() {
      active = true;
      el.quest?.classList.add('ch3');
      el.quest?.setAttribute('aria-label', 'Show the goal');
      el.x?.setAttribute('aria-label', 'Close');
      addBoard();
    },
    end() { active = false; hide(); el.quest?.classList.remove('ch3', 'near'); },
    update(dt, p) {
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) hide(); }
      if (glowT > 0) { glowT -= dt; if (glowT <= 0) el.quest?.classList.remove('near'); }
      // a card shuts by itself once you have swum well away from where it opened
      if (up && !up.stay && (p.pos.x - up.x) ** 2 + (p.pos.z - up.z) ** 2 > TUNE.LEAVE_R * TUNE.LEAVE_R) hide();
      // Ma Hattie's first hello: the one card that opens untapped, once, near the pier
      if (!up && ch3.s.step === 'arrive' && !has('hello') && dt > 0 && hooks.playing?.() !== false && !p.leap && !p.floatUp && inOpenAir(p)) {
        const w = C.parts.cowboys?.where?.('hattie') || (L.pier ? { x: L.pier.x, z: L.pier.z } : null);
        if (w && (p.pos.x - w.x) ** 2 + (p.pos.z - w.z) ** 2 < TUNE.HELLO_R * TUNE.HELLO_R) hello();
      }
    },
    say, card, paged, hide, next, tip, talkTo, tameCard, readBoard, goalText, goalHtml, pagesFor, inOpenAir,
    // BUBBLE (or E) while somebody's card or the rules are up: read on, then shut (true = used; js/chapter3.js act())
    press() { if (!active || !up || (up.kind !== 'talk' && up.kind !== 'hello' && up.kind !== 'board')) return false; next(); return true; },
    get open() { return !!up; },
    get kind() { return up ? up.kind : null; },
    get speaker() { return up && (up.kind === 'talk' || up.kind === 'hello') ? up.who : null; },
    get page() { return pager ? pager.i : 0; }, get pages() { return pager ? pager.pages.length : up ? 1 : 0; },
  };
  C.say = say; C.card = card; C.paged = paged; C.tip = tip; C.goal = goalText;
  return api;
}
