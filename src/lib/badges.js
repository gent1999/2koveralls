// Artist badges: an achievement snapshot under the artist header.
// Each badge is earned from the backend statistics the profile already
// receives (never recalculated, never hardcoded per artist). A badge shows only
// when a figure behind it is known and above zero: "not yet researched" never
// earns a badge.
//
// To add a badge later (Grammy wins, No. 1s, Top 10s, Multi-Platinum…), append
// one entry: { key, label, graphic, tab, sort?, keys, earned(stats) -> count, title(n, atLeast) }.
// `keys` are the statistics it reads; `graphic` names a drawing in
// components/ref/ArtistBadges.jsx.
import { knownStat } from './artistPreview';

const val = (stats, k) => (knownStat(stats?.[k]) ? Number(stats[k].value) || 0 : 0);
const sum = (stats, keys) => keys.reduce((t, k) => t + val(stats, k), 0);
const count = (n, atLeast, one, many) => `${atLeast ? 'At least ' : ''}${n} ${n === 1 ? one : many}`;
const CERT_SORT = { key: 'level', dir: 'desc' };

// riaa_gold / riaa_platinum / riaa_diamond count each work once, at its current
// level, so "Gold or higher" adds the higher tiers.
export const BADGES = [
  { key: 'riaa', label: 'RIAA Certified', graphic: 'riaa', tab: 'certifications', sort: CERT_SORT,
    keys: ['riaa_certified_works', 'riaa_gold', 'riaa_platinum', 'riaa_diamond'],
    earned: (s) => Math.max(val(s, 'riaa_certified_works'), sum(s, ['riaa_gold', 'riaa_platinum', 'riaa_diamond'])),
    title: (n, a) => `${count(n, a, 'RIAA-certified work', 'RIAA-certified works')} on record.` },
  { key: 'gold', label: 'Gold Certified', graphic: 'gold', tab: 'certifications', sort: CERT_SORT,
    keys: ['riaa_gold', 'riaa_platinum', 'riaa_diamond'],
    earned: (s) => sum(s, ['riaa_gold', 'riaa_platinum', 'riaa_diamond']),
    title: (n, a) => `${count(n, a, 'work', 'works')} certified RIAA Gold or higher.` },
  { key: 'platinum', label: 'Platinum Certified', graphic: 'platinum', tab: 'certifications', sort: CERT_SORT,
    keys: ['riaa_platinum', 'riaa_diamond'],
    earned: (s) => sum(s, ['riaa_platinum', 'riaa_diamond']),
    title: (n, a) => `${count(n, a, 'work', 'works')} certified RIAA Platinum or higher.` },
  { key: 'diamond', label: 'Diamond Certified', graphic: 'diamond', tab: 'certifications', sort: CERT_SORT,
    keys: ['riaa_diamond'],
    earned: (s) => val(s, 'riaa_diamond'),
    title: (n, a) => `${count(n, a, 'work', 'works')} certified RIAA Diamond (10,000,000 units or more).` },
  { key: 'hot100', label: 'Billboard Hot 100', graphic: 'hot100', tab: 'hot100',
    keys: ['hot100_entries'],
    earned: (s) => val(s, 'hot100_entries'),
    title: (n, a) => `${count(n, a, 'song', 'songs')} on the Billboard Hot 100.` },
  { key: 'billboard200', label: 'Billboard 200', graphic: 'b200', tab: 'billboard200',
    keys: ['billboard200_entries'],
    earned: (s) => val(s, 'billboard200_entries'),
    title: (n, a) => `${count(n, a, 'project', 'projects')} on the Billboard 200.` },
];

/** The badges an artist has earned, in display order, with the count and its tooltip. */
export function earnedBadges(stats = {}) {
  return BADGES.map((b) => {
    const n = b.earned(stats || {});
    // research still in progress: the count is "at least" n (the badge itself is certain)
    const atLeast = b.keys.some((k) => knownStat(stats?.[k]) && stats[k].basis !== 'confirmed');
    return { ...b, n, tip: b.title(n, atLeast) };
  }).filter((b) => b.n > 0);
}
