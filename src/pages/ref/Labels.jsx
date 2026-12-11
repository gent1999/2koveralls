// /labels and /labels/:slug.
import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import Footer from '../../components/Footer';
import { ArtistList, ArtistName, Breadcrumbs, Cover, DataTable, Empty, Facts, Loading, NotFound, PageMeta, SectionTitle, WRAP } from '../../components/ref/ui';
import { SourceList } from './ArtistPage';
import { refGet, fmtDate, releaseType, AFFILIATION, titleCase, yearOf, SITE } from '../../lib/ref';

export function LabelsIndex() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [text, setText] = useState(params.get('q') || '');
  useEffect(() => { const t = setTimeout(() => setParams(text.trim() ? { q: text.trim() } : {}, { replace: true }), 250); return () => clearTimeout(t); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { refGet(`/labels?${params}`).then(setData).catch(() => setData({ labels: [], total: 0 })); }, [params]);
  return (
    <div className="bg-ink text-bone">
      <PageMeta title="Record Labels" path="/labels" description="Hip-hop record labels in the 2K Overalls reference database: rosters, affiliation history and releases." />
      <div className={`${WRAP} py-8`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Labels' }]} />
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4 border-b-2 border-bone/90 pb-3">
          <h1 className="font-display text-5xl uppercase leading-none sm:text-6xl">Labels</h1>
          <p className="text-sm text-bone-dim">{data ? `${data.total} labels` : ' '}</p>
        </div>
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search labels…" aria-label="Search labels"
          className="mt-5 w-full border border-ink-line bg-ink px-3 py-2 text-sm text-bone placeholder-bone-dim/70 focus:border-brand focus:outline-none" />
        <div className="mt-6">
          {!data ? <div className="space-y-1">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-8 animate-pulse bg-ink-soft" />)}</div> : (
            <DataTable rows={data.labels} defaultSort="name" empty="No published labels match." columns={[
              { key: 'name', label: 'Label', sort: (l) => l.name, render: (l) => <Link to={`/labels/${l.slug}`} className="font-semibold text-bone hover:text-brand hover:underline">{l.name}</Link> },
              { key: 'cur', label: 'Current artists', abbr: 'CURRENT', align: 'right', firstDir: 'desc', sort: (l) => l.current_artists, render: (l) => l.current_artists },
              { key: 'all', label: 'All artists on record', abbr: 'ALL-TIME', align: 'right', firstDir: 'desc', sort: (l) => l.all_artists, render: (l) => l.all_artists },
              { key: 'rel', label: 'Releases', abbr: 'RELEASES', align: 'right', firstDir: 'desc', sort: (l) => l.releases, render: (l) => l.releases || <span className="text-bone-dim/60">—</span> },
              { key: 'country', label: 'Country', sort: (l) => l.country, render: (l) => l.country || <span className="text-bone-dim/60">—</span>, hideSm: true },
              { key: 'founded', label: 'Founded', sort: (l) => l.founded_year, render: (l) => l.founded_year || <span className="text-bone-dim/60">—</span>, hideSm: true },
            ]} />
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}

const rosterCols = [
  { key: 'artist', label: 'Artist', sort: (t) => t.artist.name, render: (t) => <ArtistName a={t.artist} className="font-semibold text-bone" /> },
  { key: 'type', label: 'Deal', sort: (t) => t.affiliation_type, render: (t) => AFFILIATION[t.affiliation_type] || t.affiliation_type },
  { key: 'from', label: 'From', sort: (t) => t.start_date, render: (t) => fmtDate(t.start_date, t.start_date_precision) || '—' },
  { key: 'to', label: 'To', sort: (t) => t.end_date, render: (t) => (t.status === 'current' ? <b className="text-brand">Present</b> : fmtDate(t.end_date, t.end_date_precision) || '—') },
];

export function LabelPage() {
  const { slug } = useParams();
  const [st, setSt] = useState({ loading: true });
  useEffect(() => { setSt({ loading: true }); refGet(`/labels/${encodeURIComponent(slug)}`).then((d) => setSt({ d })).catch((e) => setSt({ error: e })); }, [slug]);
  if (st.loading) return <Loading />;
  if (st.error?.status === 301) return <Navigate to={`/labels/${st.error.redirect}`} replace />;
  if (st.error) return <><NotFound kind="label" backTo="/labels" backLabel="All labels" /><Footer /></>;
  const { label: l, roster, affiliations, releases, sources } = st.d;
  const ld = { '@context': 'https://schema.org', '@type': 'Organization', name: l.name, url: `${SITE}/labels/${l.slug}`, ...(l.founded_year ? { foundingDate: String(l.founded_year) } : {}) };
  return (
    <div className="bg-ink text-bone">
      <PageMeta title={`${l.name} — Roster, Artists & Releases`} path={`/labels/${l.slug}`} jsonLd={ld}
        description={`${l.name}: current and former artists, affiliation history and releases in the 2K Overalls hip-hop reference database.`} />
      <div className={`${WRAP} pt-6`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Labels', to: '/labels' }, { label: l.name }]} />
        <header className="mt-4 border-b-2 border-bone/90 pb-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">Record label{l.kind && l.kind !== 'other' ? ` · ${titleCase(l.kind)}` : ''}</p>
          <h1 className="mt-1 font-display text-[clamp(2.4rem,6vw,4.5rem)] uppercase leading-[0.9]">{l.name}</h1>
          <div className="mt-4"><Facts items={[
            { label: 'Parent label', value: l.parent ? (l.parent.slug ? <Link to={`/labels/${l.parent.slug}`} className="hover:text-brand hover:underline">{l.parent.name}</Link> : l.parent.name) : null },
            { label: 'Imprints', value: l.imprints?.length ? l.imprints.map((x, i) => <span key={x.id}>{i > 0 && ', '}<Link to={`/labels/${x.slug}`} className="hover:text-brand hover:underline">{x.name}</Link></span>) : null },
            { label: 'Country', value: l.country },
            { label: 'Founded', value: l.founded_year },
            { label: 'Defunct', value: l.defunct_year },
            { label: 'Roster', value: `${roster.current.length} current · ${roster.former.length} former` },
          ]} /></div>
        </header>
      </div>
      <main className={`${WRAP} mt-10 space-y-12`}>
        <section className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionTitle id="current" count={roster.current.length}>Current roster</SectionTitle>
            <div className="mt-3"><DataTable rows={roster.current} rowKey={(t) => t.id} defaultSort="artist" columns={rosterCols} empty="No current artists on record." /></div>
          </div>
          <div>
            <SectionTitle id="former" count={roster.former.length}>Former artists</SectionTitle>
            <div className="mt-3"><DataTable rows={roster.former} rowKey={(t) => t.id} defaultSort="artist" columns={rosterCols} empty="No former artists on record." /></div>
          </div>
        </section>
        {roster.other.length > 0 && (
          <section>
            <SectionTitle id="other" count={roster.other.length}>Other affiliations</SectionTitle>
            <p className="mt-2 text-xs text-bone-dim">Affiliations whose current status is not confirmed.</p>
            <div className="mt-3"><DataTable rows={roster.other} rowKey={(t) => t.id} defaultSort="from" columns={rosterCols} /></div>
          </section>
        )}
        <section>
          <SectionTitle id="history" count={affiliations.length}>Affiliation history</SectionTitle>
          <div className="mt-3"><DataTable rows={affiliations} rowKey={(t) => t.id} defaultSort="from" columns={[...rosterCols, { key: 'status', label: 'Status', sort: (t) => t.status, render: (t) => titleCase(t.status) }]} /></div>
        </section>
        <section>
          <SectionTitle id="releases" count={releases.length}>Releases</SectionTitle>
          <div className="mt-3">{releases.length ? (
            <DataTable rows={releases} defaultSort="date" defaultDir="desc" columns={[
              { key: 'title', label: 'Release', sort: (r) => r.title, render: (r) => <span className="flex items-center gap-2.5"><span className="w-8 shrink-0"><Cover url={r.cover_url} title={r.title} type={r.release_type} className="!p-0 [&>span]:hidden" /></span>{r.slug ? <Link to={`/albums/${r.slug}`} className="font-semibold text-bone hover:text-brand hover:underline">{r.title}</Link> : r.title}</span> },
              { key: 'artist', label: 'Artist', render: (r) => <ArtistList list={r.primary_artists} max={3} /> },
              { key: 'type', label: 'Type', sort: (r) => r.release_type, render: (r) => releaseType(r.release_type) },
              { key: 'date', label: 'Released', sort: (r) => r.date, firstDir: 'desc', render: (r) => fmtDate(r.date, r.precision) || yearOf(r.date) || '—' },
              { key: 'role', label: 'Label role', render: (r) => titleCase(r.role), hideSm: true },
            ]} />
          ) : <Empty>No releases linked to this label are published yet.</Empty>}</div>
        </section>
        <section><SectionTitle id="sources" count={sources.length}>Sources</SectionTitle><div className="mt-3"><SourceList sources={sources} /></div></section>
      </main>
      <Footer />
    </div>
  );
}
