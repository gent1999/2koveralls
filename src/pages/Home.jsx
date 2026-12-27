// Home: publication first, database close behind.
//   search
//   featured story (60%) | latest trends (40%)
//   explore the database: 10 artists + live overview (60%) | latest articles (40%)
//   more stories (moreSections): New Music, Artist Spotlights, Interviews,
//   Underground Radar, From the Archives, By the Numbers. Each fills from real
//   published stories, never repeats a story shown higher up, and hides itself
//   below MIN_STORIES. No Most Read: there is no per-article view tracking.
// Trends (/api/lowkeygrid/articles) and Articles (2K Overalls write-ups,
// /api/koveralls-articles) stay separate. Everything is live data.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Database } from 'lucide-react';
import { PageMeta, Portrait } from '../components/ref/ui';
import GlobalSearch from '../components/ref/GlobalSearch';
import { refGet, num, fmtDate, yearsActive } from '../lib/ref';
import { generateNewsUrl } from '../utils/slugify';
import billboardLogo from '../assets/billboard-logo-big-b-2015-billboard-650.webp';
import riaaGold from '../assets/badges/web/riaa_gold.webp';
import riaaPlatinum from '../assets/badges/web/riaa_platinum.webp';
import riaaDiamond from '../assets/badges/web/riaa_diamond.webp';
import { stripMarkdown } from '../utils/markdownUtils';
import { GET_FEATURED_HREF, GET_FEATURED_EXTERNAL } from '../config/getFeatured';

const API_URL = import.meta.env.VITE_API_URL;
const COUNTERS = [
  { key: 'artists', label: 'Artists', to: '/artists' },
  { key: 'releases', label: 'Releases', to: '/albums' },
  { key: 'songs', label: 'Songs', to: '/songs' },
  { key: 'chart_runs', label: 'Chart runs', logo: billboardLogo, logoAlt: 'Billboard' },
  { key: 'certifications', label: 'Certifications', discs: [['Gold', riaaGold], ['Platinum', riaaPlatinum], ['Diamond', riaaDiamond]] },
];
// Get Featured banner (Cloud808 bucket 2koveralls, site-banners/): the artwork inside its orange frame,
// trimmed of empty space top and bottom (4.8:1, never stretched); the frame is drawn in CSS.
const BANNER = 'https://media.2koveralls.com/2koveralls/site-banners/2026/12/';
const BANNER_SRCSET = [['cabdf2a9-6838-4696-a3f8-e7bb97918891', 640], ['5ae37d5f-ac70-4561-a299-eee95c448f30', 960], ['4710b37d-0cb6-4cee-aaf0-7e783879d5df', 1440], ['ef6c3dc4-9a3c-49de-b0dc-66479ab2f40e', 2158]]
  .map(([id, w]) => `${BANNER}${id}.webp ${w}w`).join(', ');
const KIND = { trends: 'Trends', review: 'Review', interview: 'Interview', article: 'Feature', editorial: 'Editorial', rating_update: 'Rating update', rankings: 'Rankings' };
const kindOf = (a) => (a?.own ? (KIND[a.category] || 'Article') : 'Trends');
const getJson = (path) => fetch(`${API_URL}${path}`).then((r) => (r.ok ? r.json() : null));
const time = (a) => Date.parse(a?.created_at) || 0;
const newest = (list) => [...list].sort((x, y) => time(y) - time(x));
const dateOf = (a) => (a?.created_at ? fmtDate(String(a.created_at).slice(0, 10), 'day') : '');
const keyOf = (a) => `${a.own ? 'w' : 't'}${a.id}`; // the two tables have separate id spaces
const excerpt = (a, n = 180) => {
  const t = stripMarkdown(a?.content || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t;
};

// ── more stories, below the upper layout ──
const MIN_STORIES = 4; // fewer than this and the section is hidden
const MAX_STORIES = 5; // one desktop row
const ARCHIVE_AGE_DAYS = 45; // "From the Archives" only takes stories at least this old
const isOwn = (cats) => (a) => a.own && cats.includes(a.category);
// Page order. Underground Radar = the trends feed (emerging artists and scenes),
// so Trends and Articles stay separate. Archives come last so they never take a
// recent story the other sections could use, but they get the leftovers of hidden ones.
const MORE = [
  { id: 'new-music', title: 'New Music', to: '/articles?type=review', link: 'All reviews', match: isOwn(['review']) },
  { id: 'spotlights', title: 'Artist Spotlights', to: '/articles?type=article', link: 'All spotlights', match: isOwn(['article']) },
  { id: 'interviews', title: 'Interviews', to: '/articles?type=interview', link: 'All interviews', match: isOwn(['interview']) },
  { id: 'underground', title: 'Underground Radar', to: '/trends', link: 'All trends', match: (a) => !a.own },
  { id: 'numbers', title: 'By the Numbers', to: '/articles?type=rating_update,rankings', link: 'View all', match: isOwn(['rating_update', 'rankings']) },
  { id: 'archives', title: 'From the Archives', to: '/archive', link: 'Browse the archive', archive: true },
];
const RENDER_ORDER = ['new-music', 'spotlights', 'interviews', 'underground', 'archives', 'numbers'];
/** Same order all day, a new order every day (UTC), so older stories rotate through. */
function dailyShuffle(list, day = new Date().toISOString().slice(0, 10)) {
  let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Splits the stories not already on the page into the extra sections (no story twice). */
function moreSections(pool, used) {
  const taken = new Set(used);
  const out = {};
  for (const s of MORE) {
    const cutoff = Date.now() - ARCHIVE_AGE_DAYS * 864e5;
    const fits = s.archive ? (a) => time(a) && time(a) < cutoff : s.match;
    let items = pool.filter((a) => !taken.has(keyOf(a)) && fits(a));
    items = (s.archive ? dailyShuffle(items) : items).slice(0, MAX_STORIES);
    if (items.length < MIN_STORIES) continue; // hidden; its stories stay free for the archive
    items.forEach((a) => taken.add(keyOf(a)));
    out[s.id] = { ...s, items };
  }
  return RENDER_ORDER.map((id) => out[id]).filter(Boolean);
}

function SectionHead({ id, icon: Icon, children, to, linkLabel, accent = false }) {
  return (
    <div className={`flex items-end justify-between gap-4 border-b pb-1.5 sm:pb-2 ${accent ? 'border-brand/70' : 'border-ink-line'}`}>
      <h2 id={id} className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-bone sm:text-[18px]">
        {Icon && <Icon className="h-4 w-4 text-brand sm:h-[18px] sm:w-[18px]" strokeWidth={2.25} aria-hidden />}{children}
      </h2>
      {to && (
        <Link to={to} className="group flex shrink-0 items-center gap-1 pb-px text-[11.5px] font-semibold text-bone/70 hover:text-brand sm:text-[13px]">
          {linkLabel}<ArrowRight className="h-3.5 w-3.5 text-brand transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** 10 artists: admin-pinned first, then a fresh random order (artists with a photo before those without). */
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function pick10(pool) {
  const rest = pool.filter((a) => !a.pinned);
  return [...pool.filter((a) => a.pinned), ...shuffle(rest.filter((a) => a.image)), ...shuffle(rest.filter((a) => !a.image))].slice(0, 10);
}

export default function Home() {
  const [data, setData] = useState(null);
  const [feeds, setFeeds] = useState(null); // { own: [...write-ups], trends: [...] }
  const [featured, setFeatured] = useState(undefined);
  useEffect(() => {
    refGet('/home').then(setData).catch(() => setData({ error: true }));
    Promise.all([getJson('/api/koveralls-articles').catch(() => null), getJson('/api/lowkeygrid/articles').catch(() => null)])
      .then(([own, trends]) => setFeeds({
        // Articles = 2K Overalls write-ups (reviews, features, interviews); Trends = trends posts only
        own: newest(Array.isArray(own) ? own.filter((a) => a.category !== 'trends').map((a) => ({ ...a, own: true })) : []),
        trends: newest(Array.isArray(trends) ? trends.filter((a) => !a.category || a.category === 'trends') : []),
      }));
    getJson('/api/koveralls-articles/featured/article').then((d) => setFeatured(d?.article ? { ...d.article, own: true } : null)).catch(() => setFeatured(null));
  }, []);
  // Lead story: the admin-featured write-up, else the newest story of either kind.
  const lead = featured === undefined || !feeds ? undefined : (featured || newest([...feeds.own, ...feeds.trends])[0] || null);
  const notLead = (a) => !(lead && keyOf(a) === keyOf(lead));
  const trends = feeds && lead !== undefined ? feeds.trends.filter(notLead).slice(0, 3) : null;
  const writeups = feeds && lead !== undefined ? feeds.own.filter(notLead).slice(0, 4) : null;
  const more = trends && writeups
    ? moreSections(newest([...feeds.own, ...feeds.trends]), [lead, ...trends, ...writeups].filter(Boolean).map(keyOf))
    : [];
  // A random 10 from the server's random pool, drawn again on every visit (pinned artists stay first).
  const artists = useMemo(() => pick10(data?.home_artists || []), [data]);
  const ld = {
    '@context': 'https://schema.org', '@type': 'WebSite', name: '2K Overalls', url: 'https://2koveralls.com/',
    description: 'The hip-hop publication and reference database: news, features, interviews and reviews, plus artist career statistics, discographies, chart history, certifications and awards.',
    potentialAction: { '@type': 'SearchAction', target: 'https://2koveralls.com/search?q={search_term_string}', 'query-input': 'required name=search_term_string' },
  };

  return (
    <div className="bg-ink text-bone">
      <PageMeta path="/" description="The hip-hop publication and reference database. News, features, interviews and reviews, plus artist career statistics, discographies, chart history, certifications and awards." jsonLd={ld} />

      <div className="mx-auto w-full max-w-[1500px] px-3 py-3 sm:px-6 sm:py-4 lg:px-8 xl:py-3">
        <h1 className="sr-only">2K Overalls, the hip hop publication and database</h1>
        <div className="relative z-30">
          <GlobalSearch size="hero" placeholder="Search artists, albums, songs, labels, articles..." />
        </div>

        {/* ── featured story | latest trends ── */}
        <div className="mt-3 grid gap-5 sm:mt-4 sm:gap-6 xl:mt-3 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-7">
          <section className="flex min-w-0 flex-col xl:h-[360px]" aria-label="Featured story">
            {lead === undefined ? <div className="min-h-[240px] flex-1 animate-pulse bg-ink-soft sm:min-h-[340px] xl:min-h-0" />
              : lead ? <FeaturedStory a={lead} isFeatured={!!featured} />
                : <div className="flex min-h-[240px] flex-1 items-center justify-center border border-ink-line text-sm text-bone-dim">No stories yet.</div>}
          </section>
          <section className="flex min-w-0 flex-col xl:h-[360px]" aria-labelledby="home-trends">
            <SectionHead id="home-trends" to="/trends" linkLabel="All trends">Latest trends</SectionHead>
            <ul className="flex flex-1 flex-col xl:min-h-0" aria-labelledby="home-trends">
              {!trends ? Array.from({ length: 3 }).map((_, i) => <li key={i} className="flex gap-3 border-b border-ink-line py-3"><div className="aspect-[16/10] w-28 animate-pulse bg-ink-raised sm:w-40" /><div className="flex-1 space-y-2"><div className="h-4 animate-pulse bg-ink-raised" /><div className="h-4 w-2/3 animate-pulse bg-ink-raised" /></div></li>)
                : trends.map((a) => <li key={keyOf(a)} className="flex border-b border-ink-line last:border-b-0 xl:min-h-0 xl:flex-1"><TrendRow a={a} /></li>)}
            </ul>
            {trends && !trends.length && <p className="mt-3 text-sm text-bone-dim">New trends are on the way.</p>}
          </section>
        </div>

        {/* ── explore the database | latest articles, Get Featured banner across both, overview | more articles ──
             xl: three grid rows in DOM order. Phones keep the old order (artists, overview, banner, articles). */}
        <div className="mt-5 grid gap-x-6 sm:mt-6 sm:gap-x-7 xl:mt-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section className="order-1 flex min-w-0 flex-col xl:order-none" aria-labelledby="home-artists">
            <SectionHead id="home-artists" to="/artists" linkLabel="View all artists">Explore the database</SectionHead>
            <ul className="mt-2 grid grid-cols-5 gap-x-1.5 gap-y-2.5 sm:mt-3 sm:gap-x-3 sm:gap-y-3 xl:mt-2.5 xl:gap-y-2" aria-labelledby="home-artists">
              {!data ? Array.from({ length: 10 }).map((_, i) => <li key={i}><div className="aspect-[4/5] animate-pulse bg-ink-raised xl:aspect-[10/9]" /><div className="mt-1 h-2.5 w-3/4 animate-pulse bg-ink-raised sm:mt-2 sm:h-3.5" /></li>)
                : artists.map((a) => <li key={a.id} className="min-w-0"><ArtistCard a={a} /></li>)}
            </ul>
            {data && !artists.length && <p className="mt-2 text-sm text-bone-dim">Artist profiles appear here as research is added.</p>}
          </section>

          <section className="order-4 mt-6 flex min-w-0 flex-col sm:mt-7 xl:order-none xl:mt-0" aria-labelledby="home-articles">
            <SectionHead id="home-articles" to="/articles" linkLabel="All articles">Latest articles</SectionHead>
            {!writeups ? <div className="mt-3 aspect-[16/9] animate-pulse bg-ink-soft" />
              : writeups.length ? (
                <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4" aria-labelledby="home-articles">
                  {writeups.slice(0, 2).map((a) => <li key={keyOf(a)} className="flex min-w-0"><ArticleCard a={a} /></li>)}
                </ul>
              ) : <p className="mt-3 text-sm text-bone-dim">More articles are on the way.</p>}
          </section>

          <GetFeaturedBanner className="order-3 mt-4 xl:order-none xl:col-span-2 xl:mt-3.5" />

        {/* database overview (public records, live from Server2K) */}
        <div className="order-2 mt-3 min-w-0 xl:order-none">
          <SectionHead id="home-overview" icon={Database} accent>Database overview</SectionHead>
          <dl className="mt-2 grid grid-cols-5 sm:mt-2.5 xl:mt-2" aria-labelledby="home-overview">
            {COUNTERS.map((c, i) => {
              const v = data?.counters?.[c.key];
              const inner = (
                <>
                  <dt className="truncate text-[9px] font-medium text-bone/55 sm:text-[12.5px] 2xl:text-[13px]">{c.label}</dt>
                  <dd className="mb-1 text-[15px] font-extrabold leading-none tracking-tight text-bone tabular-nums transition-colors min-[400px]:text-[17px] sm:mb-1.5 sm:text-[26px] xl:text-[22px] 2xl:text-[26px]">{data ? (v != null ? num(v) : '—') : <span className="inline-block h-4 w-8 animate-pulse bg-ink-raised sm:h-6 sm:w-12" />}</dd>
                  {/* logo row: reserved in every cell so the numbers line up */}
                  <span className="mb-1 flex h-3.5 items-center sm:mb-2 sm:h-5 xl:mb-1.5" aria-hidden>
                    {c.logo && <img src={c.logo} alt="" width="20" height="20" className="h-3.5 w-3.5 invert mix-blend-screen sm:h-5 sm:w-5" />}
                    {c.discs && c.discs.map(([name, src], j) => <img key={name} src={src} alt="" width="20" height="20" className={`relative h-3.5 w-3.5 rounded-full drop-shadow-[1px_0_1px_rgba(0,0,0,0.6)] sm:h-5 sm:w-5 ${j ? '-ml-2 sm:-ml-2.5' : ''}`} style={{ zIndex: j }} />)}
                  </span>
                </>
              );
              return (
                <div key={c.key} className={`min-w-0 py-1 ${i ? 'border-l border-white/10 pl-2 sm:pl-4 2xl:pl-5' : ''} pr-1 sm:pr-3`}>
                  {c.to ? <Link to={c.to} className="flex flex-col-reverse hover:[&_dd]:text-brand">{inner}</Link> : <div className="flex flex-col-reverse">{inner}</div>}
                </div>
              );
            })}
          </dl>
        </div>

          {writeups?.length > 2 && (
            <ul className="order-5 mt-3 grid min-w-0 grid-cols-2 gap-3 sm:mt-4 sm:gap-4 xl:order-none xl:mt-3.5" aria-label="More latest articles">
              {writeups.slice(2).map((a) => <li key={keyOf(a)} className="flex min-w-0"><ArticleCard a={a} /></li>)}
            </ul>
          )}
        </div>

        {/* ── more stories: image grids and compact lists take turns ── */}
        {more.map((s, i) => (
          <section key={s.id} className="mt-5 min-w-0 sm:mt-6 xl:mt-5" aria-labelledby={`home-${s.id}`}>
            <SectionHead id={`home-${s.id}`} to={s.to} linkLabel={s.link}>{s.title}</SectionHead>
            {i % 2 === 0 ? (
              <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-4 sm:mt-3 sm:gap-x-4 lg:grid-cols-5" aria-labelledby={`home-${s.id}`}>
                {s.items.map((a, j) => <li key={keyOf(a)} className={`flex min-w-0 ${j === 4 ? 'hidden lg:flex' : ''}`}><GridCard a={a} /></li>)}
              </ul>
            ) : (
              <ul className="mt-1 grid grid-cols-1 sm:mt-1.5 sm:grid-cols-2 sm:gap-x-5 xl:grid-cols-5 xl:gap-x-4" aria-labelledby={`home-${s.id}`}>
                {s.items.map((a) => <li key={keyOf(a)} className="min-w-0 border-b border-ink-line xl:border-b-0"><ListRow a={a} /></li>)}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function ArtistCard({ a }) {
  const meta = [yearsActive(a), a.releases ? `${num(a.releases)} release${a.releases === 1 ? '' : 's'}` : null].filter(Boolean);
  return (
    <Link to={`/artists/${a.slug}`} className="group block">
      <Portrait image={a.image} name={a.name} className="aspect-[4/5] w-full transition-opacity group-hover:opacity-90 xl:aspect-[10/9]" sizes="(min-width: 1280px) 170px, 18vw" />
      <div className="mt-1 flex items-start gap-1 sm:mt-2 xl:mt-1.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10.5px] font-semibold leading-tight text-bone group-hover:text-brand sm:line-clamp-2 sm:whitespace-normal sm:text-[14px] sm:leading-snug xl:line-clamp-none xl:truncate xl:whitespace-nowrap">{a.name}</p>
          {/* phones: the release count only (years active from 640px) */}
          {meta.map((m, i) => <p key={m} className={`truncate text-[9.5px] leading-tight text-bone/60 sm:text-[12px] sm:leading-snug ${i < meta.length - 1 ? 'hidden sm:block xl:hidden' : ''}`}>{m}</p>)}
        </div>
        <ArrowRight className="mt-[3px] hidden h-3.5 w-3.5 shrink-0 text-brand sm:block transition-transform group-hover:translate-x-0.5" strokeWidth={2.25} aria-hidden />
      </div>
    </Link>
  );
}

const Byline = ({ a, className = '' }) => (
  <p className={className}>
    {[a.author ? <span key="a">By <span className="font-semibold text-bone/90">{a.author}</span></span> : null, dateOf(a)].filter(Boolean).reduce((acc, x, i) => (i ? [...acc, ' · ', x] : [x]), [])}
  </p>
);

function FeaturedStory({ a, isFeatured }) {
  const img = a.image_url || a.thumbnail_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group relative flex min-h-[260px] flex-1 flex-col justify-end overflow-hidden border border-ink-line bg-ink-soft sm:min-h-[340px] xl:min-h-0">
      {img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]" fetchPriority="high" decoding="async" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/10" aria-hidden />
      <div className="relative p-4 sm:p-6 xl:p-7">
        <p className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.14em] sm:text-[11.5px]">
          <span className="bg-brand px-1.5 py-0.5 text-ink sm:px-2">{isFeatured ? 'Featured' : 'Latest'}</span>
          <span className="text-bone/80">{kindOf(a)}</span>
        </p>
        <h2 className="mt-2.5 text-[22px] font-extrabold leading-[1.1] tracking-[-0.025em] text-bone [text-wrap:balance] group-hover:text-brand sm:mt-3.5 sm:text-[clamp(1.75rem,2.35vw,2.5rem)] sm:leading-[1.06]">{a.title}</h2>
        {excerpt(a) && <p className="mt-2 line-clamp-2 max-w-2xl text-[13px] leading-relaxed text-bone/80 sm:mt-3 sm:text-[15.5px]">{excerpt(a)}</p>}
        <Byline a={a} className="mt-3 text-[12px] text-bone/65 sm:text-[13px]" />
      </div>
    </Link>
  );
}

/** Latest trends row: thumbnail ~40% of the row, headline and date centred beside it. */
function TrendRow({ a }) {
  const img = a.thumbnail_url || a.image_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group flex w-full items-center gap-3 py-3 sm:gap-4 xl:h-full xl:py-2">
      {img ? <img src={img} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-[38%] shrink-0 border border-ink-line object-cover transition-opacity group-hover:opacity-90 sm:w-[40%] sm:max-w-[220px] xl:aspect-auto xl:h-full xl:w-[38%] xl:max-w-none" />
        : <div className="aspect-[16/10] w-[38%] shrink-0 border border-ink-line bg-ink-raised sm:w-[40%] sm:max-w-[220px] xl:aspect-auto xl:h-full xl:w-[38%] xl:max-w-none" />}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-3 text-[15px] font-extrabold leading-[1.22] tracking-[-0.015em] text-bone group-hover:text-brand sm:text-[18px] xl:text-[16px] 2xl:text-[17.5px]">{a.title}</p>
        <p className="mt-1.5 text-[12px] font-medium text-bone/55 sm:text-[12.5px]">{dateOf(a)}</p>
      </div>
    </Link>
  );
}

/** Latest articles: equal compact cards (image, category, headline, date). */
function ArticleCard({ a }) {
  const img = a.thumbnail_url || a.image_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group flex w-full flex-col">
      {img ? <img src={img} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full border border-ink-line object-cover transition-opacity group-hover:opacity-90" />
        : <div className="aspect-[16/10] w-full border border-ink-line bg-ink-raised" />}
      <p className="mt-2.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-brand sm:text-[11px]">{kindOf(a)}</p>
      <p className="mt-1 line-clamp-3 text-[14.5px] font-extrabold leading-[1.22] tracking-[-0.015em] text-bone group-hover:text-brand sm:text-[17px]">{a.title}</p>
      <p className="mt-1.5 text-[12px] font-medium text-bone/55">{dateOf(a)}</p>
    </Link>
  );
}

/** More stories, image grid: 16/10 image, kind, headline, date. */
function GridCard({ a }) {
  const img = a.thumbnail_url || a.image_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group flex w-full flex-col">
      {img ? <img src={img} alt="" loading="lazy" decoding="async" fetchPriority="low" className="aspect-[16/10] w-full border border-ink-line object-cover transition-opacity group-hover:opacity-90" />
        : <div className="aspect-[16/10] w-full border border-ink-line bg-ink-raised" />}
      <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-brand sm:text-[10.5px]">{kindOf(a)}</p>
      <p className="mt-0.5 line-clamp-3 text-[13.5px] font-extrabold leading-[1.22] tracking-[-0.01em] text-bone group-hover:text-brand sm:text-[15px]">{a.title}</p>
      <p className="mt-1 text-[11.5px] font-medium text-bone/55">{dateOf(a)}</p>
    </Link>
  );
}

/** More stories, compact list: small thumbnail beside the headline. */
function ListRow({ a }) {
  const img = a.thumbnail_url || a.image_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group flex w-full items-center gap-3 py-2.5 xl:py-2">
      {img ? <img src={img} alt="" loading="lazy" decoding="async" fetchPriority="low" className="aspect-[16/10] w-24 shrink-0 border border-ink-line object-cover transition-opacity group-hover:opacity-90 sm:w-28 xl:w-[42%]" />
        : <div className="aspect-[16/10] w-24 shrink-0 border border-ink-line bg-ink-raised sm:w-28 xl:w-[42%]" />}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-3 text-[13.5px] font-extrabold leading-[1.2] tracking-[-0.01em] text-bone group-hover:text-brand xl:text-[13.5px] 2xl:text-[14px]">{a.title}</p>
        <p className="mt-1 text-[11px] font-medium text-bone/55">{dateOf(a)}</p>
      </div>
    </Link>
  );
}

/** Get Featured banner: full content width, the whole image is the link (submission page per config/getFeatured.js). */
function GetFeaturedBanner({ className = '' }) {
  const img = (
    <img src={`${BANNER}4710b37d-0cb6-4cee-aaf0-7e783879d5df.webp`} srcSet={BANNER_SRCSET} sizes="(min-width: 1500px) 1432px, 100vw"
      width="2158" height="450" alt="Get featured on 2K Overalls. Independent artists, new music, your story. Submit music."
      loading="lazy" decoding="async" className="block h-auto w-full transition-[filter] duration-200 group-hover:brightness-110" />
  );
  const cls = 'group block w-full border-2 border-[#f1600f] bg-ink transition-colors hover:border-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
  return (
    <div className={`min-w-0 ${className}`}>
      {GET_FEATURED_EXTERNAL
        ? <a href={GET_FEATURED_HREF} target="_blank" rel="noopener" className={cls}>{img}</a>
        : <Link to={GET_FEATURED_HREF} className={cls}>{img}</Link>}
    </div>
  );
}
