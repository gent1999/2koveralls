// Home: search-first hero, live database counters, featured artists, recently
// added releases, recently updated artists, then (secondary) latest articles.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import GlobalSearch from '../components/ref/GlobalSearch';
import { Cover, PageMeta, Portrait, SectionTitle, WRAP, Empty } from '../components/ref/ui';
import { refGet, num, releaseType, yearOf, fmtDate, CAREER_STATUS, yearsActive } from '../lib/ref';
import { generateNewsUrl } from '../utils/slugify';

const API_URL = import.meta.env.VITE_API_URL;
const QUICK = [
  { to: '/artists', label: 'Explore Artists' },
  { to: '/albums', label: 'Explore Albums' },
  { to: '/songs', label: 'Explore Songs' },
  { to: '/labels', label: 'Explore Labels' },
];
const COUNTERS = [
  { key: 'artists', label: 'Artists', to: '/artists' },
  { key: 'releases', label: 'Releases', to: '/albums' },
  { key: 'songs', label: 'Songs', to: '/songs' },
  { key: 'chart_runs', label: 'Chart runs' },
  { key: 'certifications', label: 'Certifications' },
];

export default function Home() {
  const [data, setData] = useState(null);
  const [articles, setArticles] = useState(null);
  useEffect(() => {
    refGet('/home').then(setData).catch(() => setData({ error: true }));
    fetch(`${API_URL}/api/koveralls-articles`).then((r) => r.json()).then((a) => setArticles(Array.isArray(a) ? a.slice(0, 4) : [])).catch(() => setArticles([]));
  }, []);
  const ld = {
    '@context': 'https://schema.org', '@type': 'WebSite', name: '2K Overalls', url: 'https://2koveralls.com/',
    description: 'The hip-hop reference database: artist career statistics, discographies, chart history, certifications and awards.',
    potentialAction: { '@type': 'SearchAction', target: 'https://2koveralls.com/search?q={search_term_string}', 'query-input': 'required name=search_term_string' },
  };

  return (
    <div className="bg-ink text-bone">
      <PageMeta path="/" description="The hip-hop reference database. Artist career statistics, discographies, chart history, certifications, awards and more." jsonLd={ld} />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-ink-line">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#f4f2ee_1px,transparent_1px),linear-gradient(to_bottom,#f4f2ee_1px,transparent_1px)] [background-size:56px_56px]" aria-hidden />
        <div className={`${WRAP} relative grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:py-20`}>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-brand">The hip-hop reference database</p>
            <h1 className="mt-3 font-display text-[clamp(3.2rem,9vw,7.5rem)] uppercase leading-[0.86] tracking-tight text-bone">
              Rap has<br />stats now<span className="text-brand">.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-bone-dim sm:text-lg">
              Explore the numbers behind the culture. Artist career statistics, discographies, chart history, certifications, awards and more.
            </p>
            <div className="mt-7 max-w-2xl"><GlobalSearch size="lg" /></div>
            <div className="mt-4 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <Link key={q.to} to={q.to} className="group inline-flex items-center gap-2 border border-ink-line bg-ink px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-bone hover:border-brand hover:text-brand">
                  {q.label}<span className="text-brand transition-transform group-hover:translate-x-0.5" aria-hidden>→</span>
                </Link>
              ))}
            </div>
          </div>
          {/* Counters (live from Server2K: public records only) */}
          <div className="border border-ink-line bg-ink/80">
            <p className="border-b border-ink-line px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-bone-dim">In the database</p>
            <dl className="grid grid-cols-2 gap-px bg-ink-line sm:grid-cols-3 lg:grid-cols-2">
              {COUNTERS.map((c, i) => {
                const v = data?.counters?.[c.key];
                const body = (
                  <>
                    <dd className="font-display text-4xl leading-none text-bone tabular-nums">{data ? num(v ?? 0) : <span className="inline-block h-8 w-16 animate-pulse bg-ink-raised" />}</dd>
                    <dt className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-bone-dim">{c.label}</dt>
                  </>
                );
                return (
                  <div key={c.key} className={`flex flex-col-reverse bg-ink px-4 py-4 ${i === COUNTERS.length - 1 ? 'col-span-2 sm:col-span-1 lg:col-span-2' : ''}`}>
                    {c.to ? <Link to={c.to} className="flex flex-col-reverse hover:[&_dd]:text-brand">{body}</Link> : body}
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </section>

      <div className={`${WRAP} space-y-14 py-12`}>
        {/* FEATURED ARTISTS */}
        <section>
          <SectionTitle right={<Link to="/artists" className="pb-0.5 text-xs font-bold uppercase tracking-wider text-brand hover:text-bone">View all artists →</Link>}>{data && !data.featured?.length ? 'Artist profiles' : 'Featured artists'}</SectionTitle>
          {!data ? <GridSkeleton n={6} /> : (data.featured?.length ? data.featured : data.recently_updated || []).length ? (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {(data.featured?.length ? data.featured : data.recently_updated).slice(0, 12).map((a) => <ArtistTile key={a.id} a={a} />)}
            </div>
          ) : <div className="mt-5"><Empty>Artist profiles appear here once their research is published.</Empty></div>}
        </section>

        <div className="grid gap-12 lg:grid-cols-[2fr_1fr]">
          {/* RECENTLY ADDED RELEASES */}
          <section>
            <SectionTitle right={<Link to="/albums?sort=added" className="pb-0.5 text-xs font-bold uppercase tracking-wider text-brand hover:text-bone">All releases →</Link>}>Recently added releases</SectionTitle>
            <p className="mt-2 text-xs text-bone-dim">Newest additions to the database — not necessarily new music. The year shown is the original release year.</p>
            {!data ? <GridSkeleton n={8} cols="grid-cols-2 sm:grid-cols-4" /> : data.recent_releases?.length ? (
              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
                {data.recent_releases.slice(0, 8).map((r) => (
                  <Link key={r.id} to={`/albums/${r.slug}`} className="group block">
                    <Cover url={r.cover_url} title={r.title} type={r.release_type} className="transition-opacity group-hover:opacity-80" />
                    <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-bone group-hover:text-brand">{r.title}</p>
                    <p className="mt-0.5 truncate text-xs text-bone-dim">{(r.primary_artists || []).map((a) => a.name).join(', ') || (r.featured_artists?.length ? `feat. ${r.featured_artists.map((a) => a.name).join(', ')}` : '—')}</p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-bone-dim/80">{[yearOf(r.date), releaseType(r.release_type)].filter(Boolean).join(' · ')}</p>
                  </Link>
                ))}
              </div>
            ) : <div className="mt-5"><Empty>Published releases will appear here.</Empty></div>}
          </section>

          {/* RECENTLY UPDATED ARTISTS */}
          <section>
            <SectionTitle>Recently updated</SectionTitle>
            <p className="mt-2 text-xs text-bone-dim">Artist profiles with newly published or re-verified statistics.</p>
            {!data ? <div className="mt-5 space-y-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-14 animate-pulse bg-ink-soft" />)}</div> : data.recently_updated?.length ? (
              <ol className="mt-4 divide-y divide-ink-line border-y border-ink-line">
                {data.recently_updated.map((a) => (
                  <li key={a.id}>
                    <Link to={`/artists/${a.slug}`} className="group flex items-center gap-3 py-2.5">
                      <Portrait image={a.image} name={a.name} className="h-11 w-11 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-bone group-hover:text-brand">{a.name}</p>
                        <p className="truncate text-xs text-bone-dim">{[CAREER_STATUS[a.career_status] && a.career_status !== 'unknown' ? CAREER_STATUS[a.career_status] : null, yearsActive(a)].filter(Boolean).join(' · ') || ' '}</p>
                      </div>
                      <time className="shrink-0 text-[11px] tabular-nums text-bone-dim" dateTime={a.updated_at}>{a.updated_at ? fmtDate(a.updated_at.slice(0, 10), 'day') : ''}</time>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : <div className="mt-5"><Empty>Nothing published yet.</Empty></div>}
          </section>
        </div>

        {/* LATEST ARTICLES (editorial, secondary) */}
        <section>
          <SectionTitle right={<Link to="/news" className="pb-0.5 text-xs font-bold uppercase tracking-wider text-brand hover:text-bone">All articles →</Link>}>Latest articles</SectionTitle>
          {!articles ? <GridSkeleton n={4} cols="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" /> : articles.length ? (
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {articles.map((a) => (
                <Link key={a.id} to={generateNewsUrl(a.id, a.title)} className="group block border border-ink-line hover:border-brand">
                  {(a.thumbnail_url || a.image_url) && <img src={a.thumbnail_url || a.image_url} alt="" loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />}
                  <div className="p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">{fmtDate(String(a.created_at).slice(0, 10), 'day')}</p>
                    <p className="mt-1 line-clamp-3 text-sm font-semibold leading-snug text-bone group-hover:text-brand">{a.title}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : <div className="mt-5"><Empty>No articles yet.</Empty></div>}
        </section>
      </div>
      <Footer />
    </div>
  );
}

function ArtistTile({ a }) {
  return (
    <Link to={`/artists/${a.slug}`} className="group block">
      <div className="relative">
        <Portrait image={a.image} name={a.name} className="aspect-[4/5] w-full" />
        <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand transition-transform group-hover:scale-x-100" aria-hidden />
      </div>
      <p className="mt-2 truncate font-display text-lg uppercase leading-tight text-bone group-hover:text-brand">{a.name}</p>
      <p className="truncate text-xs text-bone-dim">{[a.genres?.[0], yearsActive(a)].filter(Boolean).join(' · ') || ' '}</p>
    </Link>
  );
}

function GridSkeleton({ n, cols = 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6' }) {
  return <div className={`mt-5 grid gap-4 ${cols}`}>{Array.from({ length: n }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse bg-ink-soft" />)}</div>;
}

