// Story page (/news/:id): 2K Overalls write-ups first, then Trends items.
//   editorial header (category, title, byline, date, reading time | lead image)
//   share bar
//   body + media embeds + tags | sidebar: database artist panel(s), ad, trending,
//   Stat Sheet playlist, Submit Music card
//   related articles, more from 2K Overalls, submit-music band
// SEO metadata is unchanged (crawlers get server-rendered HTML from 2koveralls-render).
import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowRight, Clock, TrendingUp } from 'lucide-react';
import SpotifyEmbed from '../components/SpotifyEmbed';
import HilltopMultiBanner from '../components/HilltopMultiBanner';
import HilltopMobileBanner from '../components/HilltopMobileBanner';
import { CATEGORY_LABELS } from '../components/ArticleCard';
import { Breadcrumbs } from '../components/ref/ui';
import ShareBar from '../components/article/ShareBar';
import ArtistPanel from '../components/article/ArtistPanel';
import { generateNewsUrl } from '../utils/slugify';
import { stripMarkdown } from '../utils/markdownUtils';

const API_URL = import.meta.env.VITE_API_URL;
const getList = (path) => fetch(`${API_URL}${path}`).then((r) => (r.ok ? r.json() : [])).then((d) => (Array.isArray(d) ? d : [])).catch(() => []);
const time = (a) => Date.parse(a?.created_at) || 0;
const formatDate = (dateString) =>
  new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const shortDate = (dateString) =>
  new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const readingMinutes = (md) => Math.max(1, Math.round(stripMarkdown(md || '').split(/\s+/).filter(Boolean).length / 230));
const labelOf = (a) => (a?.own ? CATEGORY_LABELS[a.category] || 'Article' : 'Trends');
const imageOf = (a) => a?.thumbnail_url || a?.image_url || null;
const keyOf = (a) => `${a.own ? 'w' : 't'}${a.id}`;

/** Same category and shared tags score higher; newest breaks ties. */
function relatedTo(article, pool, n) {
  const tags = new Set((article.tags || []).map((t) => String(t).toLowerCase()));
  const score = (a) => (a.own === article.own && a.category === article.category ? 2 : 0)
    + 3 * (a.tags || []).filter((t) => tags.has(String(t).toLowerCase())).length;
  return [...pool].sort((x, y) => score(y) - score(x) || time(y) - time(x)).slice(0, n);
}

function BlockHead({ children, icon: Icon, to, link }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3 border-b-2 border-bone pb-1.5">
      <h2 className="flex items-center gap-1.5 font-head text-[15px] font-extrabold uppercase leading-none tracking-[0.02em] text-bone sm:text-[17px]">
        <span className="h-3.5 w-1.5 bg-[#F57818]" aria-hidden />
        {Icon && <Icon className="h-4 w-4 text-[#F57818]" strokeWidth={2.4} aria-hidden />}
        {children}
      </h2>
      {to && (
        <Link to={to} className="group flex shrink-0 items-center gap-1 text-[11.5px] font-bold text-[#c45608] hover:text-bone sm:text-[12.5px]">
          {link}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={2.4} aria-hidden />
        </Link>
      )}
    </div>
  );
}

function SubmitCard() {
  return (
    <section className="theme-dark border-2 border-black bg-[#141414] p-4" data-testid="submit-card">
      <p className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#F57818]">For artists</p>
      <h2 className="mt-1 font-head text-[22px] font-extrabold uppercase leading-[1.02] text-white">
        Submit your <span className="text-[#F57818]">music</span>
      </h2>
      <p className="mt-2 text-[13px] leading-snug text-white/75">Free submissions are considered for an article. Skip the Line gets a dedicated write-up on 2KOveralls.com.</p>
      <Link to="/submit-music" className="mt-3 flex items-center justify-center gap-1.5 bg-[#F57818] px-3 py-2.5 text-[12px] font-extrabold uppercase tracking-[0.1em] text-black hover:bg-white">
        Submit Music <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
      </Link>
    </section>
  );
}

function Trending({ items }) {
  if (!items.length) return null;
  return (
    <section data-testid="trending">
      <BlockHead icon={TrendingUp} to="/trends" link="All">Trending</BlockHead>
      <ol className="divide-y divide-ink-line border-b border-ink-line">
        {items.map((a, i) => (
          <li key={keyOf(a)}>
            <Link to={generateNewsUrl(a.id, a.title)} className="group flex gap-3 py-2.5">
              <span className="w-5 shrink-0 pt-0.5 font-display text-[20px] leading-none text-[#F57818]">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-3 text-[13.5px] font-bold leading-snug text-bone group-hover:text-[#c45608]">{a.title}</span>
                <span className="mt-1 block text-[11px] text-bone-dim">{shortDate(a.created_at)}</span>
              </span>
              {imageOf(a) && <img src={imageOf(a)} alt="" loading="lazy" className="h-[60px] w-[60px] shrink-0 border border-ink-line object-cover" />}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function StoryCard({ a }) {
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group flex h-full flex-col border border-ink-line bg-white transition-colors hover:border-black">
      <div className="relative aspect-[16/10] overflow-hidden bg-ink-raised">
        {imageOf(a) && <img src={imageOf(a)} alt={a.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />}
        <span className="absolute left-0 top-0 bg-[#F57818] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-black">{labelOf(a)}</span>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-3 font-head text-[15px] font-extrabold leading-snug text-bone group-hover:text-[#c45608]">{a.title}</h3>
        <p className="mt-auto pt-2 text-[11px] text-bone-dim">{a.author ? `${a.author} · ` : ''}{shortDate(a.created_at)}</p>
      </div>
    </Link>
  );
}

function CoverageRow({ a }) {
  return (
    <Link to={generateNewsUrl(a.id, a.title)} className="group flex gap-3 border-b border-ink-line py-2.5">
      <div className="h-[64px] w-[88px] shrink-0 overflow-hidden border border-ink-line bg-ink-raised">
        {imageOf(a) && <img src={imageOf(a)} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#c45608]">{labelOf(a)}</p>
        <h3 className="mt-0.5 line-clamp-2 text-[14px] font-bold leading-snug text-bone group-hover:text-[#c45608]">{a.title}</h3>
        <p className="mt-0.5 text-[11px] text-bone-dim">{shortDate(a.created_at)}</p>
      </div>
    </Link>
  );
}

/* eslint-disable no-unused-vars -- react-markdown passes node; it must not reach the DOM */
const MD = {
  h1: ({ node, ...props }) => <h2 {...props} className="mb-3 mt-9 border-b-2 border-[#F57818] pb-1.5 font-head text-[26px] font-extrabold leading-tight text-bone" />,
  h2: ({ node, ...props }) => <h2 {...props} className="mb-3 mt-8 font-head text-[23px] font-extrabold leading-tight text-bone" />,
  h3: ({ node, ...props }) => <h3 {...props} className="mb-2 mt-6 font-head text-[19px] font-extrabold text-bone" />,
  h4: ({ node, ...props }) => <h4 {...props} className="mb-2 mt-5 text-[17px] font-bold text-bone" />,
  p: ({ node, ...props }) => <p {...props} className="mb-5 text-[16.5px] leading-[1.75] text-bone/[0.88] sm:text-[17px]" />,
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#c45608] underline decoration-[#F57818]/50 underline-offset-2 hover:decoration-[#F57818]" />,
  ul: ({ node, ...props }) => <ul {...props} className="mb-5 list-disc space-y-1.5 pl-6 text-[16.5px] leading-[1.7] text-bone/[0.88] marker:text-[#F57818] sm:text-[17px]" />,
  ol: ({ node, ...props }) => <ol {...props} className="mb-5 list-decimal space-y-1.5 pl-6 text-[16.5px] leading-[1.7] text-bone/[0.88] marker:font-bold marker:text-[#c45608] sm:text-[17px]" />,
  li: ({ node, ...props }) => <li {...props} className="pl-1" />,
  blockquote: ({ node, ...props }) => <blockquote {...props} className="my-7 border-l-[5px] border-[#F57818] bg-white py-3 pl-5 pr-4 font-head text-[19px] font-bold leading-snug text-bone [&_p]:mb-0 [&_p]:text-[inherit] [&_p]:leading-[inherit] [&_p]:text-bone" />,
  strong: ({ node, ...props }) => <strong {...props} className="font-bold text-bone" />,
  em: ({ node, ...props }) => <em {...props} className="italic" />,
  hr: ({ node, ...props }) => <hr {...props} className="my-8 border-ink-line" />,
  img: ({ node, ...props }) => <img {...props} loading="lazy" className="my-6 w-full border border-ink-line" />,
  code: ({ node, inline, ...props }) => (inline
    ? <code {...props} className="border border-brand/40 bg-ink-soft px-1.5 py-0.5 font-mono text-sm text-brand" />
    : <code {...props} className="block overflow-x-auto bg-black p-4 font-mono text-sm text-up" />),
  pre: ({ node, ...props }) => <pre {...props} className="my-5 overflow-x-auto bg-black" />,
};
/* eslint-enable no-unused-vars */

function MediaBlock({ title, children }) {
  return (
    <section className="mt-8">
      <BlockHead>{title}</BlockHead>
      {children}
    </section>
  );
}

function NewsDetail() {
  const { id: urlId } = useParams();
  const [article, setArticle] = useState(null);
  const [native, setNative] = useState([]);
  const [trends, setTrends] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Extract numeric ID from URL (e.g., "170-drake-new-album" -> "170")
  const id = urlId.split('-')[0];

  useEffect(() => {
    let live = true;
    setLoading(true); setError(''); setArtists([]);
    (async () => {
      try {
        // Native 2koveralls write-ups first, then Trends / Cry808 cross-promoted
        // content in the shared table — the two tables have separate id spaces.
        const nativeRes = await fetch(`${API_URL}/api/koveralls-articles/${id}`);
        if (nativeRes.ok) {
          const data = await nativeRes.json();
          if (live) setArticle({ ...data, own: true });
          // database artists linked to (or tagged in) this write-up; none = no panel
          fetch(`${API_URL}/api/koveralls-articles/${id}/artists`).then((r) => (r.ok ? r.json() : null))
            .then((d) => { if (live) setArtists(Array.isArray(d?.artists) ? d.artists : []); }).catch(() => {});
          return;
        }
        const response = await fetch(`${API_URL}/api/lowkeygrid/articles/${id}`);
        if (!response.ok) throw new Error('Article not found');
        const data = await response.json();
        if (live) setArticle({ ...data, own: false });
      } catch (err) {
        if (live) setError(err.message);
        console.error(err);
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => { live = false; };
  }, [id]);

  useEffect(() => {
    let live = true;
    Promise.all([getList('/api/koveralls-articles'), getList('/api/lowkeygrid/articles')]).then(([w, t]) => {
      if (!live) return;
      setNative(w.map((a) => ({ ...a, own: true })));
      setTrends(t.map((a) => ({ ...a, own: false })));
    });
    return () => { live = false; };
  }, []);

  // Sidebar trending, related and more coverage: no story twice on the page.
  const lists = useMemo(() => {
    if (!article) return { trending: [], related: [], more: [] };
    const self = keyOf(article);
    const notSelf = (a) => keyOf(a) !== self;
    const trending = [...trends].filter(notSelf).sort((x, y) => time(y) - time(x)).slice(0, 5);
    const used = new Set([self, ...trending.map(keyOf)]);
    const related = relatedTo(article, [...native, ...trends].filter((a) => !used.has(keyOf(a)) && imageOf(a)), 4);
    related.forEach((a) => used.add(keyOf(a)));
    const more = [...native, ...trends].filter((a) => !used.has(keyOf(a))).sort((x, y) => time(y) - time(x)).slice(0, 6);
    return { trending, related, more };
  }, [article, native, trends]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-brand" />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 lg:px-8">
        <p className="text-bone">{error || 'Article not found'}</p>
        <Link to="/" className="mt-4 inline-block text-brand hover:text-bone">← Back to Home</Link>
      </div>
    );
  }

  const articleDescription = stripMarkdown(article.content).substring(0, 160) + '...';
  const articleUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : articleUrl;
  const categoryLabel = CATEGORY_LABELS[article.category] || 'Article';
  const section = article.own ? { label: 'Articles', to: '/articles' } : { label: 'Trends', to: '/trends' };
  const minutes = readingMinutes(article.content);
  const initial = String(article.author || '2').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-ink">
      <Helmet>
        <title>{article.title} | 2K Overalls</title>
        <meta name="description" content={articleDescription} />
        <link rel="canonical" href={articleUrl} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={articleUrl} />
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={articleDescription} />
        {article.image_url && <meta property="og:image" content={article.image_url} />}
        <meta property="og:site_name" content="2K Overalls" />
        <meta property="article:published_time" content={article.created_at} />
        <meta property="article:author" content={article.author} />
        {article.tags && article.tags.map((tag, index) => (
          <meta key={index} property="article:tag" content={tag} />
        ))}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={articleUrl} />
        <meta name="twitter:title" content={article.title} />
        <meta name="twitter:description" content={articleDescription} />
        {article.image_url && <meta name="twitter:image" content={article.image_url} />}
      </Helmet>

      <div className="mx-auto w-full max-w-[1240px] px-3 pb-10 pt-3 sm:px-5 sm:pt-4 lg:px-6">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, section, { label: categoryLabel }]} />

        {/* EDITORIAL HEADER */}
        <header className="mt-2.5 border border-ink-line border-t-[4px] border-t-[#F57818] bg-white" data-testid="article-header">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,44%)]">
            <div className="order-2 flex flex-col p-4 sm:p-6 lg:order-1 lg:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-black px-2 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#F57818]" data-testid="article-category">{categoryLabel}</span>
                <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-bone-dim">2K Overalls</span>
              </div>
              <h1 className="mt-3 font-head text-[27px] font-extrabold leading-[1.08] tracking-[-0.01em] text-bone sm:text-[36px] xl:text-[42px]">{article.title}</h1>
              {article.tags && article.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5" data-testid="article-tags">
                  <span className="mr-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-bone-dim">Filed under</span>
                  {article.tags.map((tag, index) => (
                    <span key={index} className="border border-ink-line bg-ink px-2 py-0.5 text-[12px] font-semibold text-bone">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-auto pt-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink-line pt-3 text-[13px]" data-testid="article-meta">
                  <span className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center bg-[#F57818] font-display text-[15px] text-black" aria-hidden>{initial}</span>
                    <span className="text-bone-dim">By <span className="font-bold text-bone">{article.author}</span></span>
                  </span>
                  <time dateTime={article.created_at} className="text-bone-dim">{formatDate(article.created_at)}</time>
                  <span className="flex items-center gap-1 text-bone-dim"><Clock className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />{minutes} min read</span>
                </div>
              </div>
            </div>
            {article.image_url && (
              <div className="order-1 flex items-center justify-center border-b border-ink-line bg-[#141414] lg:order-2 lg:border-b-0 lg:border-l">
                {/* full artwork, never cropped: natural aspect ratio, capped height, centred on black */}
                <img src={article.image_url} alt={article.title} className="block h-auto max-h-[80vh] w-auto max-w-full object-contain lg:max-h-[560px]" data-testid="article-image" />
              </div>
            )}
          </div>
        </header>

        <ShareBar url={shareUrl} title={article.title}>
          {article.instagram_link && (
            <a href={article.instagram_link} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-black px-3 py-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-bone hover:bg-black hover:text-[#F57818]">
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
              View on Instagram
            </a>
          )}
        </ShareBar>

        <div className="mt-5 grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          {/* ARTICLE BODY */}
          <article className="min-w-0">
            <HilltopMobileBanner />
            <div className="ko-body [&>p:first-of-type]:text-[18px] [&>p:first-of-type]:font-medium [&>p:first-of-type]:leading-[1.65] [&>p:first-of-type]:text-bone sm:[&>p:first-of-type]:text-[19.5px]" data-testid="article-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD}>
                {article.content}
              </ReactMarkdown>
            </div>

            {article.spotify_url && (
              <MediaBlock title="Listen on Spotify">
                <iframe
                  title={`${article.title} on Spotify`}
                  src={article.spotify_url.replace('open.spotify.com', 'open.spotify.com/embed')}
                  width="100%"
                  height="352"
                  frameBorder="0"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                ></iframe>
              </MediaBlock>
            )}

            {article.youtube_url && (
              <MediaBlock title="Watch on YouTube">
                <div className="aspect-video overflow-hidden bg-black">
                  <iframe
                    title={`${article.title} on YouTube`}
                    src={article.youtube_url.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                  ></iframe>
                </div>
              </MediaBlock>
            )}

            {article.soundcloud_url && (
              <MediaBlock title="Listen on SoundCloud">
                <iframe
                  title={`${article.title} on SoundCloud`}
                  width="100%"
                  height="166"
                  scrolling="no"
                  frameBorder="no"
                  allow="autoplay"
                  src={`https://w.soundcloud.com/player/?url=${encodeURIComponent(article.soundcloud_url)}&color=%23f97316&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true`}
                  loading="lazy"
                ></iframe>
              </MediaBlock>
            )}

          </article>

          {/* SIDEBAR */}
          <aside className="min-w-0 space-y-6" aria-label="More from 2K Overalls" data-testid="article-sidebar">
            {artists.length > 0 && <div className="space-y-4">{artists.map((a) => <ArtistPanel key={a.id} artist={a} />)}</div>}
            <div className="hidden border border-ink-line bg-white px-2 py-3 lg:block" data-testid="sidebar-ad">
              <HilltopMultiBanner />
            </div>
            <Trending items={lists.trending} />
            <section data-testid="stat-sheet">
              <BlockHead>The Stat Sheet</BlockHead>
              <div className="h-[352px] overflow-hidden border border-ink-line bg-white empty:hidden">
                <SpotifyEmbed pageType="article" />
              </div>
            </section>
            <div className="lg:sticky lg:top-[calc(var(--hdr,57px)+16px)]">
              <SubmitCard />
            </div>
          </aside>
        </div>

        {/* BELOW THE ARTICLE */}
        {lists.related.length > 0 && (
          <section className="mt-10" data-testid="related">
            <BlockHead to={section.to} link={`All ${section.label.toLowerCase()}`}>Related Articles</BlockHead>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {lists.related.map((a) => <StoryCard key={keyOf(a)} a={a} />)}
            </div>
          </section>
        )}

        {lists.more.length > 0 && (
          <section className="mt-10" data-testid="more-coverage">
            <BlockHead to="/archive" link="Browse the archive">More from 2K Overalls</BlockHead>
            <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
              {lists.more.map((a) => <CoverageRow key={keyOf(a)} a={a} />)}
            </div>
          </section>
        )}

        <section className="theme-dark mt-10 grid items-center gap-4 border-2 border-black bg-[#141414] p-5 sm:grid-cols-[1fr_auto] sm:p-7" data-testid="submit-band">
          <div className="border-l-[5px] border-[#F57818] pl-4">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#F57818]">Submit your music</p>
            <h2 className="mt-1 font-head text-[22px] font-extrabold uppercase leading-[1.05] text-white sm:text-[30px]">Get your record in front of <span className="text-[#F57818]">2K Overalls</span></h2>
            <p className="mt-2 max-w-[60ch] text-[13.5px] leading-snug text-white/75">Submit for free and be considered for an article, or Skip the Line for a dedicated article published on 2KOveralls.com.</p>
          </div>
          <Link to="/submit-music" className="flex items-center justify-center gap-2 bg-[#F57818] px-6 py-3.5 text-[13px] font-extrabold uppercase tracking-[0.1em] text-black hover:bg-white">
            Submit Music <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
          </Link>
        </section>
      </div>
    </div>
  );
}

export default NewsDetail;
