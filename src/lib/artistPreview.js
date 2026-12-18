// Overview dashboard previews: which (at most) five records each panel shows.
// Pure functions over the existing /artists/:slug payload -- no extra data, no
// fabricated rows; counts always come from the complete lists, not the preview.

export const PREVIEW = 5;

const missing = (v) => v === null || v === undefined || v === '';
/** Comparator helper: nulls/empties always last, whatever the direction. */
function by(get, dir = 'asc') {
  return (x, y) => {
    const a = get(x); const b = get(y);
    if (missing(a) && missing(b)) return 0;
    if (missing(a)) return 1;
    if (missing(b)) return -1;
    const c = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'en', { numeric: true });
    return dir === 'asc' ? c : -c;
  };
}
const chain = (...cmps) => (x, y) => { for (const c of cmps) { const r = c(x, y); if (r) return r; } return 0; };
const top = (rows, cmp, n = PREVIEW) => [...(rows || [])].sort(cmp).slice(0, n);

/** Most recent releases first; a deluxe/alternate edition is skipped when its parent release is listed. */
export function recentReleases(rows, n = PREVIEW) {
  const ids = new Set((rows || []).map((r) => r.id));
  return top((rows || []).filter((r) => !(r.parent_release_id && ids.has(r.parent_release_id))), chain(by((r) => r.date, 'desc'), by((r) => r.title)), n);
}

/** Most recent songs (used only when the profile already holds every song). */
export function recentSongs(rows, n = PREVIEW) {
  return top(rows, chain(by((s) => s.date, 'desc'), by((s) => s.title)), n);
}

/** Best peak first, then longest run, then earliest debut. */
export function topChart(rows, n = PREVIEW) {
  return top(rows, chain(by((r) => r.peak_position), by((r) => r.weeks_on_chart, 'desc'), by((r) => r.debut_date), by((r) => r.title)), n);
}

const certRank = (c) => (c.level === 'gold' ? 0.5 : c.multiplier || (c.level === 'diamond' ? 10 : 1));
/**
 * Highest-certified works: current levels only (the server marks the level that
 * counts), one row per work (RIAA preferred), strongest level first, then units.
 */
export function topCerts(rows, n = PREVIEW) {
  const best = new Map();
  for (const c of (rows || []).filter((x) => x.is_current)) {
    const k = `${c.work_type}:${c.work_id}`;
    const prev = best.get(k);
    // RIAA preferred; otherwise the highest level the work holds
    const better = !prev || (c.body === 'riaa') > (prev.body === 'riaa') || ((c.body === 'riaa') === (prev.body === 'riaa') && (certRank(c) > certRank(prev) || (certRank(c) === certRank(prev) && (c.units || 0) > (prev.units || 0))));
    if (better) best.set(k, c);
  }
  return top([...best.values()], chain(by(certRank, 'desc'), by((c) => c.units, 'desc'), by((c) => c.title)), n);
}

// Award significance: the major televised / industry awards first.
const ORG_RANK = [/grammy/i, /billboard music/i, /american music/i, /^bet awards?$|^bet$/i, /mtv video music/i, /bet hip hop/i, /iheartradio/i, /soul train/i, /juno/i, /brit/i];
const orgRank = (o) => { const i = ORG_RANK.findIndex((re) => re.test(o || '')); return i < 0 ? ORG_RANK.length : i; };
/** Wins before nominations, then award significance, then most recent. Honors fill any space left. */
export function topAwards(awards, honors, n = PREVIEW) {
  const a = top(awards, chain(by((r) => (r.result === 'won' ? 0 : 1)), by((r) => orgRank(r.organization)), by((r) => r.year, 'desc'), by((r) => r.category)), n)
    .map((r) => ({ ...r, kind: 'award' }));
  if (a.length >= n) return a;
  const h = top(honors, chain(by((r) => r.year, 'desc'), by((r) => r.program)), n - a.length).map((r) => ({ ...r, kind: 'honor' }));
  // a win outranks an honor; an honor outranks a nomination
  return [...a.filter((r) => r.result === 'won'), ...h, ...a.filter((r) => r.result !== 'won')];
}

/** First-week reports only (other periods are never shown as first-week sales). */
export const firstWeekRows = (rows) => (rows || []).filter((x) => x.period === 'first_week');
/** The figure a first week is ranked and shown by: album-equivalent units, or pure sales where only those were reported. */
export const firstWeekUnits = (x) => x.equivalent_units ?? x.pure_sales ?? null;
/** Biggest first weeks first. */
export function topSales(rows, n = PREVIEW) {
  return top(firstWeekRows(rows), chain(by(firstWeekUnits, 'desc'), by((x) => x.release_date, 'desc')), n);
}

/** The latest measurement of each platform/metric/subject (never summed), largest first. */
export const STREAM_METRICS = { spotify: 'total_streams', youtube: 'views' };
/** Song streams: one row per song with its latest Spotify streams and YouTube views (unknown = null, never 0). */
export function songStreams(rows) {
  const songs = new Map();
  for (const x of rows || []) {
    if (x.work_type !== 'song' || STREAM_METRICS[x.platform] !== x.metric) continue;
    const s = songs.get(x.work_id) || { id: x.work_id, work: x.work, title: x.title, version: x.version, cover_url: x.cover_url, spotify: null, youtube: null };
    const cur = s[x.platform];
    if (!cur || String(x.measured_on) > String(cur.measured_on)) s[x.platform] = { value: x.value, measured_on: x.measured_on };
    songs.set(x.work_id, s);
  }
  return [...songs.values()];
}
/** everything that is not a song's streams or views (artist listeners, followers, release figures...) */
export const otherStreams = (rows) => (rows || []).filter((x) => !(x.work_type === 'song' && STREAM_METRICS[x.platform] === x.metric));
const leading = (s) => Math.max(s.spotify?.value ?? -1, s.youtube?.value ?? -1);
export function topStreams(rows, n = PREVIEW) {
  return top(songStreams(rows), chain(by(leading, 'desc'), by((s) => s.title, 'asc')), n);
}
export function latestStreams(rows, n = PREVIEW) {
  const latest = new Map();
  for (const x of rows || []) {
    const k = `${x.platform}|${x.metric}|${x.work_type || 'artist'}:${x.work_id || ''}|${x.territory || ''}`;
    const p = latest.get(k);
    if (!p || String(x.measured_on || '') > String(p.measured_on || '')) latest.set(k, x);
  }
  return top([...latest.values()], chain(by((x) => x.value, 'desc'), by((x) => x.measured_on, 'desc')), n);
}

/** Labels and groups together: current first, then the most recent start. */
export function labelRows(labels, groups, members) {
  return [
    ...(labels || []).map((l) => ({ key: `l${l.id}`, kind: 'label', label_id: l.label_id, name: l.name, slug: l.slug, rel: l.affiliation_type, status: l.status, from: l.start_date, fromP: l.start_date_precision, to: l.end_date, toP: l.end_date_precision })),
    ...(groups || []).map((g) => ({ key: `g${g.id}`, kind: 'group', artist: g.artist, rel: 'member_of', status: g.status, from: g.start_date, fromP: g.start_date_precision, to: g.end_date, toP: g.end_date_precision })),
    ...(members || []).map((m) => ({ key: `m${m.id}`, kind: 'member', artist: m.artist, rel: 'member', status: m.status, from: m.start_date, fromP: m.start_date_precision, to: m.end_date, toP: m.end_date_precision })),
  ];
}
export function topLabels(rows, n = PREVIEW) {
  return top(rows, chain(by((r) => (r.status === 'current' ? 0 : 1)), by((r) => r.from, 'desc'), by((r) => r.name || r.artist?.name)), n);
}

/** Most recently checked sources first. */
export function recentSources(rows, n = PREVIEW) {
  return top(rows, chain(by((s) => s.accessed_on, 'desc'), by((s) => s.title || s.publisher || s.url)), n);
}

// ── Career Highlights ──
// tab: where a click goes; sort: the ordering applied on arrival (the tab's own table sort)
const FIXED = [
  { key: 'hot100_entries', label: 'Hot 100 Entries', tab: 'hot100' },
  { key: 'billboard200_entries', label: 'Billboard 200 Entries', tab: 'billboard200' },
  { key: 'riaa_certified_works', label: 'RIAA Certifications', tab: 'certifications', sort: { key: 'level', dir: 'desc' } },
  { key: 'riaa_certified_units', label: 'Certified Units', tab: 'certifications', units: true, sort: { key: 'units', dir: 'desc' } },
];
// the fifth slot: the first of these with a known, nonzero value
const DYNAMIC = [
  { key: 'grammy_wins', label: 'Grammy Wins', one: 'Grammy Win', tab: 'awards', sort: { key: 'result', dir: 'desc' } },
  { key: 'hot100_number_ones', label: 'No. 1 Hot 100 Songs', one: 'No. 1 Hot 100 Song', tab: 'hot100', sort: { key: 'pk', dir: 'asc' } },
  { key: 'billboard200_number_ones', label: 'No. 1 Albums', one: 'No. 1 Album', tab: 'billboard200', sort: { key: 'pk', dir: 'asc' } },
  { key: 'hot100_top10', label: 'Hot 100 Top 10 Hits', one: 'Hot 100 Top 10 Hit', tab: 'hot100', sort: { key: 'pk', dir: 'asc' } },
  { key: 'grammy_nominations', label: 'Grammy Nominations', one: 'Grammy Nomination', tab: 'awards', sort: { key: 'year', dir: 'desc' } },
];

export const knownStat = (s) => !!s && s.basis !== 'unknown' && s.value !== null && s.value !== undefined;

/** Four fixed headline statistics plus the first known, nonzero one from DYNAMIC. */
export function pickHighlights(stats = {}) {
  const dyn = DYNAMIC.find((c) => knownStat(stats[c.key]) && Number(stats[c.key].value) > 0);
  return [...FIXED, ...(dyn ? [dyn] : [])].map((c) => ({ ...c, s: stats[c.key] }));
}

