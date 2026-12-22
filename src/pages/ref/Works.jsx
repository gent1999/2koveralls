// /albums and /songs directories.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlphaNav, ArtistList, Breadcrumbs, Cover, DataTable, Empty, PageMeta, Pager, Thumb, WRAP } from '../../components/ref/ui';
import { refGet, fmtDate, releaseType, yearOf, RELEASE_TYPES_PLURAL } from '../../lib/ref';

function useListState() {
  const [params, setParams] = useSearchParams();
  const set = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v) next.set(k, v); else next.delete(k); }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };
  return [params, set];
}

function SearchBox({ params, set, placeholder }) {
  const [text, setText] = useState(params.get('q') || '');
  useEffect(() => { const t = setTimeout(() => { if ((params.get('q') || '') !== text.trim()) set({ q: text.trim() }); }, 250); return () => clearTimeout(t); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder}
    className="w-full border border-ink-line bg-ink px-3 py-2 text-sm text-bone placeholder-bone-dim/70 focus:border-brand focus:outline-none" />;
}

function Head({ title, crumbs, total, noun }) {
  return (
    <>
      <Breadcrumbs items={crumbs} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4 border-b-2 border-bone/90 pb-3">
        <h1 className="text-[26px] font-extrabold leading-tight tracking-tight sm:text-5xl">{title}</h1>
        <p className="text-sm text-bone-dim">{total !== undefined ? `${total.toLocaleString('en-US')} ${noun}` : ' '}</p>
      </div>
    </>
  );
}

export function Albums() {
  const [params, set] = useListState();
  const [data, setData] = useState(null);
  const view = params.get('view') || 'grid';
  useEffect(() => {
    const qs = new URLSearchParams(params); qs.delete('view'); qs.set('per', '48');
    refGet(`/releases?${qs}`).then(setData).catch(() => setData({ releases: [], total: 0, types: [] }));
  }, [params]);
  const type = params.get('type') || '';
  return (
    <div className="bg-ink text-bone">
      <PageMeta title="Albums, Mixtapes & EPs" path="/albums" description="Hip-hop albums, mixtapes and EPs in the 2K Overalls reference database, with chart peaks and certifications." />
      <div className={`${WRAP} py-4 sm:py-8`}>
        <Head title="Albums" crumbs={[{ label: 'Home', to: '/' }, { label: 'Albums' }]} total={data?.total} noun="releases" />
        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto]">
          <SearchBox params={params} set={set} placeholder="Search releases…" />
          <div className="flex flex-wrap items-center gap-2">
            <select value={params.get('sort') || 'title'} onChange={(e) => set({ sort: e.target.value === 'title' ? '' : e.target.value })} aria-label="Sort" className="border border-ink-line bg-ink px-2 py-1.5 text-sm text-bone">
              <option value="title">Title (A–Z)</option><option value="date">Release date (newest)</option><option value="added">Recently added</option>
            </select>
            <div className="flex border border-ink-line" role="group" aria-label="View">
              {['grid', 'list'].map((v) => <button key={v} type="button" onClick={() => set({ view: v === 'grid' ? '' : v, page: params.get('page') || '' })} aria-pressed={view === v} className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${view === v ? 'bg-bone text-ink' : 'text-bone-dim hover:text-bone'}`}>{v}</button>)}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[{ value: '' }, ...(data?.types || [])].map((t) => (
            <button key={t.value || 'all'} type="button" onClick={() => set({ type: t.value })} aria-pressed={type === t.value}
              className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${type === t.value ? 'border-brand bg-brand text-ink' : 'border-ink-line text-bone-dim hover:text-bone'}`}>
              {t.value ? `${RELEASE_TYPES_PLURAL[t.value] || t.value} (${t.count})` : 'All types'}
            </button>
          ))}
        </div>
        <div className="mt-3"><AlphaNav active={params.get('letter') || ''} onPick={(l) => set({ letter: l })} /></div>
        <div className="mt-6">
          {!data ? <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">{Array.from({ length: 12 }).map((_, i) => <div key={i} className="aspect-square animate-pulse bg-ink-soft" />)}</div>
            : !data.releases.length ? <Empty>No releases match.</Empty>
              : view === 'list' ? (
                <DataTable rows={data.releases} defaultSort={null} columns={[
                  { key: 'title', label: 'Title', sort: (r) => r.title, render: (r) => <Link to={`/albums/${r.slug}`} className="font-semibold text-bone hover:text-brand hover:underline">{r.title}</Link> },
                  { key: 'artist', label: 'Artist', render: (r) => <ArtistList list={r.primary_artists} max={3} /> },
                  { key: 'type', label: 'Type', sort: (r) => r.release_type, render: (r) => releaseType(r.release_type) },
                  { key: 'date', label: 'Released', sort: (r) => r.date, className: 'whitespace-nowrap', render: (r) => fmtDate(r.date, r.precision) || '—' },
                  { key: 'added', label: 'Added', sort: (r) => r.added_at, firstDir: 'desc', render: (r) => fmtDate(r.added_at?.slice(0, 10), 'day'), hideSm: true },
                ]} />
              ) : (
                <div className="grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 sm:gap-x-4 sm:gap-y-6 lg:grid-cols-6">
                  {data.releases.map((r) => (
                    <div key={r.id}>
                      <Link to={`/albums/${r.slug}`} className="group block"><Cover url={r.cover_url} title={r.title} type={r.release_type} className="group-hover:opacity-80" />
                        <p className="mt-1 line-clamp-2 text-[11.5px] font-semibold leading-snug text-bone group-hover:text-brand sm:mt-2 sm:text-sm">{r.title}</p></Link>
                      <p className="mt-0.5 truncate text-[10px] text-bone-dim sm:text-xs"><ArtistList list={r.primary_artists} max={2} /></p>
                      <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-[0.04em] text-bone-dim/80 sm:mt-1 sm:text-[11.5px] sm:tracking-[0.06em]">{[yearOf(r.date), releaseType(r.release_type)].filter(Boolean).join(' · ')}</p>
                    </div>
                  ))}
                </div>
              )}
        </div>
        {data && <div className="mt-6"><Pager page={data.page} per={data.per} total={data.total} onPage={(p) => set({ page: String(p) })} /></div>}
      </div>
    </div>
  );
}

export function Songs() {
  const [params, set] = useListState();
  const [data, setData] = useState(null);
  useEffect(() => {
    const qs = new URLSearchParams(params); qs.set('per', '100');
    refGet(`/songs?${qs}`).then(setData).catch(() => setData({ songs: [], total: 0 }));
  }, [params]);
  return (
    <div className="bg-ink text-bone">
      <PageMeta title="Songs" path="/songs" description="Hip-hop songs in the 2K Overalls reference database: credits, Billboard Hot 100 runs and RIAA certifications." />
      <div className={`${WRAP} py-4 sm:py-8`}>
        <Head title="Songs" crumbs={[{ label: 'Home', to: '/' }, { label: 'Songs' }]} total={data?.total} noun="songs" />
        <div className="mt-5"><SearchBox params={params} set={set} placeholder="Search songs…" /></div>
        <div className="mt-3"><AlphaNav active={params.get('letter') || ''} onPick={(l) => set({ letter: l })} /></div>
        <div className="mt-6">
          {!data ? <div className="space-y-1">{Array.from({ length: 12 }).map((_, i) => <div key={i} className="h-8 animate-pulse bg-ink-soft" />)}</div>
            : <DataTable rows={data.songs} defaultSort={null} empty="No songs match." columns={[
              { key: 'title', label: 'Song', sort: (s) => s.title, render: (s) => <span className="flex items-center gap-2.5"><Thumb url={s.cover_url} /><span className="min-w-0"><Link to={`/songs/${s.slug}`} className="font-semibold text-bone hover:text-brand hover:underline">{s.title}</Link>{s.version && <span className="ml-1 text-xs text-bone-dim">({s.version})</span>}</span></span> },
              { key: 'artist', label: 'Artist', render: (s) => <ArtistList list={s.primary_artists} max={3} /> },
              { key: 'feat', label: 'Featuring', render: (s) => <ArtistList list={s.featured_artists} max={3} /> },
              { key: 'release', label: 'Release', render: (s) => (s.release ? (s.release.slug ? <Link to={`/albums/${s.release.slug}`} className="hover:text-brand hover:underline">{s.release.title}</Link> : s.release.title) : <span className="text-bone-dim/60">—</span>), hideSm: true },
              { key: 'date', label: 'Released', sort: (s) => s.date, className: 'whitespace-nowrap', render: (s) => fmtDate(s.date, s.precision) || <span className="text-bone-dim/60">—</span> },
            ]} />}
        </div>
        {data && <div className="mt-6"><Pager page={data.page} per={data.per} total={data.total} onPage={(p) => set({ page: String(p) })} /></div>}
      </div>
    </div>
  );
}
