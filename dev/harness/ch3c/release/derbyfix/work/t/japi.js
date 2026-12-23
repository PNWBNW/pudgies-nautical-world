    // The journal's pages. counts = { speciesId: how many caught }, records = { speciesId: heaviest catch in grams (0 or
    // missing: none yet) }, more = { firstDepth: { speciesId: metres down the first one was caught }, fresh: ids found
    // since the journal was last looked at (they wear a NEW ribbon), bait: squid kept }.
    // Everything else a page shows is on the species itself: name, rarity, band, habitat, blurb, tip, pts, wMin..wMax, bait.
    renderJournal(counts, records = {}, more = {}) {
      J.counts = counts || {}; J.records = records || {}; J.firstDepth = more.firstDepth || {};
      J.fresh = new Set(more.fresh || []); J.bait = more.bait || 0;
      closeDetail();
      renderHead(); renderTabs(); renderList();
    },
    // open or close the journal, with a short fade (none for people who ask for less motion)
    showJournal(open) {
      clearTimeout(J.closeT);
      const j = el.journal;
      if (open) {
        j.classList.remove('hidden', 'closing');
        el.jscroll.scrollTop = 0;
        void j.offsetWidth;
        j.classList.add('open');
        return;
      }
      closeDetail();
      j.classList.remove('open');
      if (calm()) { j.classList.add('hidden'); return; }
      j.classList.add('closing');
      J.closeT = setTimeout(() => { j.classList.add('hidden'); j.classList.remove('closing'); }, 190);
    },
    openEntry(id) { openDetail(id); },
    setPortraits(p) { portraits = p; },
    // a dot on the menu button: there is a new page to look at
    setMenuNew(on) { el.menu.classList.toggle('new', !!on); },
