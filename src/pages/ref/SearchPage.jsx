// /search?q= — full global search results.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Footer from '../../components/Footer';
import GlobalSearch, { flattenResults } from '../../components/ref/GlobalSearch';
import { Breadcrumbs, Empty, PageMeta, SectionTitle, WRAP } from '../../components/ref/ui';
import { refGet } from '../../lib/ref';

export default function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get('q') || '').trim();
  const [res, setRes] = useState(null);
  useEffect(() => {
    if (q.length < 2) { setRes(null); return; }
    setRes(undefined);
    refGet(`/search?q=${encodeURIComponent(q)}`).then(setRes).catch(() => setRes(null));
  }, [q]);
  const items = flattenResults(res);
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <div className="bg-ink text-bone">
      <PageMeta title={q ? `Search: ${q}` : 'Search'} path="/search" noindex />
      <div className={`${WRAP} py-8`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />
        <h1 className="mt-3 font-display text-5xl uppercase leading-none">{q ? <>Results for <span className="text-brand">“{q}”</span></> : 'Search'}</h1>
        <div className="mt-5 max-w-2xl"><GlobalSearch size="lg" /></div>
        <div className="mt-8 space-y-10">
          {res === undefined && <p className="text-sm text-bone-dim">Searching…</p>}
          {res && !items.length && <Empty>No public records match “{q}”.</Empty>}
          {groups.map((g) => (
            <section key={g}>
              <SectionTitle count={items.filter((i) => i.group === g).length}>{g}</SectionTitle>
              <ul className="mt-2 divide-y divide-ink-line border-b border-ink-line">
                {items.filter((i) => i.group === g).map((i) => (
                  <li key={i.key}><Link to={i.to} className="flex items-baseline justify-between gap-4 py-2 hover:text-brand"><span className="font-semibold">{i.title}</span><span className="text-xs text-bone-dim">{i.sub}</span></Link></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
}
