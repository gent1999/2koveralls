import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import ArticleCard from '../components/ArticleCard';
import { generateNewsUrl } from '../utils/slugify';

// /news (the original list, unchanged), /trends (same feed) and /articles
// (2K Overalls features, interviews and reviews). Story pages stay at /news/:id.
const KINDS = {
  news: { path: '/api/lowkeygrid/articles', title: 'Articles', blurb: 'News, rating updates, and rap culture coverage.', desc: 'Stay updated with the latest in hip-hop and music culture.', empty: 'No articles yet. Check back soon!' },
  trends: { path: '/api/lowkeygrid/articles', title: 'Trends', blurb: 'Hip-hop news, chart moves and rising artists.', desc: 'Hip-hop news, chart moves and rising artists from 2K Overalls.', empty: 'No trends yet. Check back soon!' },
  archive: { paths: ['/api/koveralls-articles', '/api/lowkeygrid/articles'], oldestFirst: true, title: 'From the Archives', blurb: 'Every published trend and article, oldest first.', desc: 'Every 2K Overalls trend and article, oldest first.', empty: 'Nothing in the archive yet.' },
  articles: { path: '/api/koveralls-articles', title: 'Articles', blurb: 'Artist features, interviews and music reviews from 2K Overalls.', desc: 'Artist features, interviews and music reviews from 2K Overalls.', empty: 'No articles yet. Check back soon!' },
};

// /articles?type=review etc. (the homepage "View all" links)
const TYPES = {
  review: { title: 'New Music', blurb: 'Single, EP and album reviews from 2K Overalls.' },
  article: { title: 'Artist Spotlights', blurb: 'Artist features and profiles from 2K Overalls.' },
  interview: { title: 'Interviews', blurb: 'Artist interviews from 2K Overalls.' },
  'rating_update,rankings': { title: 'By the Numbers', blurb: 'Ratings, rankings and career milestones from 2K Overalls.' },
};
const time = (a) => Date.parse(a?.created_at) || 0;

function News({ kind = 'news' }) {
  const [params] = useSearchParams();
  const type = kind === 'articles' ? params.get('type') : null;
  const typeCfg = type ? TYPES[type] : null;
  const base = KINDS[kind] || KINDS.news;
  const cfg = typeCfg ? { ...base, ...typeCfg, desc: typeCfg.blurb, empty: 'Nothing here yet. Check back soon!' } : base;
  const paths = cfg.paths || [cfg.path];
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const API_URL = import.meta.env.VITE_API_URL;

  useEffect(() => {
    setLoading(true); setError('');
    fetchArticles();
  }, [paths.join('|'), type]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchArticles = async () => {
    try {
      const lists = await Promise.all(paths.map(async (p) => {
        const response = await fetch(`${API_URL}${p}`);
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) throw new Error(data?.message || `HTTP ${response.status}`);
        return data;
      }));
      let data = lists.flat();
      if (type) { const want = type.split(','); data = data.filter((a) => want.includes(a.category)); }
      if (cfg.oldestFirst) data = [...data].sort((x, y) => time(x) - time(y));
      setArticles(data);
    } catch (error) {
      setError('Failed to fetch articles');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink">
      <Helmet>
        <title>{`${cfg.title} | 2K Overalls`}</title>
        <meta name="description" content={cfg.desc} />
        <meta property="og:title" content={`${cfg.title} | 2K Overalls`} />
        <meta property="og:site_name" content="2K Overalls" />
      </Helmet>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-[26px] font-extrabold tracking-tight text-bone sm:text-5xl">{cfg.title}</h1>
        <p className="mt-2 text-sm text-bone-dim">{cfg.blurb}</p>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-brand" />
          </div>
        ) : error ? (
          <p className="mt-8 border border-down bg-ink-soft p-4 text-sm text-down">{error}</p>
        ) : articles.length === 0 ? (
          <p className="mt-8 border border-ink-line bg-ink-soft p-10 text-center text-sm text-bone-dim">
            {cfg.empty}
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} to={generateNewsUrl(article.id, article.title)} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

export default News;
