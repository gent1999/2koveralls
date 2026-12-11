// Public reference database: API access + shared formatting.
// All figures come from Server2K (/api/reference); nothing is calculated here
// beyond display formatting (dates, numbers, certification names).
const API_URL = import.meta.env.VITE_API_URL;

// Rehearsal review only: the API may serve draft research (preview). The reviewer
// can switch to the strict public view; production never offers preview.
export const MODE_KEY = 'refViewMode';
export const viewMode = () => { try { return localStorage.getItem(MODE_KEY) || 'preview'; } catch { return 'preview'; } };

const cache = new Map();
const CACHE_MS = 60_000;

/** GET /api/reference<path>; small in-memory cache so back/forward navigation is instant. */
export async function refGet(path, { fresh = false } = {}) {
  const sep = path.includes('?') ? '&' : '?';
  const url = `${API_URL}/api/reference${path}${viewMode() === 'published' ? `${sep}mode=published` : ''}`;
  const hit = cache.get(url);
  if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const res = await fetch(url);
  if (res.status === 404) { const e = new Error('Not found'); e.status = 404; throw e; }
  const body = await res.json().catch(() => null);
  if (res.status === 301 && body?.redirect) { const e = new Error('Moved'); e.status = 301; e.redirect = body.redirect; throw e; }
  if (!res.ok) { const e = new Error(body?.message || 'Request failed'); e.status = res.status; throw e; }
  cache.set(url, { at: Date.now(), data: body });
  return body;
}

// ── Formatting ──────────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A partial date ({date:'2019-08-09', precision:'day'|'month'|'year'} or 'YYYY-MM-DD' strings). */
export function fmtDate(d, precision, { long = false } = {}) {
  if (!d) return null;
  if (typeof d === 'object') { precision = d.precision; d = d.date; }
  const s = String(d).slice(0, 10);
  const [y, m, day] = s.split('-').map(Number);
  if (!y) return null;
  const mn = (long ? MONTHS_LONG : MONTHS)[(m || 1) - 1];
  if (precision === 'year') return String(y);
  if (precision === 'month') return `${mn} ${y}`;
  return `${mn} ${day}, ${y}`;
}
export const yearOf = (d) => (d ? String(typeof d === 'object' ? d.date : d).slice(0, 4) : null);

/** Age in whole years from a day-precision birth date (to a death date if any). */
export function ageOf(birth, death) {
  if (!birth || birth.precision !== 'day') return null;
  const b = new Date(`${birth.date}T00:00:00Z`);
  const e = death?.date ? new Date(`${death.date}T00:00:00Z`) : new Date();
  let a = e.getUTCFullYear() - b.getUTCFullYear();
  if (e.getUTCMonth() < b.getUTCMonth() || (e.getUTCMonth() === b.getUTCMonth() && e.getUTCDate() < b.getUTCDate())) a -= 1;
  return a;
}

export const num = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('en-US'));
/** 60500000 -> "60.5M" for compact cells; full figure stays in the title attribute. */
export function compact(n) {
  if (n === null || n === undefined) return '—';
  const v = Number(n);
  if (v >= 1e9) return `${+(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `${+(v / 1e6).toFixed(1)}M`;
  if (v >= 1e4) return `${+(v / 1e3).toFixed(1)}K`;
  return v.toLocaleString('en-US');
}

export const RELEASE_TYPES = {
  studio_album: 'Album', mixtape: 'Mixtape', ep: 'EP', single: 'Single', compilation: 'Compilation',
  live: 'Live', soundtrack: 'Soundtrack', other: 'Other',
};
export const RELEASE_TYPES_PLURAL = {
  studio_album: 'Albums', mixtape: 'Mixtapes', ep: 'EPs', single: 'Singles', compilation: 'Compilations',
  live: 'Live', soundtrack: 'Soundtracks', other: 'Other',
};
export const releaseType = (t) => RELEASE_TYPES[t] || t;

/** RIAA-style level: Gold, Platinum, 3× Platinum, Diamond. */
export function certLevel(c) {
  if (!c) return null;
  if (c.level === 'gold') return 'Gold';
  if (c.level === 'diamond') return c.multiplier && c.multiplier > 10 ? `${c.multiplier}× Diamond` : 'Diamond';
  if (c.level === 'platinum') return !c.multiplier || c.multiplier === 1 ? 'Platinum' : `${c.multiplier}× Platinum`;
  return c.level;
}
export const certClass = (c) => (c?.level === 'gold' ? 'text-[#d4a72c]' : c?.level === 'diamond' ? 'text-sky-200' : 'text-bone');

export const ROLE = { primary: 'Lead', featured: 'Featured', producer: 'Producer', co_producer: 'Co-producer', additional_producer: 'Add. producer' };
export const CAREER_STATUS = { active: 'Active', inactive: 'Inactive', hiatus: 'Hiatus', retired: 'Retired', deceased: 'Deceased', disbanded: 'Disbanded', unknown: 'Unknown' };
export const KIND = { person: 'Solo artist', group: 'Group', collective: 'Collective' };
export const PLATFORM = {
  instagram: 'Instagram', x: 'X', tiktok: 'TikTok', youtube: 'YouTube', spotify: 'Spotify', apple_music: 'Apple Music',
  soundcloud: 'SoundCloud', facebook: 'Facebook', website: 'Website', other: 'Link',
};
export const AFFILIATION = {
  recording: 'Recording', imprint: 'Imprint', distribution: 'Distribution', joint_venture: 'Joint venture',
  publishing: 'Publishing', management: 'Management', other: 'Other',
};
export const STREAM_METRIC = { monthly_listeners: 'Monthly listeners', followers: 'Followers', streams: 'Streams', views: 'Views', subscribers: 'Subscribers' };
export const titleCase = (s) => String(s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Years active: "2014–present", "2014–2020". */
export function yearsActive(a) {
  const s = yearOf(a?.career_start);
  if (!s) return null;
  const e = yearOf(a?.career_end);
  return `${s}–${e || (a.career_status === 'active' ? 'present' : '')}`.replace(/–$/, '');
}

export const SITE = 'https://2koveralls.com';
