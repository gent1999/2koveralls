// Artist badges: an achievement snapshot under the artist header.
// Each badge is earned from the backend statistics (or published records) the
// profile already receives (never recalculated, never hardcoded per artist). A badge shows only
// when a figure behind it is known and above zero: "not yet researched" never
// earns a badge.
//
// To add a badge later (Grammy wins, No. 1s, Top 10s, Multi-Platinum…), append
// one entry: { key, kicker?, label, graphic, tab, sort?, keys, earned(stats) -> count, title(n, atLeast) }
// or, for a badge read from records rather than statistics,
// { key, kicker?, label, graphic, tab, keys: [], fromRecords(profile) -> { n, tip, label? } | null }.
// `keys` are the statistics it reads; `graphic` names a drawing in
// components/ref/ArtistBadges.jsx.
import { knownStat } from './artistPreview';

const val = (stats, k) => (knownStat(stats?.[k]) ? Number(stats[k].value) || 0 : 0);
const sum = (stats, keys) => keys.reduce((t, k) => t + val(stats, k), 0);
const count = (n, atLeast, one, many) => `${atLeast ? 'At least ' : ''}${n} ${n === 1 ? one : many}`;
const CERT_SORT = { key: 'level', dir: 'desc' };

// riaa_gold / riaa_platinum / riaa_diamond count each work once, at its current
// level, so "Gold or higher" adds the higher tiers. No separate "RIAA Certified"
// badge: every certified work is Gold or higher, so Gold already says it.
// Award-body badges (Grammy, BET): earned with at least one published win of that
// body (any role: artist, featured, producer, songwriter…); nominations alone do not.
const AWARD_SORT = { key: 'result', dir: 'desc' };
const awardBadge = (key, kicker, isOrg, bodyName) => ({ key, kicker, label: 'Award Winner', graphic: key, tab: 'awards', sort: AWARD_SORT,
  keys: [],
  fromRecords: (d) => {
    const recs = (d?.awards || []).filter((a) => isOrg(String(a.organization || '').trim()));
    const wins = recs.filter((a) => a.result === 'won');
    if (!wins.length) return null;
    const noms = recs.length - wins.length;
    return { n: wins.length, label: wins.length === 1 ? 'Award Winner' : `${wins.length}× Winner`,
      tip: `${wins.length} ${bodyName} ${wins.length === 1 ? 'win' : 'wins'}${noms > 0 ? `, ${noms} more ${noms === 1 ? 'nomination' : 'nominations'}` : ''}.` };
  } });

export const BADGES = [
  { key: 'gold', kicker: 'RIAA', label: 'Gold Certified', graphic: 'gold', tab: 'certifications', sort: CERT_SORT,
    keys: ['riaa_gold', 'riaa_platinum', 'riaa_diamond'],
    earned: (s) => sum(s, ['riaa_gold', 'riaa_platinum', 'riaa_diamond']),
    title: (n, a) => `${count(n, a, 'work', 'works')} certified RIAA Gold or higher.` },
  { key: 'platinum', kicker: 'RIAA', label: 'Platinum Certified', graphic: 'platinum', tab: 'certifications', sort: CERT_SORT,
    keys: ['riaa_platinum', 'riaa_diamond'],
    earned: (s) => sum(s, ['riaa_platinum', 'riaa_diamond']),
    title: (n, a) => `${count(n, a, 'work', 'works')} certified RIAA Platinum or higher.` },
  { key: 'diamond', kicker: 'RIAA', label: 'Diamond Certified', graphic: 'diamond', tab: 'certifications', sort: CERT_SORT,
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
  // XXL: a published XXL honor (Freshman Class, any distinction) or an XXL Awards
  // win; nominations alone do not earn it. Reads the honors / awards records.
  { key: 'xxl', kicker: 'XXL', label: 'Freshman Class', graphic: 'xxl', tab: 'awards',
    keys: [],
    fromRecords: (d) => {
      const isXxl = (org) => /^xxl\b/i.test(String(org || '').trim());
      const fresh = (d?.honors || []).filter((h) => isXxl(h.organization) || /^xxl freshman/i.test(h.program || ''));
      const wins = (d?.awards || []).filter((a) => isXxl(a.organization) && a.result === 'won');
      if (!fresh.length && !wins.length) return null;
      const years = [...new Set(fresh.map((h) => h.year).filter(Boolean))].sort();
      const tip = [
        ...fresh.map((h) => `${h.program}${h.year ? ` ${h.year}` : ''}${h.distinction ? ` (${h.distinction})` : ''}.`),
        ...(wins.length ? [`${wins.length} XXL Awards ${wins.length === 1 ? 'win' : 'wins'}.`] : []),
      ].join(' ');
      return { n: fresh.length + wins.length, tip, ...(fresh.length ? (years.length ? { label: `Freshman Class ${years.map((y) => `'${String(y).slice(-2)}`).join(', ')}` } : {}) : { label: 'Award Winner' }) };
    } },
  awardBadge('grammy', 'Grammy', (o) => /^(?!latin).*\bgrammy/i.test(o), 'Grammy Award'),
  awardBadge('bet', 'BET', (o) => /^bet\b/i.test(o), 'BET Award'),
];

/** The badges an artist has earned, in display order, with the count and its tooltip.
 *  stats: the profile statistics; records: the profile itself (honors, awards). */
export function earnedBadges(stats = {}, records = {}) {
  return BADGES.map((b) => {
    if (b.fromRecords) { const r = b.fromRecords(records); return r ? { ...b, ...r } : { ...b, n: 0 }; }
    const n = b.earned(stats || {});
    // research still in progress: the count is "at least" n (the badge itself is certain)
    const atLeast = b.keys.some((k) => knownStat(stats?.[k]) && stats[k].basis !== 'confirmed');
    return { ...b, n, tip: b.title(n, atLeast) };
  }).filter((b) => b.n > 0);
}
