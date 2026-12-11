// Home: a 50/50 split. Left = the reference database (10 artists from Server2K,
// then the live database counters). Right = the publication (the admin-featured
// article, else the latest, then three more). Both columns end on one line.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import { PageMeta, Portrait, WRAP } from '../components/ref/ui';
import { refGet, num, fmtDate, yearsActive } from '../lib/ref';
import { generateNewsUrl } from '../utils/slugify';
import { stripMarkdown } from '../utils/markdownUtils';

const API_URL = import.meta.env.VITE_API_URL;
const COUNTERS = [
  { key: 'artists', label: 'Artists', to: '/artists' },
  { key: 'releases', label: 'Releases', to: '/albums' },
  { key: 'songs', label: 'Songs', to: '/songs' },
  { key: 'chart_runs', label: 'Chart runs' },
  { key: 'certifications', label: 'Certifications' },
];
const eyebrow = 'text-[11px] font-bold uppercase tracking-[0.24em] text-brand';
const quiet = 'text-[11px] font-bold uppercase tracking-[0.16em] text-bone-dim hover:text-brand';
const dateOf = (a) => (a?.created_at ? fmtDate(String(a.created_at).slice(0, 10), 'day') : '');
const excerpt = (a, n = 170) => {
  const t = stripMarkdown(a?.content || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t;
};

export default function Home() {
  const [data, setData] = useState(null);
  const [articles, setArticles] = useState(null);
  const [featured, setFeatured] = useState(undefined);
  useEffect(() => {
    refGet('/home').then(setData).catch(() => setData({ error: true }));
    fetch(`${API_URL}/api/koveralls-articles`).then((r) => r.json()).then((a) => setArticles(Array.isArray(a) ? a : [])).catch(() => setArticles([]));
    fetch(`${API_URL}/api/koveralls-articles/featured/article`).then((r) => r.json()).then((d) => setFeatured(d?.article || null)).catch(() => setFeatured(null));
  }, []);
  const lead = featured === undefined || !articles ? undefined : (featured || articles[0] || null);
  const more = articles && lead !== undefined ? articles.filter((a) => a.id !== lead?.id).slice(0, 3) : null;
  const artists = data?.home_artists || [];
  const ld = {
    '@context': 'https://schema.org', '@type': 'WebSite', name: '2K Overalls', url: 'https://2koveralls.com/',
    description: 'The hip-hop reference database and publication: artist career statistics, discographies, chart history, certifications, awards and articles.',
    potentialAction: { '@type': 'SearchAction', target: 'https://2koveralls.com/search?q={search_term_string}', 'query-input': 'required name=search_term_string' },
  };

  return (
    <div className="bg-ink text-bone">
      <PageMeta path="/" description="The hip-hop reference database and publication. Artist career statistics, discographies, chart history, certifications, awards and articles." jsonLd={ld} />

      <div className={`${WRAP} grid gap-8 py-6 xl:grid-cols-2 xl:gap-5 xl:py-8`}>
        {/* ── LEFT: the database ── */}
        <section className="flex min-w-0 flex-col" aria-labelledby="home-db">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className={eyebrow}>The hip-hop reference database</p>
              <h1 id="home-db" className="mt-2 font-display text-[clamp(2.6rem,5vw,4.25rem)] uppercase leading-[0.88] tracking-tight">
                Rap has stats now<span className="text-brand">.</span>
              </h1>
            </div>
          </div>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-bone-dim sm:text-[15px]">
            Explore artist overalls, career statistics, discographies, chart history, certifications, awards and more.
          </p>

          <div className="mt-5 flex items-center justify-between border-b border-ink-line pb-2">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-bone">Artists</h2>
            <Link to="/artists" className={quiet}>View all artists <span className="text-brand" aria-hidden>→</span></Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {!data ? Array.from({ length: 10 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse bg-ink-raised" />)
              : artists.map((a) => <ArtistCard key={a.id} a={a} />)}
          </div>
          {data && !artists.length && <p className="mt-3 text-sm text-bone-dim">Artist profiles appear here as research is added.</p>}

          {/* database overview (public records, live from Server2K) */}
          <dl className="mt-5 grid grid-cols-2 border border-ink-line sm:grid-cols-5 xl:mt-auto">
            {COUNTERS.map((c, i) => {
              const v = data?.counters?.[c.key];
              const inner = (
                <>
                  <dd className="font-display text-[2rem] leading-none text-brand tabular-nums">{data ? (v != null ? num(v) : '—') : <span className="inline-block h-7 w-12 animate-pulse bg-ink-raised" />}</dd>
                  <dt className="mt-1 truncate text-[10px] font-bold uppercase tracking-[0.06em] text-bone-dim 2xl:tracking-[0.12em]">{c.label}</dt>
                </>
              );
              return (
                <div key={c.key} className={`flex flex-col-reverse border-ink-line px-2.5 py-3 ${i ? 'sm:border-l' : ''} ${i < 4 ? 'border-b sm:border-b-0' : 'col-span-2 sm:col-span-1'} ${i % 2 ? 'border-l' : ''}`}>
                  {c.to ? <Link to={c.to} className="flex flex-col-reverse hover:[&_dd]:text-bone">{inner}</Link> : inner}
                </div>
              );
            })}
          </dl>
        </section>

        {/* ── RIGHT: the publication ── */}
        <section className="flex min-w-0 flex-col" aria-label="Articles">
          {lead === undefined ? <div className="min-h-[360px] flex-1 animate-pulse bg-ink-soft" /> : lead ? <FeaturedArticle a={lead} isFeatured={!!featured} /> : (
            <div className="flex min-h-[300px] flex-1 items-center justify-center border border-ink-line text-sm text-bone-dim">No articles yet.</div>
          )}
          <div className="mt-4 flex items-center justify-between border-b border-ink-line pb-2">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-bone">Latest articles</h2>
            <Link to="/news" className={quiet}>View all articles <span className="text-brand" aria-hidden>→</span></Link>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
            {!more ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-44 animate-pulse bg-ink-soft" />) : (
              <>
                {more.map((a) => <ArticleCard key={a.id} a={a} />)}
                {more.length < 3 && (
                  <Link to="/news" className="group flex min-h-[120px] flex-col justify-end border border-ink-line p-3 hover:border-brand">
                    <span className="font-display text-xl uppercase leading-none text-bone group-hover:text-brand">More from 2K Overalls</span>
                    <span className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-brand">All articles →</span>
                  </Link>
                )}
              </>
            )}
          </div>
        </section>
      </div>
      <Footer />
    </div>
  );
}

function ArtistCard({ a }) {
  return (
    <Link to={`/artists/${a.slug}`} className="group block min-w-0">
      {a.image ? <Portrait image={a.image} name={a.name} className="aspect-[4/5] w-full" sizes="(min-width: 640px) 20vw, 45vw" /> : (
        <div className="relative flex aspect-[4/5] w-full items-end overflow-hidden border border-ink-line bg-[#141414] p-2" role="img" aria-label={`${a.name} (no portrait yet)`}>
          <span className="absolute right-0 top-0 h-3 w-3 bg-brand" aria-hidden />
          <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-bone-dim/60">No portrait yet</span>
        </div>
      )}
      <div className="mt-1.5 flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[17px] uppercase leading-tight text-bone group-hover:text-brand">{a.name}</p>
          <p className="truncate text-[11px] leading-snug text-bone-dim">{yearsActive(a) || ' '}</p>
          <p className="truncate text-[11px] leading-snug text-bone-dim">{a.releases ? `${a.releases} release${a.releases === 1 ? '' : 's'}` : ' '}</p>
        </div>
        <span className="pt-0.5 text-sm font-bold text-brand transition-transform group-hover:translate-x-0.5" aria-hidden>→</span>
      </div>
    </Link>
  );
}

function FeaturedArticle({ a, isFeatured }) {
  const img = a.image_url || a.thumbnail_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group relative flex min-h-[360px] flex-1 flex-col justify-between overflow-hidden border border-ink-line bg-ink-soft sm:min-h-[440px]">
      {img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover transition-opacity group-hover:opacity-90" fetchpriority="high" decoding="async" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/10" aria-hidden />
      <p className="relative m-4 self-start bg-brand px-2 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-ink">{isFeatured ? 'Featured article' : 'Latest article'}</p>
      <div className="relative p-4 sm:p-6">
        <h2 className="font-display text-[clamp(1.9rem,3.4vw,3.1rem)] uppercase leading-[0.92] text-bone group-hover:text-brand">{a.title}</h2>
        {excerpt(a) && <p className="mt-3 line-clamp-3 max-w-2xl text-sm leading-relaxed text-bone/80">{excerpt(a)}</p>}
        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.16em] text-bone-dim">
          {[a.author ? `By ${a.author}` : null, dateOf(a)].filter(Boolean).join(' · ')}
        </p>
      </div>
    </Link>
  );
}

function ArticleCard({ a }) {
  const img = a.thumbnail_url || a.image_url;
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group flex flex-col border border-ink-line hover:border-brand">
      {img ? <img src={img} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" /> : <div className="aspect-[16/10] w-full bg-ink-raised" />}
      <div className="flex flex-1 flex-col p-2.5">
        <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-bone group-hover:text-brand">{a.title}</p>
        <p className="mt-auto pt-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-bone-dim">{dateOf(a)}</p>
      </div>
    </Link>
  );
}
