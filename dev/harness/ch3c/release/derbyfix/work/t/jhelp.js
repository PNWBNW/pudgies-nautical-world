// ---------- the journal: which water each creature belongs to, and the small drawings its pages use ----------
export const ZONES = [
  { id: 'sunlit', name: 'Sunlit', where: 'the sunlit shallows', from: 0, to: 15 },
  { id: 'twilight', name: 'Twilight', where: 'the twilight water', from: 15, to: 45 },
  { id: 'dark', name: 'The dark', where: 'the dark', from: 45, to: 75 },
  { id: 'midnight', name: 'Midnight', where: 'the midnight water', from: 75, to: 100 },
];
const RARITY_RANK = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4 };
const overlap = (sp, z) => Math.max(0, Math.min(sp.band[1], z.to) - Math.max(sp.band[0], z.from));
// the zone most of its range lies in (its page is coloured for it), and every zone a fair part of its range reaches
const homeZone = (sp) => ZONES.reduce((best, z) => (overlap(sp, z) > overlap(sp, best) ? z : best), ZONES[0]);
const livesIn = (sp, z) => overlap(sp, z) >= 0.25 * (sp.band[1] - sp.band[0]);
const MEDAL = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h4l1.500 6h-3.500zM17 2h-4l-1.500 6h3.500z" fill="#ff5fa2"/><circle cx="12" cy="14.500" r="7" fill="#ffd23f" stroke="#c98a00" stroke-width="1.400"/><path d="M12 10.300l1.300 2.700 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z" fill="#fff6c9"/></svg>';
const GAUGE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v15" stroke="#2b7be0" stroke-width="2.600" stroke-linecap="round"/><path d="M6.500 13.500l5.500 6 5.500-6" fill="none" stroke="#2b7be0" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 3.500c2-1.300 3.500-1.300 5.300 0s3.400 1.300 5.400 0 3.300-1.300 5.300 0" fill="none" stroke="#5fd0f0" stroke-width="2.200" stroke-linecap="round"/></svg>';
const ZBAR = '<i class="z1"></i><i class="z2"></i><i class="z3"></i><i class="z4"></i>';
