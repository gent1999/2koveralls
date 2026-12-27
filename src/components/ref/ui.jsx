// Shared building blocks of the reference database pages.
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { SITE, releaseType } from '../../lib/ref';
import { coverVariant, coverSrcSet } from '../../lib/cover';
import riaaGold from '../../assets/badges/web/riaa_gold.webp';
import riaaPlatinum from '../../assets/badges/web/riaa_platinum.webp';
import riaaDiamond from '../../assets/badges/web/riaa_diamond.webp';
import xxlLogo from '../../assets/badges/web/xxl.webp';
import grammyLogo from '../../assets/badges/web/grammy.webp';
import betLogo from '../../assets/badges/web/bet.webp';

// ── Layout ──────────────────────────────────────────────────────────────────
// Content beside the sidebar: wide, with comfortable gutters.
export const WRAP = 'mx-auto w-full max-w-[1680px] px-3 sm:px-6 lg:px-8';

export function PageMeta({ title, description, path, image, type = 'website', jsonLd, noindex = false }) {
  const url = `${SITE}${path}`;
  const full = title ? `${title} | 2K Overalls` : '2K Overalls | Hip Hop Database & Publication';
  return (
    <Helmet>
      <title>{full}</title>
      {description && <meta name="description" content={description} />}
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex" />}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={full} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:image" content={image || `${SITE}/2koveralls-banner-20261222.jpg`} />
      <meta property="og:site_name" content="2K Overalls" />
      <meta name="twitter:card" content={image ? 'summary' : 'summary_large_image'} />
      <meta name="twitter:title" content={full} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={image || `${SITE}/2koveralls-banner-20261222.jpg`} />
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
}

export function Breadcrumbs({ items }) {
  const ld = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.label, ...(it.to ? { item: `${SITE}${it.to}` } : {}) })),
  };
  return (
    <nav aria-label="Breadcrumb" className="text-[11.5px] text-bone-dim sm:text-[13px]">
      <Helmet><script type="application/ld+json">{JSON.stringify(ld)}</script></Helmet>
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-ink-line">/</span>}
            {it.to && i < items.length - 1 ? <Link to={it.to} className="hover:text-brand">{it.label}</Link> : <span className="text-bone/80">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Condensed heading with the orange tick; `id` anchors the section nav. */
export function SectionTitle({ id, children, count, right, as: Tag = 'h2' }) {
  return (
    <div id={id} className="flex scroll-mt-[calc(var(--hdr,56px)+56px)] items-end justify-between gap-4 border-b-2 border-bone/90 pb-1.5">
      <Tag className="flex items-baseline gap-2 text-lg font-bold leading-tight tracking-tight text-bone sm:text-xl">
        <span className="inline-block h-3.5 w-1.5 -translate-y-px bg-brand" aria-hidden />
        {children}
        {count !== undefined && count !== null && <span className="text-xs font-semibold text-bone-dim">{count}</span>}
      </Tag>
      {right}
    </div>
  );
}

export const Note = ({ children, className = '' }) => <p className={`text-xs leading-relaxed text-bone-dim ${className}`}>{children}</p>;

export function Empty({ children }) {
  return <div className="border border-dashed border-ink-line px-4 py-6 text-center text-sm text-bone-dim">{children}</div>;
}

export function Loading({ label = 'Loading' }) {
  return (
    <div className={`${WRAP} py-16`} aria-busy="true">
      <div className="h-3 w-40 animate-pulse bg-ink-raised" />
      <div className="mt-6 h-10 w-72 animate-pulse bg-ink-raised" />
      <div className="mt-8 grid gap-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-7 animate-pulse bg-ink-soft" />)}</div>
      <span className="sr-only">{label}…</span>
    </div>
  );
}

export function NotFound({ kind = 'page', backTo = '/', backLabel = 'Home' }) {
  return (
    <div className={`${WRAP} py-24 text-center`}>
      <PageMeta title="Not found" path="/404" noindex />
      <p className="font-display text-6xl text-brand">404</p>
      <h1 className="mt-3 text-2xl font-bold text-bone">No public {kind} here</h1>
      <p className="mt-2 text-sm text-bone-dim">It may have been removed, or the address changed.</p>
      <Link to={backTo} className="mt-6 inline-block border border-brand px-4 py-2 text-xs font-bold uppercase tracking-wider text-brand hover:bg-brand hover:text-ink">{backLabel}</Link>
    </div>
  );
}

// ── Media ───────────────────────────────────────────────────────────────────

/** Neutral head-and-shoulders placeholder for artists without a portrait. */
export function Silhouette({ name, className = '' }) {
  return (
    <div className={`relative overflow-hidden bg-ink-raised ${className}`} role="img" aria-label={name ? `${name} (no portrait)` : 'No portrait'}>
      <svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full text-bone/[0.12]" aria-hidden>
        <circle cx="50" cy="50" r="19" fill="currentColor" />
        <path d="M12 125c0-25 17-41 38-41s38 16 38 41z" fill="currentColor" />
      </svg>
    </div>
  );
}

/** Artist portrait (crop from the Research Center), or a neutral silhouette. */
export function Portrait({ image, name, className = '', eager = false, sizes }) {
  if (!image?.url) return <Silhouette name={name} className={className} />;
  const zoom = (image.zoom || 100) / 100;
  return (
    <div className={`overflow-hidden bg-ink-raised ${className}`}>
      <img src={image.url} alt={name} loading={eager ? 'eager' : 'lazy'} decoding="async" sizes={sizes}
        className="h-full w-full object-cover" style={{ objectPosition: `${image.x ?? 50}% ${image.y ?? 50}%`, transform: zoom !== 1 ? `scale(${zoom})` : undefined, transformOrigin: `${image.x ?? 50}% ${image.y ?? 50}%` }} />
    </div>
  );
}

const LICENSE_URL = { 'cc by': 'https://creativecommons.org/licenses/by/', 'cc by-sa': 'https://creativecommons.org/licenses/by-sa/' };
/** Photographer, licence and source under a portrait (free-licence photos from Wikimedia Commons). */
export function PortraitCredit({ image, className = '' }) {
  if (!image?.url || !(image.license || image.attribution)) return null;
  const lic = image.license || '';
  const m = /^(cc by(?:-sa)?) ([0-9.]+)/i.exec(lic);
  const licUrl = image.license_url || (m ? `${LICENSE_URL[m[1].toLowerCase()]}${m[2]}/` : null);
  // Commons credits often repeat the source and licence ("Name / Wikimedia Commons, CC BY-SA 4.0"): show the author once
  const author = (image.attribution || '').replace(/\s*\/\s*Wikimedia Commons/i, '').replace(/,\s*(CC[ -]?(BY|0)[^,]*|public domain)\s*$/i, '').trim();
  const by = author && author.length <= 120 ? author : null;
  const a = 'underline decoration-ink-line underline-offset-2 hover:text-bone';
  return (
    <p className={`mt-1.5 text-[10.5px] leading-snug text-bone-dim/80 ${className}`}>
      {by && <>Photo: {by} · </>}
      {lic && (licUrl ? <a href={licUrl} target="_blank" rel="noopener noreferrer nofollow" className={a}>{lic}</a> : lic)}
      {image.source_url && <> · <a href={image.source_url} target="_blank" rel="noopener noreferrer nofollow" className={a}>Wikimedia Commons</a></>}
    </p>
  );
}

/** Subtle marker: added by automated research, not yet verified by an editor. */
export const CHART_TIP = 'Chart position as reported by Wikipedia (CC BY-SA 4.0), which cites Billboard; added by automated research, not yet verified by 2K Overalls editors.';
export function Automated({ className = '', long = false, tip = 'Added by automated research from MusicBrainz (CC0 open data); not yet verified by 2K Overalls editors.' }) {
  if (long) return <p className={`text-[11px] text-bone-dim/80 ${className}`} title={tip}><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full border border-bone-dim/70 align-middle" aria-hidden />Unverified · automated research</p>;
  return <span title={tip} aria-label="Unverified (automated research)" className={`ml-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full border border-bone-dim/70 align-middle ${className}`} />;
}

/** Release artwork, or a typographic sleeve (no artwork yet, or the image failed to load). */
export function Cover({ url, title, type, className = '', eager = false, sizes = '(min-width: 768px) 300px, 50vw' }) {
  const [broken, setBroken] = useState(null);
  if (url && broken !== url) {
    const set = coverSrcSet(url);
    return <img src={url} srcSet={set || undefined} sizes={set ? sizes : undefined} alt={title} loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={() => setBroken(url)} className={`aspect-square w-full bg-ink-raised object-cover ${className}`} />;
  }
  return (
    <div className={`relative flex aspect-square w-full flex-col justify-between overflow-hidden border border-ink-line bg-ink-soft p-[8%] ${className}`} role="img" aria-label={`${title} (no artwork)`}>
      <span className="absolute right-0 top-0 h-[14%] w-[14%] bg-brand" aria-hidden />
      <span className="text-[8.5px] font-semibold uppercase tracking-[0.06em] text-bone-dim sm:text-[11.5px]">{type ? releaseType(type) : 'Release'}</span>
      <span className="line-clamp-4 font-display text-[clamp(0.7rem,4vw,1.6rem)] uppercase leading-[0.95] text-bone/85 [container-type:inline-size]">{title}</span>
    </div>
  );
}

/** Small artwork thumbnail for table rows (250 px variant); a quiet placeholder when missing or broken. */
export function Thumb({ url, className = 'h-6 w-6 sm:h-8 sm:w-8' }) {
  const [broken, setBroken] = useState(null);
  if (!url || broken === url) return <span className={`${className} shrink-0 rounded-[2px] border border-ink-line bg-ink-soft`} aria-hidden />;
  return <img src={coverVariant(url, 'thumb')} alt="" loading="lazy" decoding="async" width="64" height="64" onError={() => setBroken(url)}
    className={`${className} shrink-0 rounded-[2px] bg-ink-raised object-cover`} />;
}

// ── Certification disc ──────────────────────────────────────────────────────
// RIAA records use the RIAA disc artwork (src/assets/badges, trimmed WebP copies
// in badges/web); a certification from another body keeps the drawn disc, since
// the artwork reads "RIAA". Tier from the record: gold | platinum (any multiplier) | diamond.
const RIAA_DISC = { gold: riaaGold, platinum: riaaPlatinum, diamond: riaaDiamond };
const DISC = {
  gold: { hi: '#f3d27a', lo: '#a87a1c', rim: '#d4a72c' },
  platinum: { hi: '#f1f3f5', lo: '#8f979e', rim: '#cfd4d8' },
  diamond: { hi: '#f0fbff', lo: '#5fc4ee', rim: '#bae6fd' },
};
/**
 * Logos of award and honor bodies, matched on the organization (or program) name.
 * One line per body: add an entry here when a new logo arrives in assets/badges.
 */
const AWARD_LOGOS = [
  { test: /^xxl\b/i, src: xxlLogo, name: 'XXL' },
  // Grammy Awards (not the Latin Grammys)
  { test: /^(?!latin).*\bgrammy/i, src: grammyLogo, name: 'Grammy' },
  // BET Awards and BET Hip Hop Awards (a wide wordmark)
  { test: /^bet\b/i, src: betLogo, name: 'BET', wide: 3.5 },
];
import spotifyLogo from '../../assets/platforms/spotify.webp';
import youtubeLogo from '../../assets/platforms/youtube.webp';
const PLATFORM_LOGOS = { spotify: [spotifyLogo, 'Spotify'], youtube: [youtubeLogo, 'YouTube'] };
/** Spotify / YouTube logo with its short label (column headers). */
export function PlatformHead({ p, label }) {
  const [src, name] = PLATFORM_LOGOS[p];
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><img src={src} alt="" aria-hidden className="h-3.5 w-auto shrink-0" />{label ?? name}</span>;
}

/** a platform count: the platform logo with the value to its right (no metric wording) */
export function PlatformCount({ p, value, title, compactFn }) {
  if (value == null) return <span className="text-bone-dim/60">—</span>;
  const [src, name] = PLATFORM_LOGOS[p];
  return <span className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap" title={title}><img src={src} alt={name} className="h-4 w-4 shrink-0 object-contain" /><b className="font-semibold text-bone">{compactFn ? compactFn(value) : Number(value).toLocaleString('en-US')}</b></span>;
}

export const awardLogo = (...names) => AWARD_LOGOS.find((l) => names.some((n) => l.test.test(String(n || '').trim()))) || null;
/** Small inline logo of an award / honor body (like the RIAA discs). Decorative: the name is written next to it. */
export function AwardLogo({ org, program, size = 16, className = '' }) {
  const l = awardLogo(org, program);
  if (!l) return null;
  return <img src={l.src} alt="" aria-hidden height={size} decoding="async" draggable="false"
    className={`inline-block shrink-0 object-contain ${className}`} style={{ height: size, width: 'auto', maxWidth: size * (l.wide || 2) }} />;
}
const discTier = (c) => (c?.level === 'diamond' ? 'diamond' : c?.level === 'gold' ? 'gold' : 'platinum');
/** Small record-plaque disc. Decorative: the level is always written next to it. */
export function CertDisc({ c, size = 18, muted = false, className = '' }) {
  const id = useId().replace(/:/g, '');
  const tier = discTier(c);
  const t = DISC[tier];
  // records without a body are RIAA (the badges pass only a level)
  if (!c?.body || c.body === 'riaa') {
    return <img src={RIAA_DISC[tier]} alt="" aria-hidden width={size} height={size} decoding="async" draggable="false"
      className={`inline-block shrink-0 object-contain ${muted ? 'opacity-40 grayscale-[40%]' : ''} ${className}`} style={{ width: size, height: size }} />;
  }
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden className={`inline-block shrink-0 ${muted ? 'opacity-40 grayscale-[40%]' : ''} ${className}`}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.hi} /><stop offset="0.55" stopColor={t.lo} /><stop offset="1" stopColor={t.hi} stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {tier === 'diamond' && <circle cx="10" cy="10" r="9.6" fill="none" stroke={t.rim} strokeOpacity="0.55" strokeWidth="0.8" />}
      <circle cx="10" cy="10" r={tier === 'diamond' ? 8.4 : 9} fill={`url(#g${id})`} />
      <circle cx="10" cy="10" r="6.2" fill="none" stroke="#0a0a0a" strokeOpacity="0.22" strokeWidth="0.6" />
      <circle cx="10" cy="10" r="4.6" fill="none" stroke="#0a0a0a" strokeOpacity="0.16" strokeWidth="0.5" />
      <circle cx="10" cy="10" r="2.9" fill="#0a0a0a" stroke={t.rim} strokeWidth="0.7" />
      <circle cx="10" cy="10" r="0.9" fill={t.rim} />
      {tier === 'diamond' && <path d="M15.2 2.6 L15.8 4.2 L17.4 4.8 L15.8 5.4 L15.2 7 L14.6 5.4 L13 4.8 L14.6 4.2 Z" fill="#ffffff" fillOpacity="0.9" />}
    </svg>
  );
}

// ── Links ───────────────────────────────────────────────────────────────────
/** An artist name: a link only when the artist has a public profile. */
export function ArtistName({ a, className = '' }) {
  if (!a) return null;
  return a.slug ? <Link to={`/artists/${a.slug}`} className={`hover:text-brand hover:underline ${className}`}>{a.name}</Link> : <span className={className}>{a.name}</span>;
}
export function ArtistList({ list, empty = '—', max }) {
  if (!list || !list.length) return <span className="text-bone-dim">{empty}</span>;
  const shown = max ? list.slice(0, max) : list;
  return (
    <>
      {shown.map((a, i) => <span key={`${a.id}-${i}`}>{i > 0 && (i === shown.length - 1 && !max ? ' & ' : ', ')}<ArtistName a={a} /></span>)}
      {max && list.length > max && <span className="text-bone-dim"> +{list.length - max}</span>}
    </>
  );
}
/** A song / release: a link only when it has a public page. */
export function WorkName({ w, className = '' }) {
  if (!w) return <span className="text-bone-dim">—</span>;
  const to = w.slug ? `/${w.type === 'song' ? 'songs' : 'albums'}/${w.slug}` : null;
  return to ? <Link to={to} className={`hover:text-brand hover:underline ${className}`}>{w.title}</Link> : <span className={className}>{w.title}</span>;
}

// ── Statistics ──────────────────────────────────────────────────────────────
export const BASIS = {
  confirmed: { mark: '', title: 'Confirmed: research section complete' },
  complete: { mark: '', title: 'Confirmed: research section complete' },
  aggregate: { mark: 'R', title: 'Reported total from a cited source (detail research incomplete)' },
  partial: { mark: '≥', title: 'At least: research still in progress' },
  unknown: { mark: '', title: 'Unknown: not yet researched' },
};

/** A statistic value that always shows how sure it is. */
export function StatValue({ s, className = '' }) {
  if (!s || s.basis === 'unknown' || s.value === null || s.value === undefined) {
    return <span className={`text-bone-dim/60 ${className}`} title={BASIS.unknown.title}>—</span>;
  }
  const b = BASIS[s.basis] || BASIS.confirmed;
  const v = Number(s.value).toLocaleString('en-US');
  return (
    <span className={`tabular-nums ${className}`} title={b.title + (s.aggregate?.as_of ? ` · as of ${s.aggregate.as_of}` : '')}>
      {s.basis === 'partial' && <span className="mr-0.5 text-bone-dim">≥</span>}{v}
      {s.basis === 'aggregate' && <sup className="ml-0.5 text-[0.6em] font-bold text-brand">R</sup>}
    </span>
  );
}

/** Sortable, compact statistics table. columns: [{key, label, abbr, align, sort(row), render(row), className, hideSm}] */
/**
 * Sortable table. pageSize: show the rows a page at a time (long discographies).
 * sortState/onSort: the parent sorts on the server (rows arrive in order) and
 * the header buttons only report the new sort.
 */
export function DataTable({ columns, rows, defaultSort, defaultDir = 'asc', empty = 'No records.', caption, rowKey = (r) => r.id, dense = false, pageSize = 0, sortState, onSort }) {
  const [ownSort, setOwnSort] = useState({ key: defaultSort, dir: defaultDir });
  const [page, setPage] = useState(1);
  const sort = sortState || ownSort;
  const setSort = (s) => { setPage(1); (onSort || setOwnSort)(s); };
  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key);
    if (onSort || !col || !col.sort) return rows;
    const val = (r) => col.sort(r);
    return [...rows].sort((a, b) => {
      const x = val(a); const y = val(b);
      if (x === y) return 0;
      if (x === null || x === undefined || x === '') return 1;
      if (y === null || y === undefined || y === '') return -1;
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true });
      return sort.dir === 'asc' ? c : -c;
    });
  }, [rows, columns, sort, onSort]);
  const shown = pageSize && sorted.length > pageSize ? sorted.slice((page - 1) * pageSize, page * pageSize) : sorted;
  if (!rows.length) return <Empty>{empty}</Empty>;
  const align = (c) => (c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left');
  return (
    <>
    <div className="ref-table-wrap overflow-x-auto border border-ink-line">
      <table className="w-full border-collapse text-[11.5px] tabular-nums sm:text-[13px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-ink-line bg-ink-soft">
            {columns.map((c, i) => {
              const active = sort.key === c.key;
              return (
                <th key={c.key} scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={`${align(c)} ${i === 0 ? 'sticky left-0 z-10 bg-ink-soft' : ''} ${c.hideSm ? 'hidden md:table-cell' : ''} whitespace-nowrap px-1.5 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.05em] sm:px-2.5 sm:py-2 sm:text-[11.5px] sm:tracking-[0.06em] ${active ? 'text-brand' : 'text-bone-dim'}`}>
                  {c.sort ? (
                    <button type="button" onClick={() => setSort({ key: c.key, dir: active && sort.dir === 'asc' ? 'desc' : active ? 'asc' : (c.firstDir || 'asc') })}
                      className={`inline-flex items-center gap-1 uppercase hover:text-bone ${active ? 'border-b border-brand' : ''}`}>
                      {c.abbr ? <abbr title={c.label} className="no-underline">{c.abbr}</abbr> : c.label}
                      {active && <span aria-hidden>{sort.dir === 'asc' ? '▲' : '▼'}</span>}
                    </button>
                  ) : (c.abbr ? <abbr title={c.label} className="no-underline">{c.abbr}</abbr> : c.label)}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {shown.map((r, ri) => (
            <tr key={rowKey(r)} className={`group border-b border-ink-line/60 last:border-0 hover:bg-brand/[0.06] ${ri % 2 ? 'zebra' : 'bg-ink'}`}>
              {columns.map((c, i) => (
                <td key={c.key} className={`${align(c)} ${i === 0 ? `sticky left-0 z-[1] group-hover:bg-[rgb(var(--c-hover-row))] ${ri % 2 ? 'zebra' : 'bg-ink'}` : ''} ${c.hideSm ? 'hidden md:table-cell' : ''} ${dense ? 'py-1' : 'py-1'} px-1.5 align-top sm:px-2.5 ${dense ? '' : 'sm:py-1.5'} text-bone/90 ${c.className || ''}`}>
                  {c.render ? c.render(r) : (r[c.key] ?? <span className="text-bone-dim/60">—</span>)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {pageSize > 0 && sorted.length > pageSize && <div className="mt-3"><Pager page={page} per={pageSize} total={sorted.length} onPage={setPage} /></div>}
    </>
  );
}

// ── Lists ───────────────────────────────────────────────────────────────────
const LETTERS = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
export function AlphaNav({ active, available, onPick }) {
  return (
    <div className="flex flex-wrap border border-ink-line" role="navigation" aria-label="Browse by letter">
      <button type="button" onClick={() => onPick('')} className={`px-2.5 py-1.5 text-xs font-bold ${!active ? 'bg-brand text-ink' : 'text-bone-dim hover:text-bone'}`}>All</button>
      {LETTERS.map((l) => {
        const on = !available || available.includes(l);
        return (
          <button key={l} type="button" disabled={!on} onClick={() => onPick(l)}
            className={`w-7 py-1.5 text-center text-xs font-bold ${active === l ? 'bg-brand text-ink' : on ? 'text-bone hover:bg-ink-raised' : 'cursor-default text-bone-dim/25'}`}>{l}</button>
        );
      })}
    </div>
  );
}

export function Pager({ page, per, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-ink-line pt-3 text-xs text-bone-dim">
      <span>{(page - 1) * per + 1}–{Math.min(page * per, total)} of {total.toLocaleString('en-US')}</span>
      <div className="flex gap-1">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="border border-ink-line px-3 py-1 font-bold uppercase disabled:opacity-30 hover:border-brand">Prev</button>
        <span className="px-2 py-1">{page} / {pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="border border-ink-line px-3 py-1 font-bold uppercase disabled:opacity-30 hover:border-brand">Next</button>
      </div>
    </div>
  );
}

/** Small label/value facts list (artist header, release header). */
export function Facts({ items }) {
  const shown = items.filter((x) => x && x.value !== null && x.value !== undefined && x.value !== '' && !(Array.isArray(x.value) && !x.value.length));
  if (!shown.length) return null;
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-1 text-[12.5px] sm:grid-cols-2 sm:gap-y-1.5 sm:text-sm">
      {shown.map((x) => (
        <div key={x.label} className={`flex gap-2 sm:gap-3${x.wide ? ' sm:col-span-2' : ''}`}>
          <dt className="w-[74px] shrink-0 text-[10px] font-semibold uppercase leading-[1.6] tracking-[0.04em] text-bone-dim sm:w-28 sm:text-[12px] sm:leading-normal">{x.label}</dt>
          <dd className="min-w-0 text-bone">{x.value}</dd>
        </div>
      ))}
    </dl>
  );
}

