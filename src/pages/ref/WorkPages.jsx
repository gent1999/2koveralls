// /albums/:slug and /songs/:slug.
import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArtistList, Automated, Breadcrumbs, Cover, DataTable, Empty, Facts, Loading, NotFound, PageMeta, SectionTitle, Thumb, WorkName, WRAP } from '../../components/ref/ui';
import { AwardTable, CertTable, ChartTable, StreamTable } from '../../components/ref/tables';
import { SourceList } from './ArtistPage';
import { refGet, fmtDate, releaseType, num, titleCase, SITE, certLevel, yearOf } from '../../lib/ref';

function useRefData(path) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    setState({ loading: true });
    refGet(path).then((d) => setState({ d })).catch((e) => setState({ error: e }));
  }, [path]);
  return state;
}
const dur = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : null);

function Block({ id, title, rows, children }) {
  if (!rows?.length) return null;
  return <section><SectionTitle id={id} count={rows.length}>{title}</SectionTitle><div className="mt-3">{children}</div></section>;
}

// a missing weeks figure is unknown, never zero: the total is then a minimum
const weeksTotal = (charts) => { const known = charts.filter((c) => c.weeks_on_chart); if (!known.length) return null; const n = known.reduce((t, c) => t + c.weeks_on_chart, 0); return known.length < charts.length ? `≥${n}` : n; };

function Highlights({ charts, certs }) {
  const best = (slug) => charts.filter((c) => c.chart === slug && c.peak_position).sort((a, b) => a.peak_position - b.peak_position)[0];
  const cur = certs.filter((c) => c.is_current).sort((a, b) => (b.units || 0) - (a.units || 0))[0];
  const cells = [
    { label: 'Billboard 200 peak', short: 'B200 peak', v: best('billboard-200')?.peak_position },
    { label: 'Hot 100 peak', short: 'Hot 100 pk', v: best('billboard-hot-100')?.peak_position },
    { label: 'Chart weeks', short: 'Weeks', v: weeksTotal(charts), hint: 'Total weeks across listed chart runs (at least, when some runs have no weeks figure)' },
    { label: 'RIAA', v: cur ? certLevel(cur) : null },
  ].filter((c) => c.v !== null && c.v !== undefined);
  if (!cells.length) return null;
  return (
    <div className="mt-3 grid auto-cols-fr grid-flow-col border-y-2 border-bone/90 sm:mt-5 sm:grid-flow-row sm:grid-cols-4">
      {cells.map((c) => (
        <div key={c.label} className="min-w-0 border-r border-ink-line px-2 py-2 last:border-r-0 sm:px-3 sm:py-2.5" title={c.hint}>
          <p className="truncate text-[9px] font-semibold uppercase tracking-[0.04em] text-bone-dim sm:text-[11.5px] sm:tracking-[0.06em]"><span className="sm:hidden">{c.short || c.label}</span><span className="hidden sm:inline">{c.label}</span></p>
          <p className="mt-1 font-display text-[22px] leading-none sm:text-3xl sm:leading-none">{typeof c.v === 'number' && c.label.includes('peak') ? `#${c.v}` : c.v}</p>
        </div>
      ))}
    </div>
  );
}

export function AlbumPage() {
  const { slug } = useParams();
  const st = useRefData(`/releases/${encodeURIComponent(slug)}`);
  if (st.loading) return <Loading />;
  if (st.error?.status === 301) return <Navigate to={`/albums/${st.error.redirect}`} replace />;
  if (st.error) return <><NotFound kind="release" backTo="/albums" backLabel="All albums" /></>;
  const { release: r, tracklist, labels, charts, certifications, sales, awards, streaming, sources } = st.d;
  const artists = r.primary_artists.map((a) => a.name).join(', ');
  const ld = {
    '@context': 'https://schema.org', '@type': 'MusicAlbum', name: r.title, url: `${SITE}/albums/${r.slug}`,
    ...(artists ? { byArtist: r.primary_artists.map((a) => ({ '@type': 'MusicGroup', name: a.name, ...(a.slug ? { url: `${SITE}/artists/${a.slug}` } : {}) })) } : {}),
    ...(r.date && r.precision === 'day' ? { datePublished: r.date } : {}),
    ...(r.cover_url ? { image: r.cover_url } : {}),
    albumReleaseType: { studio_album: 'AlbumRelease', ep: 'EPRelease', single: 'SingleRelease' }[r.release_type] ? `https://schema.org/${{ studio_album: 'AlbumRelease', ep: 'EPRelease', single: 'SingleRelease' }[r.release_type]}` : undefined,
    ...(tracklist.length ? { numTracks: tracklist.length } : {}),
  };
  const discs = new Set(tracklist.map((t) => t.disc)).size > 1;
  return (
    <div className="bg-ink text-bone">
      <PageMeta title={`${r.title}${artists ? ` by ${artists}` : ''} | ${releaseType(r.release_type)}${yearOf(r.date) ? ` (${yearOf(r.date)})` : ''}`} path={`/albums/${r.slug}`} image={r.cover_url}
        description={`${r.title}${artists ? ` by ${artists}` : ''}: ${releaseType(r.release_type).toLowerCase()} released ${fmtDate(r.date, r.precision, { long: true }) || 'date unknown'}. Tracklist, chart history and certifications.`} type="music.album" jsonLd={ld} />
      <div className={`${WRAP} pt-3 sm:pt-6`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Albums', to: '/albums' }, ...(r.primary_artists[0]?.slug ? [{ label: r.primary_artists[0].name, to: `/artists/${r.primary_artists[0].slug}` }] : []), { label: r.title }]} />
        <header className="mt-3 grid grid-cols-[104px_1fr] gap-3 sm:mt-4 sm:grid-cols-[200px_1fr] sm:gap-6 lg:grid-cols-[260px_1fr]">
          <Cover url={r.cover_url} title={r.title} type={r.release_type} eager />
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand sm:text-[12px]">{releaseType(r.release_type)}{r.edition_name ? ` · ${r.edition_name}` : ''}</p>
            <h1 className="mt-0.5 text-[22px] font-extrabold sm:mt-1 sm:text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.08] tracking-tight">{r.title}</h1>
            {r.automated && <Automated long className="mt-1.5" />}
            <p className="mt-1 text-[14px] text-bone/90 sm:mt-2 sm:text-lg"><ArtistList list={r.primary_artists} empty="Unknown artist" />
              {r.featured_artists?.length > 0 && <span className="text-bone-dim"> feat. <ArtistList list={r.featured_artists} /></span>}</p>
            <div className="mt-2.5 sm:mt-5"><Facts items={[
              { label: 'Released', value: fmtDate(r.date, r.precision, { long: true }) },
              { label: 'Labels', value: labels.length ? labels.map((l, i) => <span key={l.id}>{i > 0 && ', '}<Link to={`/labels/${l.slug}`} className="hover:text-brand hover:underline">{l.name}</Link>{l.role && l.role !== 'label' ? <span className="text-bone-dim"> ({titleCase(l.role)})</span> : null}</span>) : null },
              { label: 'Tracks', value: tracklist.length ? `${tracklist.length}${tracklist.some((t) => t.duration) ? ` · ${dur(tracklist.reduce((n, t) => n + (t.duration || 0), 0))}` : ''}` : null },
              { label: 'Edition of', value: r.parent ? <WorkName w={r.parent} /> : null },
              { label: 'Editions', value: r.editions?.length ? r.editions.map((e, i) => <span key={e.id}>{i > 0 && ', '}<WorkName w={e} />{e.edition_name ? ` (${e.edition_name})` : ''}</span>) : null },
              { label: 'UPC', value: r.upc },
            ]} /></div>
            <Highlights charts={charts} certs={certifications} />
          </div>
        </header>
      </div>
      <main className={`${WRAP} mt-10 space-y-12`}>
        <section>
          <SectionTitle id="tracklist" count={tracklist.length || undefined}>Tracklist</SectionTitle>
          <div className="mt-3">{tracklist.length ? (
            <DataTable rows={tracklist} defaultSort="n" dense columns={[
              { key: 'n', label: '#', align: 'right', sort: (t) => t.disc * 1000 + t.number, render: (t) => <span className="text-bone-dim">{discs ? `${t.disc}-` : ''}{t.number}</span> },
              { key: 'title', label: 'Title', render: (t) => <><WorkName w={t.song} className="font-semibold text-bone" />{t.version && <span className="ml-1 text-xs text-bone-dim">({t.version})</span>}{t.bonus && <span className="ml-1.5 text-[10px] font-bold uppercase text-brand">Bonus</span>}</> },
              { key: 'feat', label: 'Featuring', render: (t) => <ArtistList list={t.featured_artists} max={3} /> },
              { key: 'prod', label: 'Producers', render: (t) => <ArtistList list={t.producers} max={3} />, hideSm: true },
              { key: 'dur', label: 'Length', align: 'right', render: (t) => dur(t.duration) || <span className="text-bone-dim/60">—</span> },
            ]} />
          ) : <Empty>Tracklist not added yet.</Empty>}</div>
        </section>
        <Block id="charts" title="Chart history" rows={charts}><ChartTable rows={charts} /></Block>
        <Block id="certifications" title="Certifications" rows={certifications}><CertTable rows={certifications} /></Block>
        <Block id="sales" title="First Week Sales" rows={sales && sales.filter((x) => x.period === 'first_week')}>
          <DataTable rows={(sales || []).filter((x) => x.period === 'first_week')} columns={[
            { key: 'units', label: 'First-week album-equivalent units', abbr: 'UNITS', align: 'right', render: (x) => (x.equivalent_units != null ? <b className="text-bone">{num(x.equivalent_units)}</b> : '—') },
            { key: 'pure', label: 'Pure album sales', abbr: 'PURE', align: 'right', render: (x) => num(x.pure_sales) },
            { key: 'sea', label: 'Streaming equivalent albums', abbr: 'SEA', align: 'right', render: (x) => num(x.sea_units) },
            { key: 'tea', label: 'Track equivalent albums', abbr: 'TEA', align: 'right', render: (x) => num(x.tea_units) },
            { key: 'debut', label: 'Billboard 200 debut', abbr: 'B200 DEBUT', align: 'right', render: (x) => (x.b200_debut ? <b className="text-brand">{x.b200_debut}</b> : '—') },
            { key: 'by', label: 'Reported by', render: (x) => x.reported_by || '—' },
          ]} />
        </Block>
        <Block id="sales-other" title="Other reported sales" rows={sales && sales.filter((x) => x.period !== 'first_week').length ? sales.filter((x) => x.period !== 'first_week') : null}>
          <DataTable rows={(sales || []).filter((x) => x.period !== 'first_week')} defaultSort="end" columns={[
            { key: 'period', label: 'Period', render: (x) => titleCase(x.period) },
            { key: 'units', label: 'Equivalent album units', abbr: 'UNITS', align: 'right', render: (x) => num(x.equivalent_units) },
            { key: 'pure', label: 'Pure sales', abbr: 'SALES', align: 'right', render: (x) => num(x.pure_sales) },
            { key: 'sea', label: 'Streaming equivalent albums', abbr: 'SEA', align: 'right', render: (x) => num(x.sea_units) },
            { key: 'tea', label: 'Track equivalent albums', abbr: 'TEA', align: 'right', render: (x) => num(x.tea_units) },
            { key: 'by', label: 'Reported by', render: (x) => x.reported_by || '—' },
            { key: 'end', label: 'Week ending', sort: (x) => x.tracking_end_date, render: (x) => fmtDate(x.tracking_end_date, 'day') || '—' },
          ]} />
        </Block>
        <Block id="awards" title="Awards" rows={awards}><AwardTable rows={awards} /></Block>
        <Block id="streaming" title="Streams" rows={streaming}><StreamTable rows={streaming} /></Block>
        <section><SectionTitle id="sources" count={sources.length}>Sources</SectionTitle><div className="mt-3"><SourceList sources={sources} /></div></section>
      </main>
    </div>
  );
}

export function SongPage() {
  const { slug } = useParams();
  const st = useRefData(`/songs/${encodeURIComponent(slug)}`);
  if (st.loading) return <Loading />;
  if (st.error?.status === 301) return <Navigate to={`/songs/${st.error.redirect}`} replace />;
  if (st.error) return <><NotFound kind="song" backTo="/songs" backLabel="All songs" /></>;
  const { song: s, releases, charts, certifications, awards, streaming, sources } = st.d;
  const lead = s.primary_artists.length ? s.primary_artists : s.featured_artists;
  const artists = s.primary_artists.map((a) => a.name).join(', ');
  const ld = {
    '@context': 'https://schema.org', '@type': 'MusicRecording', name: s.title, url: `${SITE}/songs/${s.slug}`,
    ...(artists ? { byArtist: s.primary_artists.map((a) => ({ '@type': 'MusicGroup', name: a.name })) } : {}),
    ...(s.isrc ? { isrcCode: s.isrc } : {}),
    ...(s.duration ? { duration: `PT${Math.floor(s.duration / 60)}M${s.duration % 60}S` } : {}),
    ...(releases[0] ? { inAlbum: { '@type': 'MusicAlbum', name: releases[0].title, ...(releases[0].slug ? { url: `${SITE}/albums/${releases[0].slug}` } : {}) } } : {}),
  };
  return (
    <div className="bg-ink text-bone">
      <PageMeta title={`${s.title}${artists ? ` by ${artists}` : ''} | Chart History & Certifications`} path={`/songs/${s.slug}`} image={s.artwork}
        description={`${s.title}${artists ? ` by ${artists}` : ''}${s.featured_artists.length ? ` featuring ${s.featured_artists.map((a) => a.name).join(', ')}` : ''}: credits, chart history and certifications.`} type="music.song" jsonLd={ld} />
      <div className={`${WRAP} pt-3 sm:pt-6`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Songs', to: '/songs' }, ...(lead[0]?.slug ? [{ label: lead[0].name, to: `/artists/${lead[0].slug}` }] : []), { label: s.title }]} />
        <header className="mt-3 grid grid-cols-[104px_1fr] gap-3 sm:mt-4 sm:grid-cols-[160px_1fr] sm:gap-6 lg:grid-cols-[200px_1fr]">
          <Cover url={s.artwork} title={s.title} type="single" eager />
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand sm:text-[12px]">Song{s.version ? ` · ${s.version}` : ''}</p>
            <h1 className="mt-0.5 text-[22px] font-extrabold sm:mt-1 sm:text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.08] tracking-tight">{s.title}</h1>
            {s.automated && <Automated long className="mt-1.5" />}
            <p className="mt-1 text-[14px] text-bone/90 sm:mt-2 sm:text-lg"><ArtistList list={s.primary_artists} empty="" />
              {s.featured_artists.length > 0 && <span className="text-bone-dim">{s.primary_artists.length ? ' feat. ' : 'Featuring '}<ArtistList list={s.featured_artists} /></span>}</p>
            <div className="mt-2.5 sm:mt-5"><Facts items={[
              { label: 'Released', value: fmtDate(s.date, s.precision, { long: true }) },
              { label: 'Appears on', value: releases.length ? releases.map((x, i) => <span key={x.id}>{i > 0 && ', '}<WorkName w={x} /></span>) : null },
              { label: 'Producers', value: s.producers.length ? <ArtistList list={s.producers} /> : null },
              { label: 'Length', value: dur(s.duration) },
              { label: 'ISRC', value: s.isrc },
            ]} /></div>
            <Highlights charts={charts} certs={certifications} />
          </div>
        </header>
      </div>
      <main className={`${WRAP} mt-10 space-y-12`}>
        <Block id="releases" title="Releases" rows={releases}>
          <DataTable rows={releases} defaultSort="date" columns={[
            { key: 'title', label: 'Release', sort: (x) => x.title, render: (x) => <span className="flex items-center gap-2.5"><Thumb url={x.cover_url} /><WorkName w={x} className="font-semibold text-bone" /></span> },
            { key: 'type', label: 'Type', render: (x) => releaseType(x.release_type) },
            { key: 'track', label: 'Track', align: 'right', render: (x) => (x.track_number ? `${x.disc_number > 1 ? `${x.disc_number}-` : ''}${x.track_number}` : '—') },
            { key: 'date', label: 'Released', sort: (x) => x.date, render: (x) => fmtDate(x.date, x.precision) || '—' },
          ]} />
        </Block>
        <Block id="charts" title="Chart history" rows={charts}><ChartTable rows={charts} showWork={false} /></Block>
        <Block id="certifications" title="Certifications" rows={certifications}><CertTable rows={certifications} /></Block>
        <Block id="awards" title="Awards" rows={awards}><AwardTable rows={awards} /></Block>
        <Block id="streaming" title="Streams" rows={streaming}><StreamTable rows={streaming} /></Block>
        {!charts.length && !certifications.length && !releases.length && <Empty>No chart, certification or release records for this song yet.</Empty>}
        <section><SectionTitle id="sources" count={sources.length}>Sources</SectionTitle><div className="mt-3"><SourceList sources={sources} /></div></section>
      </main>
    </div>
  );
}
