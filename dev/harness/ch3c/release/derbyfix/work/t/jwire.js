  // ---------- the journal: a field guide with a page for every creature ----------
  let portraits = null;   // js/portrait.js: stills of the 3D models, and one that turns in the detail view
  const J = { counts: {}, records: {}, firstDepth: {}, fresh: new Set(), bait: 0, tab: 'all', sort: 'depth', list: [], detail: null, closeT: 0 };
  const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const TABS = [{ id: 'all', name: 'All' }, ...ZONES, { id: 'squid', name: 'Squid & bait' }];
  const SORTS = { depth: 'Shallowest first', rarity: 'Rarest first', found: 'Found first' };
  const inTab = (sp, tab) => (tab === 'all' ? true : tab === 'squid' ? !!sp.bait : livesIn(sp, ZONES.find((z) => z.id === tab)));
  const found = (sp) => (J.counts[sp.id] || 0) > 0;
  const m = (n) => n.toLocaleString('en-US');
  function picture(sp) {
    let url = null;
    try { url = portraits ? portraits.get(sp.id) : null; } catch (_) { url = null; }
    return url ? `<img class="pimg" src="${url}" alt="" draggable="false">` : fishIcon(sp);
  }
  // your heaviest catch, and where it sits between the lightest and heaviest this kind grows
  function recordBlock(sp) {
    const rec = J.records[sp.id] || 0, at = Math.min(1, Math.max(0, (rec - sp.wMin) / (sp.wMax - sp.wMin)));
    return `<div class="rec${rec ? '' : ' none'}"><div class="rtop">${MEDAL}<span class="lbl">Record</span><b>${rec ? fmtGrams(rec) : 'not weighed yet'}</b></div>`
      + `<div class="wbar"><i style="width:${(at * 100).toFixed(1)}%"></i>${rec ? `<u style="left:${(at * 100).toFixed(1)}%"></u>` : ''}</div>`
      + `<div class="ends"><span>${fmtGrams(sp.wMin)}</span><span>${fmtGrams(sp.wMax)}</span></div></div>`;
  }
  // the depths it lives at, marked on the whole dive from the surface to 100 m
  function depthBlock(sp) {
    return `<div class="dep"><div class="rtop">${GAUGE}<span class="lbl">Depth</span><b>${sp.band[0]} to ${sp.band[1]} m</b></div>`
      + `<div class="zbar">${ZBAR}<u style="left:${sp.band[0]}%;width:${sp.band[1] - sp.band[0]}%"></u></div>`
      + `<div class="ends"><span>surface</span><span>100 m</span></div></div>`;
  }
  const baitNote = `<span class="baitnote">${BAIT}+1 bait each</span>`;
  function cardHTML(sp) {
    const z = homeZone(sp), n = J.counts[sp.id] || 0, fresh = J.fresh.has(sp.id);
    if (!n) {
      return `<article class="jcard unknown z-${z.id}" data-id="${sp.id}" role="button" tabindex="0" aria-label="Not found yet: something in ${z.where}">`
        + `<div class="jport">${picture(sp)}</div>`
        + `<div class="jbody"><div class="n">???</div><div class="m">Somewhere in ${z.where}, ${z.from} to ${z.to} m</div>${z.from >= 12 ? '<div class="need">Needs the Scuba Suit</div>' : ''}</div></article>`;
    }
    return `<article class="jcard z-${z.id}${fresh ? ' fresh' : ''}" data-id="${sp.id}" role="button" tabindex="0" aria-label="${esc(sp.name)}: open the full page">`
      + `<div class="jport">${picture(sp)}<span class="jzone">${z.name}</span>${fresh ? '<span class="jnew">NEW</span>' : ''}</div>`
      + `<div class="jbody"><div class="jname"><span class="n">${esc(sp.name)}</span><span class="r ${sp.rarity}">${sp.rarity}</span></div>`
      + `<div class="m"><span>${esc(sp.habitat)}</span><span>Caught ${m(n)}</span><span>${sp.pts} pts</span>${sp.bait ? baitNote : ''}</div>`
      + `<div class="jfacts">${recordBlock(sp)}${depthBlock(sp)}</div>`
      + `<p class="d">${esc(sp.blurb)}</p><p class="d tip"><b>Tip</b>${esc(sp.tip)}</p></div></article>`;
  }
  function renderTabs() {
    el.jtabs.innerHTML = TABS.map((t) => {
      const all = SPECIES.filter((sp) => inTab(sp, t.id)), got = all.filter(found).length;
      const fresh = all.some((sp) => J.fresh.has(sp.id));
      return `<button type="button" class="jtab t-${t.id}${t.id === J.tab ? ' on' : ''}${fresh ? ' fresh' : ''}" data-tab="${t.id}" aria-pressed="${t.id === J.tab}"><i></i>${t.name}<small>${got}/${all.length}</small></button>`;
    }).join('');
  }
  function renderList() {
    const all = SPECIES.filter((sp) => inTab(sp, J.tab));
    const list = all.slice();
    if (J.sort === 'rarity') list.sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || a.index - b.index);
    if (J.sort === 'found') list.sort((a, b) => found(b) - found(a) || a.index - b.index);
    J.list = list.map((sp) => sp.id);
    const got = all.filter(found).length, zone = ZONES.find((z) => z.id === J.tab);
    const head = J.tab === 'all' ? ['Every creature', `${all.length} kinds, from the surface to the trench`]
      : J.tab === 'squid' ? ['Squid & bait', `${got} of ${all.length} found`]
        : [zone.name, `${zone.from} to ${zone.to} m &middot; ${got} of ${all.length} found`];
    el.jsection.innerHTML = `<div class="jsec"><h3>${head[0]}</h3><span>${head[1]}</span></div><button type="button" id="jsort" aria-label="Change the order">${SORTS[J.sort]}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v15m0 0l-3.500-4m3.500 4l3.500-4M17 20V5m0 0l-3.500 4m3.500-4l3.500 4" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    const bait = J.tab !== 'squid' ? '' : `<div class="jbait"><div class="count">${BAIT}<b>${m(J.bait)}</b><span>bait</span></div>`
      + '<p><b>Every squid you catch is kept as bait, one each.</b> They paint themselves to match the water: watch for a shimmer with eyes, break the disguise with the headlamp or a bubble ring, and mind the ink.</p></div>';
    el.jgrid.innerHTML = bait + list.map(cardHTML).join('');
  }
  function renderHead() {
    const got = SPECIES.filter(found).length;
    el.jcount.textContent = `${got} of ${SPECIES.length} found`;
    el.jbarfill.style.width = (got / SPECIES.length) * 100 + '%';
    el.jbarfill.parentElement.classList.toggle('full', got === SPECIES.length);
  }
  function closeDetail() {
    if (!J.detail) return;
    J.detail = null;
    portraits?.stop();
    el.jdetail.classList.add('hidden');
    el.jdetail.innerHTML = '';
  }
  function openDetail(id) {
    const sp = SPECIES.find((s) => s.id === id);
    if (!sp) return;
    J.detail = id;
    const z = homeZone(sp), n = J.counts[sp.id] || 0, fresh = J.fresh.has(sp.id), at = J.list.indexOf(id), first = J.firstDepth[sp.id];
    const nav = J.list.length > 1 ? `<button type="button" class="dnav prev" data-go="-1" aria-label="The page before"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
      + `<button type="button" class="dnav next" data-go="1" aria-label="The next page"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : '';
    const stage = `<div class="dstage z-${z.id}${n ? '' : ' unknown'}">${picture(sp)}<canvas id="jspin" aria-hidden="true"></canvas>`
      + `<span class="jzone">${z.name}</span>${n && fresh ? '<span class="jnew">NEW</span>' : ''}${nav}${at >= 0 ? `<span class="dpage">${at + 1} / ${J.list.length}</span>` : ''}</div>`;
    const back = '<button type="button" id="jdback" class="pill">All pages</button>';
    let info;
    if (!n) {
      info = `<div class="dhead"><div><h3>???</h3><div class="m">Not found yet</div></div>${back}</div>`
        + `<p class="d lead">Something lives in ${z.where}, ${z.from} to ${z.to} m down, that you have not caught yet.</p>`
        + `<div class="dep"><div class="rtop">${GAUGE}<span class="lbl">Look in</span><b>${z.name}</b></div><div class="zbar">${ZBAR}<u style="left:${z.from}%;width:${z.to - z.from}%"></u></div><div class="ends"><span>surface</span><span>100 m</span></div></div>`
        + (z.from >= 12 ? '<div class="tipbox"><b>Too deep for a snorkel</b><p>You need the Scuba Suit to get down there.</p></div>' : '');
    } else {
      const tiles = [[m(n), 'caught'], [sp.pts, 'points each']];
      if (first > 0) tiles.push([first + ' m', 'first caught at']);
      if (sp.bait) tiles.push(['+1', 'bait each']);
      info = `<div class="dhead"><div><h3>${esc(sp.name)}</h3><div class="m"><span class="r ${sp.rarity}">${sp.rarity}</span><span>${esc(sp.habitat)}</span></div></div>${back}</div>`
        + `<div class="jfacts">${recordBlock(sp)}${depthBlock(sp)}</div>`
        + `<div class="dtiles">${tiles.map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>`
        + `<p class="d lead">${esc(sp.blurb)}</p>`
        + `<div class="tipbox"><b>How to catch it</b><p>${esc(sp.tip)}</p></div>`;
    }
    el.jdetail.innerHTML = stage + `<div class="dinfo">${info}</div>`;
    el.jdetail.classList.remove('hidden');
    el.jdetail.querySelector('.dinfo').scrollTop = 0;
    // the model itself, turning slowly; the still stays underneath if that cannot be had
    const cv = el.jdetail.querySelector('#jspin');
    let turning = false;
    try { turning = !!portraits && portraits.spin(sp.id, cv, { still: calm() }); } catch (_) { turning = false; }
    el.jdetail.querySelector('.dstage').classList.toggle('live', turning);
  }
  el.journal.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab], #jsort, .jcard, #jdback, .dnav');
    if (!t) return;
    if (t.dataset.tab) { J.tab = t.dataset.tab; renderTabs(); renderList(); el.jscroll.scrollTop = 0; t.blur(); }
    else if (t.id === 'jsort') { const k = Object.keys(SORTS); J.sort = k[(k.indexOf(J.sort) + 1) % k.length]; renderList(); }
    else if (t.id === 'jdback') closeDetail();
    else if (t.classList.contains('dnav')) { const i = J.list.indexOf(J.detail), n = J.list.length; openDetail(J.list[(i + +t.dataset.go + n) % n]); }
    else if (t.dataset.id) openDetail(t.dataset.id);
  });
  el.journal.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('jcard')) { e.preventDefault(); openDetail(e.target.dataset.id); }
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || el.journal.classList.contains('hidden')) return;
    if (J.detail) closeDetail(); else $('jclose').click();
  });
