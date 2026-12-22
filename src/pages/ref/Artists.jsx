// /artists: the public artist directory (no 2K Overall rating required; only
// artists with published research). Search incl. aliases, A–Z, filters, sort,
// grid / compact list, paging. State lives in the URL (shareable, crawlable).
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlphaNav, Breadcrumbs, DataTable, Empty, PageMeta, Pager, Portrait, WRAP } from '../../components/ref/ui';
import { refGet, CAREER_STATUS, KIND, yearsActive, fmtDate } from '../../lib/ref';
import { locationOf } from '../../lib/place';

export default function Artists() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [text, setText] = useState(params.get('q') || '');
  const view = params.get('view') || 'grid';
  const set = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v) next.set(k, v); else next.delete(k); }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };
  useEffect(() => { const t = setTimeout(() => { if ((params.get('q') || '') !== text.trim()) set({ q: text.trim() }); }, 250); return () => clearTimeout(t); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const qs = new URLSearchParams(params); qs.delete('view'); qs.set('per', '48');
    refGet(`/artists?${qs}`).then(setData).catch(() => setData({ artists: [], total: 0, facets: {} }));
  }, [params]);
  const f = data?.facets || {};
  const select = (key, label, options, fmt = (x) => x) => (
    <label className="flex flex-col gap-1">
      <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-bone-dim">{label}</span>
      <select value={params.get(key) || ''} onChange={(e) => set({ [key]: e.target.value })}
        className="border border-ink-line bg-ink px-2 py-1.5 text-sm text-bone focus:border-brand focus:outline-none">
        <option value="">All</option>
        {(options || []).map((o) => <option key={o.value} value={o.value}>{fmt(o.value)} ({o.count})</option>)}
      </select>
    </label>
  );

  return (
    <div className="bg-ink text-bone">
      <PageMeta title="Artists" path="/artists" description="Browse hip-hop artists in the 2K Overalls reference database: career statistics, discographies, chart history and certifications." />
      <div className={`${WRAP} py-4 sm:py-8`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Artists' }]} />
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4 border-b-2 border-bone/90 pb-3">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight sm:text-5xl">Artists</h1>
          <p className="text-sm text-bone-dim">{data ? `${data.total.toLocaleString('en-US')} ${data.total === 1 ? 'artist' : 'artists'}` : ' '}</p>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto]">
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search by name or alias…" aria-label="Search artists"
            className="w-full border border-ink-line bg-ink px-3 py-2 text-sm text-bone placeholder-bone-dim/70 focus:border-brand focus:outline-none" />
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-bone-dim">Sort
              <select value={params.get('sort') || 'name'} onChange={(e) => set({ sort: e.target.value === 'name' ? '' : e.target.value })} className="border border-ink-line bg-ink px-2 py-1.5 text-sm text-bone">
                <option value="name">Name (A–Z)</option><option value="updated">Recently updated</option>
              </select>
            </label>
            <div className="flex border border-ink-line" role="group" aria-label="View">
              {['grid', 'list'].map((v) => (
                <button key={v} type="button" onClick={() => set({ view: v === 'grid' ? '' : v, page: params.get('page') || '' })} aria-pressed={view === v}
                  className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${view === v ? 'bg-bone text-ink' : 'text-bone-dim hover:text-bone'}`}>{v}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-3"><AlphaNav active={params.get('letter') || ''} available={f.letters} onPick={(l) => set({ letter: l })} /></div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {select('kind', 'Type', f.kinds, (v) => KIND[v] || v)}
          {select('genre', 'Genre', f.genres)}
          {select('status', 'Career status', f.career_statuses, (v) => CAREER_STATUS[v] || v)}
          {select('location', 'Location', f.locations)}
        </div>

        <div className="mt-6">
          {!data ? <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">{Array.from({ length: 12 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse bg-ink-soft" />)}</div>
            : !data.artists.length ? <Empty>No artist profiles match these filters.</Empty>
              : view === 'list' ? (
                <DataTable rowKey={(a) => a.id} rows={data.artists} defaultSort={null} columns={[
                  { key: 'name', label: 'Artist', sort: (a) => a.name, render: (a) => (
                    <Link to={`/artists/${a.slug}`} className="flex items-center gap-2.5 font-semibold text-bone hover:text-brand">
                      <Portrait image={a.image} name={a.name} className="h-8 w-8 shrink-0" />{a.name}
                    </Link>) },
                  { key: 'kind', label: 'Type', sort: (a) => a.kind, render: (a) => KIND[a.kind] || a.kind, hideSm: true },
                  { key: 'genres', label: 'Genres', render: (a) => (a.genres || []).join(', ') || <span className="text-bone-dim/60">—</span>, hideSm: true },
                  { key: 'years', label: 'Active', sort: (a) => a.career_start?.date, render: (a) => yearsActive(a) || <span className="text-bone-dim/60">—</span> },
                  { key: 'status', label: 'Status', sort: (a) => a.career_status, render: (a) => (a.career_status ? CAREER_STATUS[a.career_status] : <span className="text-bone-dim/60">—</span>), hideSm: true },
                  { key: 'from', label: 'From', sort: (a) => locationOf(a), render: (a) => a.hometown || a.birthplace || <span className="text-bone-dim/60">—</span>, hideSm: true },
                  { key: 'updated', label: 'Updated', align: 'right', sort: (a) => a.updated_at, firstDir: 'desc', render: (a) => (a.updated_at ? fmtDate(a.updated_at.slice(0, 10), 'day') : '—') },
                ]} />
              ) : (
                <div className="grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 sm:gap-x-4 sm:gap-y-6 lg:grid-cols-6">
                  {data.artists.map((a) => (
                    <Link key={a.id} to={`/artists/${a.slug}`} className="group block">
                      <Portrait image={a.image} name={a.name} className="aspect-[4/5] w-full" />
                      <p className="mt-1 truncate text-[12px] font-semibold leading-tight text-bone group-hover:text-brand sm:mt-2 sm:text-[15px]">{a.name}</p>
                      <p className="truncate text-[10px] text-bone-dim sm:text-xs">{[yearsActive(a), a.hometown?.split(',')[0]].filter(Boolean).join(' · ') || KIND[a.kind]}</p>
                    </Link>
                  ))}
                </div>
              )}
        </div>
        {data && <div className="mt-6"><Pager page={data.page} per={data.per} total={data.total} onPage={(p) => set({ page: String(p) })} /></div>}
      </div>
    </div>
  );
}
