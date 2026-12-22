// Home: a 50/50 split beside the site sidebar. Left = the reference database
// (10 artists from Server2K, then the live database overview). Right = the
// publication (the admin-featured article, else the latest, then the three
// newest others). Both columns end on one line from 1280px.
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

const API_URL = import.meta.env.VITE_API_URL;
const COUNTERS = [
  { key: 'artists', label: 'Artists', to: '/artists' },
  { key: 'releases', label: 'Releases', to: '/albums' },
  { key: 'songs', label: 'Songs', to: '/songs' },
  { key: 'chart_runs', label: 'Chart runs', logo: billboardLogo, logoAlt: 'Billboard' },
  { key: 'certifications', label: 'Certifications', discs: [['Gold', riaaGold], ['Platinum', riaaPlatinum], ['Diamond', riaaDiamond]] },
];
const getJson = (path) => fetch(`${API_URL}${path}`).then((r) => (r.ok ? r.json() : null));
const time = (a) => Date.parse(a?.created_at) || 0;
const dateOf = (a) => (a?.created_at ? fmtDate(String(a.created_at).slice(0, 10), 'day') : '');
const excerpt = (a, n = 180) => {
  const t = stripMarkdown(a?.content || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t;
};

function SectionHead({ id, icon: Icon, children, to, linkLabel, accent = false }) {
  return (
    <div className={`flex items-center justify-between gap-4 border-b pb-1.5 sm:pb-2 ${accent ? 'border-brand/70' : 'border-ink-line'}`}>
      <h2 id={id} className="flex items-center gap-2 text-[13px] font-semibold text-bone sm:text-[15px]">
        {Icon && <Icon className="h-4 w-4 text-brand" strokeWidth={2} aria-hidden />}{children}
      </h2>
      {to && (
        <Link to={to} className="group flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-bone/70 hover:text-brand sm:text-[13px]">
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
  const [articles, setArticles] = useState(null);
  const [featured, setFeatured] = useState(undefined);
  useEffect(() => {
    refGet('/home').then(setData).catch(() => setData({ error: true }));
    // The publication = 2K Overalls write-ups + the Trends articles (/news), newest first.
    Promise.all([getJson('/api/koveralls-articles').catch(() => null), getJson('/api/lowkeygrid/articles').catch(() => null)])
      .then(([own, trends]) => {
        const list = [...(Array.isArray(own) ? own.map((a) => ({ ...a, own: true })) : []), ...(Array.isArray(trends) ? trends : [])];
        setArticles(list.sort((x, y) => time(y) - time(x)));
      });
    getJson('/api/koveralls-articles/featured/article').then((d) => setFeatured(d?.article ? { ...d.article, own: true } : null)).catch(() => setFeatured(null));
  }, []);
  const lead = featured === undefined || !articles ? undefined : (featured || articles[0] || null);
  // The two tables have separate id spaces: match the lead on id and source.
  const more = articles && lead !== undefined ? articles.filter((a) => !(lead && a.id === lead.id && !!a.own === !!lead.own)).slice(0, 3) : null;
  // A random 10 from the server's random pool, drawn again on every visit (pinned artists stay first).
  const artists = useMemo(() => pick10(data?.home_artists || []), [data]);
  const ld = {
    '@context': 'https://schema.org', '@type': 'WebSite', name: '2K Overalls', url: 'https://2koveralls.com/',
    description: 'The hip-hop reference database and publication: artist career statistics, discographies, chart history, certifications, awards and articles.',
    potentialAction: { '@type': 'SearchAction', target: 'https://2koveralls.com/search?q={search_term_string}', 'query-input': 'required name=search_term_string' },
  };

  return (
    <div className="bg-ink text-bone">
      <PageMeta path="/" description="The hip-hop reference database and publication. Artist career statistics, discographies, chart history, certifications, awards and articles." jsonLd={ld} />

      <div className="grid gap-5 px-3 py-3 sm:gap-10 sm:px-6 sm:py-6 lg:px-8 xl:grid-cols-2 xl:gap-8 xl:py-7 2xl:gap-10">
        {/* ── LEFT: the database ── */}
        <section className="flex min-w-0 flex-col" aria-labelledby="home-db">
          {/* the page's heading stays for screen readers and search engines; the search is the visible lead */}
          <h1 id="home-db" className="sr-only">2K Overalls, the hip hop database and publication</h1>
          <div className="relative z-30 sm:pt-1">
            <GlobalSearch size="hero" placeholder="Search artists, albums, songs, labels, articles..." />
          </div>

          <div className="mt-4 sm:mt-7"><SectionHead id="home-artists" to="/artists" linkLabel="View all artists">Featured artists</SectionHead></div>
          <ul className="mt-2 grid grid-cols-5 gap-x-1.5 gap-y-2.5 sm:mt-3 sm:gap-x-3 sm:gap-y-4" aria-labelledby="home-artists">
            {!data ? Array.from({ length: 10 }).map((_, i) => <li key={i}><div className="aspect-[4/5] animate-pulse bg-ink-raised" /><div className="mt-1 h-2.5 w-3/4 animate-pulse bg-ink-raised sm:mt-2 sm:h-3.5" /></li>)
              : artists.map((a) => <li key={a.id} className="min-w-0"><ArtistCard a={a} /></li>)}
          </ul>
          {data && !artists.length && <p className="mt-2 text-sm text-bone-dim">Artist profiles appear here as research is added.</p>}

          {/* database overview (public records, live from Server2K) */}
          <div className="mt-3 sm:mt-4">
            <SectionHead id="home-overview" icon={Database} accent>Database overview</SectionHead>
            <dl className="mt-2 grid grid-cols-5 sm:mt-2.5" aria-labelledby="home-overview">
              {COUNTERS.map((c, i) => {
                const v = data?.counters?.[c.key];
                const inner = (
                  <>
                    <dt className="truncate text-[9px] font-medium text-bone/55 sm:text-[12.5px] 2xl:text-[13px]">{c.label}</dt>
                    <dd className="mb-1 text-[15px] font-extrabold leading-none tracking-tight text-bone tabular-nums transition-colors min-[400px]:text-[17px] sm:mb-1.5 sm:text-[26px] xl:text-[22px] 2xl:text-[26px]">{data ? (v != null ? num(v) : '—') : <span className="inline-block h-4 w-8 animate-pulse bg-ink-raised sm:h-6 sm:w-12" />}</dd>
                    {/* logo row: reserved in every cell so the numbers line up */}
                    <span className="mb-1 flex h-3.5 items-center sm:mb-2 sm:h-5" aria-hidden>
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
        </section>

        {/* ── RIGHT: the publication ── */}
        <section className="flex min-w-0 flex-col" aria-label="Publication">
          {lead === undefined ? <div className="min-h-[380px] flex-1 animate-pulse bg-ink-soft" /> : lead ? <FeaturedArticle a={lead} isFeatured={!!featured} /> : (
            <div className="flex min-h-[300px] flex-1 items-center justify-center border border-ink-line text-sm text-bone-dim">No articles yet.</div>
          )}
          <div className="mt-6"><SectionHead id="home-latest" to="/news" linkLabel="View all articles">Latest articles</SectionHead></div>
          <ul className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-3" aria-labelledby="home-latest">
            {!more ? Array.from({ length: 3 }).map((_, i) => <li key={i} className="h-48 animate-pulse bg-ink-soft" />)
              : more.map((a) => <li key={`${a.own ? 'w' : 't'}${a.id}`} className="flex"><ArticleCard a={a} /></li>)}
          </ul>
          {more && !more.length && <p className="mt-3 text-sm text-bone-dim">More articles are on the way.</p>}
        </section>
      </div>
    </div>
  );
}

function ArtistCard({ a }) {
  const meta = [yearsActive(a), a.releases ? `${num(a.releases)} release${a.releases === 1 ? '' : 's'}` : null].filter(Boolean);
  return (
    <Link to={`/artists/${a.slug}`} className="group block">
      <Portrait image={a.image} name={a.name} className="aspect-[4/5] w-full transition-opacity group-hover:opacity-90" sizes="(min-width: 1280px) 10vw, 18vw" />
      <div className="mt-1 flex items-start gap-1 sm:mt-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10.5px] font-semibold leading-tight text-bone group-hover:text-brand sm:line-clamp-2 sm:whitespace-normal sm:text-[14px] sm:leading-snug">{a.name}</p>
          {/* phones: the release count only (years active from 640px) */}
          {meta.map((m, i) => <p key={m} className={`truncate text-[9.5px] leading-tight text-bone/60 sm:text-[12px] sm:leading-snug ${i < meta.length - 1 ? 'hidden sm:block' : ''}`}>{m}</p>)}
        </div>
        <ArrowRight className="mt-[3px] hidden h-3.5 w-3.5 shrink-0 text-brand sm:block transition-transform group-hover:translate-x-0.5" strokeWidth={2.25} aria-hidden />
      </div>
    </Link>
  );
}

function FeaturedArticle({ a, isFeatured }) {
  const img = a.image_url || a.thumbnail_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group relative flex min-h-[230px] flex-1 flex-col justify-between overflow-hidden border border-ink-line bg-ink-soft sm:min-h-[460px]">
      {img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover transition-opacity group-hover:opacity-90" fetchPriority="high" decoding="async" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/5" aria-hidden />
      <p className="relative m-3 self-start bg-brand px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink sm:m-4 sm:px-2 sm:py-1 sm:text-[11px]">{isFeatured ? 'Featured article' : 'Latest article'}</p>
      <div className="relative p-3.5 sm:p-7">
        <h2 className="max-w-3xl text-[19px] font-bold leading-[1.2] tracking-tight text-bone group-hover:text-brand sm:text-[clamp(1.5rem,2.3vw,2.25rem)] sm:leading-[1.15]">{a.title}</h2>
        {excerpt(a) && <p className="mt-2 line-clamp-2 max-w-2xl text-[13px] leading-relaxed text-bone/80 sm:mt-3 sm:line-clamp-3 sm:text-[15px]">{excerpt(a)}</p>}
        <p className="mt-3 text-[13px] text-bone/65">
          {[a.author ? <span key="a">By <span className="font-semibold text-bone/90">{a.author}</span></span> : null, dateOf(a)].filter(Boolean).reduce((acc, x, i) => (i ? [...acc, ' · ', x] : [x]), [])}
        </p>
      </div>
    </Link>
  );
}

function ArticleCard({ a }) {
  const img = a.thumbnail_url || a.image_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group flex w-full border border-ink-line bg-ink-soft hover:border-brand min-[480px]:flex-col">
      {img ? <img src={img} alt="" loading="lazy" decoding="async" className="aspect-square w-28 shrink-0 object-cover min-[480px]:aspect-[16/10] min-[480px]:w-full" /> : <div className="aspect-square w-28 shrink-0 bg-ink-raised min-[480px]:aspect-[16/10] min-[480px]:w-full" />}
      <div className="flex min-w-0 flex-1 flex-col p-3">
        <p className="line-clamp-3 text-[14px] font-semibold leading-snug text-bone group-hover:text-brand">{a.title}</p>
        <p className="mt-auto pt-2 text-[12px] text-bone/60">{dateOf(a)}</p>
      </div>
    </Link>
  );
}
