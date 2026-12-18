// Label & collective logos (separate from the achievement badges in lib/badges.js).
//
// To add a logo: drop a PNG in src/assets/badges/ named after the organization,
// e.g. "atlantic-records.png", "cactus_jack_logo.png", "quality-control.png".
// It is matched to the label profile by its slug: case, "-", "_", a trailing
// "logo" and a trailing generic word (Records, Entertainment, Music…) are ignored,
// so "cactus_jack_logo" finds the "cactus-jack-records" profile. A trimmed WebP copy
// with the same name in badges/web/labels/ is used when present (smaller download).
// When a file name can't be matched by slug, map the label's id in BY_ID below.
// Nothing here is per artist: an artist shows a logo because one of their
// affiliations points at that organization.
const PNG = import.meta.glob(['../assets/badges/*.png', '!../assets/badges/{bb_*,riaa_*,bet_logo,grammys_logo,xxl}.png'], { eager: true, query: '?url', import: 'default' });
const WEB = import.meta.glob('../assets/badges/web/labels/*.webp', { eager: true, query: '?url', import: 'default' });

/** Label id -> file name (without extension), for files whose name doesn't match the slug. */
const BY_ID = {};

const GENERIC = /(records|recordings|entertainment|music|musicgroup|group|label|labels|inc|llc|worldwide|global)$/;
const fold = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const keys = (s) => { const k = fold(s); const g = k.replace(GENERIC, ''); return g && g !== k ? [k, g] : [k]; };
const base = (p) => p.split('/').pop().replace(/\.[a-z]+$/i, '');

const FILES = new Map(); // file name -> url (WebP preferred)
for (const [p, url] of Object.entries(PNG)) FILES.set(base(p), url);
for (const [p, url] of Object.entries(WEB)) FILES.set(base(p), url);
const BY_KEY = new Map();
for (const name of FILES.keys()) for (const k of keys(name.replace(/[-_ ]?logo$/i, ''))) if (k && !BY_KEY.has(k)) BY_KEY.set(k, name);

/** Logo URL for a label/collective ({label_id | id, slug, name}), or null. */
export function labelLogo(l) {
  if (!l) return null;
  const id = l.label_id ?? l.id;
  if (BY_ID[id] && FILES.has(BY_ID[id])) return FILES.get(BY_ID[id]);
  for (const k of [...keys(l.slug), ...keys(l.name)]) if (BY_KEY.has(k)) return FILES.get(BY_KEY.get(k));
  return null;
}

// Header order: the distinctive affiliations first, major parents last. Collectives
// and imprints lead; a label that is the parent of another current affiliation, a
// major or a distributor goes after it; ties go to the smaller roster (the more
// distinctive organization), then the name.
const KIND_RANK = { collective: 0, imprint: 1, joint_venture: 1, independent: 2, other: 3, distributor: 4, major: 5 };
const TYPE_RANK = { collective: 0, imprint: 0, joint_venture: 1, recording: 1, other: 2, distribution: 3 };
export function orderAffiliations(list = []) {
  const parents = new Set(list.map((l) => l.parent_label_id).filter(Boolean));
  const rank = (l) => [parents.has(l.label_id) ? 1 : 0, Math.max(KIND_RANK[l.kind] ?? 3, TYPE_RANK[l.affiliation_type] ?? 2), l.roster_size ?? 0];
  return [...list].sort((a, b) => { const x = rank(a); const y = rank(b); for (let i = 0; i < x.length; i += 1) if (x[i] !== y[i]) return x[i] - y[i]; return a.name.localeCompare(b.name); });
}
