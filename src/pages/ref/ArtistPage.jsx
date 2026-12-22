// /artists/:slug — the career statistics page. Every figure comes from Server2K
// (published sections, verified records); unpublished sections say so instead
// of showing zeros.
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArtistList, ArtistName, Automated, AwardLogo, CertDisc, CHART_TIP, Breadcrumbs, Cover, DataTable, Thumb, Empty, Facts, Loading, NotFound, Note, PageMeta, Pager, Portrait, PortraitCredit,
  SectionTitle, StatValue, WorkName, WRAP, PlatformHead, PlatformCount,
} from '../../components/ref/ui';
import SectionNav from '../../components/ref/SectionNav';
import ArtistOverview from '../../components/ref/ArtistOverview';
import ArtistBadges from '../../components/ref/ArtistBadges';
import OverallBreakdown from '../../components/ref/OverallBreakdown';
import { AffiliationLogos, OrgName, anyLogo } from '../../components/ref/LabelLogo';
import { firstWeekRows, firstWeekUnits, songStreams, otherStreams } from '../../lib/artistPreview';
import {
  refGet, compact, fmtDate, ageOf, yearsActive, num, releaseType, RELEASE_TYPES_PLURAL, certLevel, certClass, ROLE,
  CAREER_STATUS, KIND, PLATFORM, AFFILIATION, STREAM_METRIC, titleCase, yearOf, SITE,
} from '../../lib/ref';

const SECTIONS = [
  { id: 'overview', label: 'Overview', always: true },
  // only once a calculated rating is published (never in shadow mode)
  { id: 'breakdown', label: 'Overall Breakdown', calculated: true },
  { id: 'discography', label: 'Discography', sec: 'discography' },
  { id: 'songs', label: 'Songs & Credits', sec: 'songs' },
  { id: 'hot100', label: 'Billboard Hot 100', sec: 'hot100' },
  { id: 'billboard200', label: 'Billboard 200', sec: 'billboard200' },
  { id: 'awards', label: 'Awards', sec: ['awards', 'honors'] },
  { id: 'certifications', label: 'Certifications', sec: 'certifications' },
  { id: 'sales', label: 'First Week Sales', sec: 'sales' },
  { id: 'streaming', label: 'Streams', sec: 'streaming' },
  { id: 'labels', label: 'Labels & Collectives', sec: ['labels', 'info'] },
  { id: 'sources', label: 'Sources', always: true },
];

const has = (pub, sec) => (Array.isArray(sec) ? sec.some((s) => pub.includes(s)) : pub.includes(sec));

export default function ArtistPage() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    setState({ loading: true });
    refGet(`/artists/${encodeURIComponent(slug)}`).then((d) => setState({ d })).catch((e) => setState({ error: e }));
  }, [slug]);
  if (state.loading) return <Loading />;
  if (state.error?.status === 301) return <Navigate to={`/artists/${state.error.redirect}`} replace />;
  if (state.error) return <><NotFound kind="artist profile" backTo="/artists" backLabel="All artists" /></>;
  return <Profile d={state.d} />;
}

function Profile({ d }) {
  const a = d.artist;
  const pub = d.public_sections;
  const calc = d.calculated_overall || null;
  const nav = SECTIONS.filter((s) => !s.calculated || calc).map((s) => ({ ...s, available: s.always || (s.calculated ? !!calc : has(pub, s.sec)) }));
  // Tabs live in the URL hash (#songs, #certifications ...): the old section
  // anchors still deep-link, and back/forward moves between tabs.
  const loc = useLocation();
  const navigate = useNavigate();
  const hash = decodeURIComponent(loc.hash.slice(1));
  const tab = nav.some((s) => s.id === hash && s.id !== 'overview') ? hash : 'overview';
  // state.sort: a table order to apply on arrival (from Career Highlights)
  const openTab = (id, state) => navigate({ pathname: loc.pathname, search: loc.search, hash: id === 'overview' ? '' : `#${id}` }, state ? { state } : undefined);
  // A deep link straight to a tab: bring it into view once the profile has loaded.
  useEffect(() => {
    if (tab !== 'overview') document.getElementById(tab)?.scrollIntoView({ block: 'start' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const age = ageOf(a.birth_date, a.death_date);
  const born = a.birth_date ? `${fmtDate(a.birth_date, null, { long: true })}${age !== null && !a.death_date ? ` (age ${age})` : ''}${a.birthplace ? ` · ${a.birthplace}` : ''}` : (a.birthplace || null);
  const desc = `${a.name} career statistics: ${[d.stats.studio_albums?.value != null && `${d.stats.studio_albums.value} studio albums`, d.stats.hot100_entries?.value != null && `${d.stats.hot100_entries.value} Hot 100 entries`, d.stats.riaa_certified_works?.value != null && `${d.stats.riaa_certified_works.value} RIAA-certified works`].filter(Boolean).join(', ') || 'discography, chart history, certifications and awards'} on 2K Overalls.`;
  const ld = {
    '@context': 'https://schema.org', '@type': a.kind === 'person' ? 'Person' : 'MusicGroup', name: a.name, url: `${SITE}/artists/${a.slug}`,
    ...(a.image?.url ? { image: a.image.url } : {}),
    ...(a.aliases?.length ? { alternateName: a.aliases.map((x) => x.alias) } : {}),
    ...(a.kind === 'person' && a.birth_date?.precision === 'day' ? { birthDate: a.birth_date.date } : {}),
    ...(a.kind === 'person' && a.birthplace ? { birthPlace: { '@type': 'Place', name: a.birthplace } } : {}),
    ...(a.kind !== 'person' && a.genres?.length ? { genre: a.genres.map((g) => g.name) } : {}),
    ...(a.links?.length ? { sameAs: a.links.map((l) => l.url) } : {}),
  };

  return (
    <div className="bg-ink text-bone">
      <PageMeta title={`${a.name} | Career Stats, Discography & Charts`} path={`/artists/${a.slug}`} description={desc} image={a.image?.url} type="profile" jsonLd={ld} noindex={a.indexable === false} />
      <div className={`${WRAP} pt-3 sm:pt-4`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Artists', to: '/artists' }, { label: a.name }]} />
      </div>

      {/* HEADER */}
      <header id="overview" className={`${WRAP} scroll-mt-[calc(var(--hdr,56px)+56px)] pt-2 sm:pt-3`}>
        <div className="grid grid-cols-[84px_1fr] gap-x-3 gap-y-3 sm:grid-cols-[150px_1fr] sm:gap-5 lg:grid-cols-[180px_1fr_280px]">
          <figure className="w-full">
            <Portrait image={a.image} name={a.name} eager className="aspect-[4/5] w-full" />
            <PortraitCredit image={a.image} />
          </figure>
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand sm:text-[12px]">{KIND[a.kind] || 'Artist'}{a.career_status && a.career_status !== 'unknown' ? ` · ${CAREER_STATUS[a.career_status]}` : ''}</p>
                <h1 className="mt-0.5 text-[24px] font-extrabold sm:text-[clamp(1.9rem,3.8vw,3rem)] leading-[1.05] tracking-tight text-bone">{a.name}</h1>
                {a.real_name && <p className="mt-1 text-sm text-bone-dim">{a.kind === 'person' ? 'Born ' : ''}<span className="text-bone">{a.real_name}</span></p>}
              </div>
              <AffiliationLogos list={a.current_affiliations} size={44} className="pt-1" />
            </div>
            <div className="mt-2 sm:mt-3">
              <Facts items={[
                { label: a.kind === 'person' ? 'Born' : 'Formed', value: a.kind === 'person' ? born : null },
                { label: 'Died', value: a.death_date ? fmtDate(a.death_date, null, { long: true }) : null },
                { label: 'Hometown', value: a.hometown },
                { label: 'Years active', value: yearsActive(a) },
                { label: 'Genres', value: (a.genres || []).map((g) => g.name).join(', ') },
                { label: 'Labels', value: a.current_labels?.length ? a.current_labels.map((l, i) => <span key={l.slug}>{i > 0 && ', '}<Link to={`/labels/${l.slug}`} className="hover:text-brand hover:underline">{l.name}</Link></span>) : null },
                { label: 'Groups', value: a.groups?.length ? a.groups.map((g, i) => <span key={g.id}>{i > 0 && ', '}<ArtistName a={g.artist} />{g.status === 'former' ? ' (former)' : ''}</span>) : null },
                { label: 'Members', value: a.members?.length ? a.members.map((m, i) => <span key={m.id}>{i > 0 && ', '}<ArtistName a={m.artist} />{m.status === 'former' ? ' (former)' : ''}</span>) : null },
                { label: 'Also known as', wide: true, value: (a.aliases || []).map((x) => x.alias).filter((x) => x.toLowerCase() !== a.name.toLowerCase()).join(', ') },
              ]} />
              {a.links?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {a.links.map((l) => (
                    <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="rounded-[3px] border border-ink-line px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-bone-dim hover:border-brand hover:text-brand">
                      {PLATFORM[l.platform] || 'Link'} ↗
                    </a>
                  ))}
                </div>
              )}
              {!pub.includes('info') && <Note className="mt-3">Biographical details are not researched yet.</Note>}
            </div>
          </div>
          <aside className="col-span-2 space-y-2.5 lg:col-span-1">
            {calc ? (
              <a href="#breakdown" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); openTab('breakdown'); }}
                className="group flex items-center justify-between rounded-[4px] border border-ink-line bg-ink-soft px-4 py-3 hover:border-brand">
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-bone-dim">2K Overall rating</p>
                  <p className="mt-0.5 text-[11px] text-bone-dim">Calculated from the statistics{calc.status !== 'rated' ? ' · provisional' : ''} · see breakdown</p>
                </div>
                <span className="font-display text-4xl leading-none text-brand">{calc.ovr}</span>
              </a>
            ) : d.overall && (
              <Link to={`/overalls/${d.overall.slug}`} className="group flex items-center justify-between rounded-[4px] border border-ink-line bg-ink-soft px-4 py-3 hover:border-brand">
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-bone-dim">2K Overall rating</p>
                  <p className="mt-0.5 text-[11px] text-bone-dim">Editorial opinion, not a statistic</p>
                </div>
                <span className="font-display text-4xl leading-none text-brand">{d.overall.overall}</span>
              </Link>
            )}
          </aside>
        </div>
      </header>

      {/* BADGES (earned from the statistics; left out when none). Career Highlights removed 2026-12-16: every statistic stays in the panels and tabs below. */}
      <div className={`${WRAP} mt-5 empty:hidden`}>
        <ArtistBadges stats={d.stats} records={d} onOpen={openTab} />
      </div>

      <SectionNav items={nav} active={tab} onPick={openTab} />

      <main className={`${WRAP} pb-6 ${tab === 'overview' ? 'pt-3 sm:pt-5' : 'pt-3 sm:pt-4'}`}>
        {tab === 'overview' ? <ArtistOverview d={d} open={openTab} /> : (
          <div key={`${tab}:${loc.key}`}>
            <a href={`/artists/${a.slug}`} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); openTab('overview'); }}
              className="mb-3 inline-block text-[12px] font-bold text-brand hover:text-bone"><span aria-hidden>←</span> Overview</a>
            <FullSection d={d} tab={tab} sort={loc.state?.sort} />
          </div>
        )}
      </main>
    </div>
  );
}

/** One category at full width (the existing complete tables, unchanged). */
function FullSection({ d, tab, sort }) {
  switch (tab) {
    case 'breakdown': return d.calculated_overall ? <OverallBreakdown c={d.calculated_overall} /> : null;
    case 'discography': return <Discography d={d} />;
    case 'songs': return <Songs d={d} />;
    case 'hot100': return <Chart d={d} id="hot100" title="Billboard Hot 100" workLabel="Song" rows={d.hot100} sort={sort} statKeys={['hot100_entries', 'hot100_top10', 'hot100_number_ones', 'hot100_weeks']} />;
    case 'billboard200': return <Chart d={d} id="billboard200" title="Billboard 200" workLabel="Album" rows={d.billboard200} sort={sort} statKeys={['billboard200_entries', 'billboard200_top10', 'billboard200_number_ones', 'billboard200_weeks']} />;
    case 'awards': return <Awards d={d} sort={sort} />;
    case 'certifications': return <Certifications d={d} sort={sort} />;
    case 'sales': return <Sales d={d} />;
    case 'streaming': return <Streaming d={d} />;
    case 'labels': return <Labels d={d} />;
    case 'sources': return <Sources d={d} />;
    default: return null;
  }
}

function Unpublished({ id, title }) {
  return (
    <section>
      <SectionTitle id={id}>{title}</SectionTitle>
      <div className="mt-3"><Empty>Not researched yet. Totals for this section show as “—” (unknown), never zero.</Empty></div>
    </section>
  );
}

/** One-line totals from the backend statistics (never recomputed here). */
function StatLine({ d, keys }) {
  const items = keys.map((k) => d.stats[k]).filter(Boolean);
  return (
    <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-bone-dim">
      {items.map((s) => <span key={s.key}>{s.label}: <b className="text-bone"><StatValue s={s} /></b></span>)}
    </p>
  );
}

function Discography({ d }) {
  const [type, setType] = useState('');
  const rows = d.discography;
  const types = useMemo(() => [...new Set((rows || []).map((r) => r.release_type))], [rows]);
  if (!rows) return <Unpublished id="discography" title="Discography" />;
  const shown = type ? rows.filter((r) => r.release_type === type) : rows;
  return (
    <section>
      <SectionTitle id="discography" count={rows.length}>Discography</SectionTitle>
      <StatLine d={d} keys={['studio_albums', 'mixtapes', 'eps', 'singles', 'featured_releases']} />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['', ...types].map((t) => (
          <button key={t || 'all'} type="button" onClick={() => setType(t)} aria-pressed={type === t}
            className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${type === t ? 'border-brand bg-brand text-ink' : 'border-ink-line text-bone-dim hover:text-bone'}`}>
            {t ? RELEASE_TYPES_PLURAL[t] || t : 'All'}
          </button>
        ))}
      </div>
      <div className="mt-3">
        <DataTable key={type} rows={shown} defaultSort="date" pageSize={100} empty="No releases of this type." columns={[
          { key: 'date', label: 'Released', sort: (r) => r.date, className: 'whitespace-nowrap', render: (r) => fmtDate(r.date, r.precision) || '—' },
          { key: 'title', label: 'Title', sort: (r) => r.title, render: (r) => (
            <span className="flex items-center gap-2.5">
              <Thumb url={r.cover_url} />
              <span className="min-w-0"><WorkName w={{ ...r, type: 'release' }} className="font-semibold text-bone" />{r.edition_name && <span className="ml-1 text-xs text-bone-dim">({r.edition_name})</span>}{r.automated && <Automated />}</span>
            </span>) },
          { key: 'type', label: 'Type', sort: (r) => r.release_type, render: (r) => releaseType(r.release_type) },
          { key: 'credit', label: 'Credit', sort: (r) => r.role, render: (r) => (r.role === 'primary' ? (r.primary_artists.length > 1 ? <span>Lead <span className="text-bone-dim">w/ <ArtistList list={r.primary_artists.filter((x) => x.id !== d.artist.id)} /></span></span> : 'Lead') : <span>Featured <span className="text-bone-dim">on <ArtistList list={r.primary_artists} /></span></span>) },
          { key: 'peak', label: 'Billboard 200 peak', abbr: 'B200 PK', align: 'right', sort: (r) => r.b200_peak, render: (r) => (r.b200_peak ? <b className={r.b200_peak === 1 ? 'text-brand' : ''}>{r.b200_peak}</b> : <span className="text-bone-dim/60">—</span>) },
          { key: 'cert', label: 'Certification (current)', abbr: 'CERT', sort: (r) => r.certification?.multiplier ?? (r.certification ? 0 : null), render: (r) => (r.certification ? <span className={certClass(r.certification)}>{r.certification.body === 'riaa' ? '' : `${r.certification.body.toUpperCase()} `}{certLevel(r.certification)}</span> : <span className="text-bone-dim/60">—</span>) },
        ]} />
      </div>
    </section>
  );
}

// Songs are paged, sorted and filtered by Server2K (/artists/:slug/songs): an
// artist can have thousands. The profile carries page 1 in date order.
function Songs({ d }) {
  const [q, setQ] = useState({ role: '', sort: 'date', dir: 'asc', page: 1 });
  const [res, setRes] = useState(null);
  const first = !q.role && q.sort === 'date' && q.dir === 'asc' && q.page === 1;
  const path = `/artists/${encodeURIComponent(d.artist.slug)}/songs?page=${q.page}&per=${d.songs_per || 100}&role=${q.role}&sort=${q.sort}&dir=${q.dir}`;
  useEffect(() => {
    if (first || !d.songs) return undefined;
    let live = true;
    refGet(path).then((b) => live && setRes({ ...b, path })).catch(() => live && setRes({ error: true, path }));
    return () => { live = false; };
  }, [path, first, d.songs]);
  if (!d.songs) return <Unpublished id="songs" title="Songs & Credits" />;
  const counts = d.songs_counts || { all: d.songs.length };
  const per = d.songs_per || 100;
  const loading = !first && res?.path !== path;
  const rows = first ? d.songs : (res?.songs || []);
  const total = first ? (d.songs_total ?? d.songs.length) : (res?.total ?? 0);
  const jump = (page) => { setQ((x) => ({ ...x, page })); document.getElementById('songs')?.scrollIntoView({ block: 'start' }); };
  return (
    <section>
      <SectionTitle id="songs" count={counts.all}>Songs &amp; Credits</SectionTitle>
      <StatLine d={d} keys={['songs_produced']} />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[['', 'All'], ['lead', 'Lead'], ['featured', 'Featured'], ['producer', 'Producer']].map(([k, l]) => (
          <button key={l} type="button" onClick={() => setQ((x) => ({ ...x, role: k, page: 1 }))} aria-pressed={q.role === k}
            className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${q.role === k ? 'border-brand bg-brand text-ink' : 'border-ink-line text-bone-dim hover:text-bone'}`}>{l}{counts[k || 'all'] != null && <span className="ml-1 opacity-70">{num(counts[k || 'all'])}</span>}</button>
        ))}
      </div>
      <div className={`mt-3 ${loading ? 'opacity-50 transition-opacity' : ''}`} aria-busy={loading}>
        {!loading && res?.error && !first ? <Empty>Could not load these songs. Try again.</Empty> : !first && !res?.songs ? <Loading /> : (
        <DataTable rows={rows} sortState={{ key: q.sort, dir: q.dir }} onSort={(s) => setQ((x) => ({ ...x, sort: s.key, dir: s.dir, page: 1 }))} empty="No songs with this credit." columns={[
          { key: 'title', label: 'Song', sort: (s) => s.title, render: (s) => <span className="flex items-center gap-2.5"><Thumb url={s.cover_url} /><span className="min-w-0"><WorkName w={{ ...s, type: 'song' }} className="font-semibold text-bone" />{s.version && <span className="ml-1 text-xs text-bone-dim">({s.version})</span>}{s.automated && <Automated />}</span></span> },
          { key: 'release', label: 'Release', sort: (s) => s.release?.title, render: (s) => (s.release ? <WorkName w={s.release} /> : <span className="text-bone-dim/60">—</span>), hideSm: true },
          { key: 'date', label: 'Date', sort: (s) => s.date, className: 'whitespace-nowrap', render: (s) => fmtDate(s.date, s.precision) || '—' },
          { key: 'credit', label: 'Credit', sort: (s) => s.roles.join(), render: (s) => s.roles.map((r) => ROLE[r] || r).join(', ') },
          { key: 'primary', label: 'Artist', render: (s) => <ArtistList list={s.primary_artists} max={3} />, hideSm: true },
          { key: 'feat', label: 'Featuring', render: (s) => <ArtistList list={s.featured_artists} max={3} /> },
          { key: 'prod', label: 'Producers', render: (s) => <ArtistList list={s.producers} max={3} />, hideSm: true },
        ]} />)}
        <div className="mt-3"><Pager page={q.page} per={per} total={total} onPage={jump} /></div>
      </div>
    </section>
  );
}

function Chart({ d, id, title, workLabel, rows, statKeys, sort }) {
  if (!rows) return <Unpublished id={id} title={title} />;
  return (
    <section>
      <SectionTitle id={id} count={rows.length}>{title}</SectionTitle>
      <StatLine d={d} keys={statKeys} />
      <div className="mt-3">
        <DataTable rows={rows} defaultSort={sort?.key || 'debut'} defaultDir={sort?.dir || 'asc'} empty="No chart entries." columns={[
          { key: 'title', label: workLabel, sort: (r) => r.title, render: (r) => <span className="flex items-center gap-2.5"><Thumb url={r.cover_url} /><span className="min-w-0"><WorkName w={r.work} className="font-semibold text-bone" />{r.automated && <Automated tip={CHART_TIP} />}</span></span> },
          { key: 'debut', label: 'Chart debut', sort: (r) => r.debut_date, className: 'whitespace-nowrap', render: (r) => fmtDate(r.debut_date, 'day') || '—' },
          { key: 'dp', label: 'Debut position', abbr: 'DEB', align: 'right', sort: (r) => r.debut_position, render: (r) => r.debut_position ?? <span className="text-bone-dim/60">—</span> },
          { key: 'pk', label: 'Peak position', abbr: 'PK', align: 'right', sort: (r) => r.peak_position, render: (r) => (r.peak_position ? <b className={r.peak_position === 1 ? 'text-brand' : r.peak_position <= 10 ? 'text-bone' : 'font-normal'}>{r.peak_position}</b> : <span className="text-bone-dim/60">—</span>) },
          { key: 'wk', label: 'Weeks on chart', abbr: 'WKS', align: 'right', firstDir: 'desc', sort: (r) => r.weeks_on_chart, render: (r) => r.weeks_on_chart ?? <span className="text-bone-dim/60">—</span> },
          { key: 'w1', label: 'Weeks at number one', abbr: 'WKS #1', align: 'right', firstDir: 'desc', sort: (r) => r.weeks_at_number_one, render: (r) => r.weeks_at_number_one || <span className="text-bone-dim/60">—</span> },
          { key: 'role', label: 'Credit', sort: (r) => r.role, render: (r) => ROLE[r.role] || r.role },
        ]} />
        {rows.some((r) => r.automated) && <ChartSourceNote />}
      </div>
    </section>
  );
}

/** Attribution for automated chart research (Wikipedia text is CC BY-SA 4.0). */
function ChartSourceNote() {
  return (
    <p className="mt-2 text-[11px] leading-relaxed text-bone-dim">
      <Automated tip={CHART_TIP} className="ml-0 mr-1" /> Automated research: chart positions as reported by Wikipedia (CC BY-SA 4.0, citing Billboard), not yet verified by our editors.
      Unlisted figures are unknown, not zero. Revision-pinned links are under Sources.
    </p>
  );
}

function Awards({ d, sort }) {
  if (!d.awards && !d.honors) return <Unpublished id="awards" title="Awards" />;
  return (
    <section className="space-y-6">
      <div>
        <SectionTitle id="awards" count={d.awards?.length}>Awards</SectionTitle>
        <StatLine d={d} keys={['award_nominations', 'award_wins', 'grammy_nominations', 'grammy_wins']} />
        <div className="mt-3">
          {d.awards ? <DataTable rows={d.awards} defaultSort={sort?.key || 'year'} defaultDir={sort?.dir || 'desc'} empty="No award nominations." columns={[
            { key: 'year', label: 'Year', sort: (r) => r.year, firstDir: 'desc' },
            { key: 'org', label: 'Award', sort: (r) => r.organization, render: (r) => <span className="inline-flex items-center gap-2"><AwardLogo org={r.organization} />{r.organization}</span> },
            { key: 'cat', label: 'Category', sort: (r) => r.category, render: (r) => r.category },
            { key: 'work', label: 'Nominated work', render: (r) => (r.work ? <WorkName w={r.work} /> : <span className="text-bone-dim">{r.nominee_text || 'Artist'}</span>) },
            { key: 'result', label: 'Result', sort: (r) => r.result, render: (r) => (r.result === 'won' ? <b className="uppercase tracking-wider text-brand">Won</b> : <span className="text-bone-dim">Nominated</span>) },
          ]} /> : <Empty>Award research not added yet.</Empty>}
        </div>
      </div>
      {d.honors && (
        <div>
          <h3 className="text-[15px] font-bold text-bone">Honors &amp; recognitions</h3>
          <div className="mt-2">
            <DataTable rows={d.honors} defaultSort="year" defaultDir="desc" empty="No honors recorded." columns={[
              { key: 'year', label: 'Year', sort: (r) => r.year, firstDir: 'desc', render: (r) => `${r.year}${r.edition ? ` (${r.edition})` : ''}` },
              { key: 'program', label: 'Recognition', sort: (r) => r.program, render: (r) => <span className="inline-flex items-center gap-2"><AwardLogo org={r.organization} program={r.program} /><span className="font-semibold">{r.program}</span></span> },
              { key: 'org', label: 'Organization', sort: (r) => r.organization, render: (r) => r.organization },
              { key: 'dist', label: 'Distinction', render: (r) => r.distinction || <span className="text-bone-dim/60">—</span> },
            ]} />
          </div>
        </div>
      )}
    </section>
  );
}

/** RIAA levels by songs and albums, lead and featured apart (current level of each work, counted once). */
const CERT_COLS = [['gold', 'Gold'], ['platinum', 'Platinum'], ['multi_platinum', 'Multi-Platinum'], ['diamond', 'Diamond']];
function CertBreakdown({ d }) {
  const rowsOf = [['songs', 'Songs', 'riaa_song_units'], ['albums', 'Albums', 'riaa_album_units']];
  if (!rowsOf.some(([k]) => CERT_COLS.some(([c]) => d.stats[`riaa_${c}_${k}`]))) return null;
  const cell = (s, units) => (
    <>
      {units && s?.value != null && s.basis !== 'unknown' ? <span title={`${num(s.value)} units`}>{compact(s.value)}</span> : <StatValue s={s} />}
      {s && s.basis !== 'unknown' && s.value != null && (s.lead > 0 || s.featured > 0) && (
        <span className="block text-[10px] font-normal text-bone-dim">{units ? compact(s.lead) : s.lead} lead · {units ? compact(s.featured) : s.featured} feat.</span>
      )}
    </>
  );
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[520px] border-collapse text-sm">
        <caption className="sr-only">RIAA certifications by type and level</caption>
        <thead>
          <tr className="border-b border-ink-line text-left text-[11px] uppercase tracking-wider text-bone-dim">
            <th scope="col" className="py-1.5 pr-3 font-semibold">RIAA</th>
            {CERT_COLS.map(([k, l]) => <th key={k} scope="col" className="px-2 py-1.5 text-right font-semibold">{l}</th>)}
            <th scope="col" className="px-2 py-1.5 text-right font-semibold">Units</th>
          </tr>
        </thead>
        <tbody>
          {rowsOf.map(([k, l, u]) => (
            <tr key={k} className="border-b border-ink-line/60">
              <th scope="row" className="py-1.5 pr-3 text-left font-semibold text-bone">{l}</th>
              {CERT_COLS.map(([c]) => <td key={c} className="px-2 py-1.5 text-right font-semibold text-bone">{cell(d.stats[`riaa_${c}_${k}`])}</td>)}
              <td className="px-2 py-1.5 text-right font-semibold text-bone">{cell(d.stats[u], true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-bone-dim">Each work counts once, at its current level. Platinum = 1×, Multi-Platinum = 2–9×, Diamond = 10× or more. A certification shared by several credited artists counts for each of them.</p>
    </div>
  );
}

function Certifications({ d, sort }) {
  const [history, setHistory] = useState(false);
  const rows = d.certifications;
  if (!rows) return <Unpublished id="certifications" title="Certifications" />;
  const shown = history ? rows : rows.filter((c) => c.is_current);
  return (
    <section>
      <SectionTitle id="certifications" count={rows.filter((c) => c.is_current).length}
        right={<label className="flex items-center gap-2 pb-0.5 text-xs text-bone-dim"><input type="checkbox" checked={history} onChange={(e) => setHistory(e.target.checked)} className="accent-[#f97316]" />Show upgrade history</label>}>
        Certifications
      </SectionTitle>
      <StatLine d={d} keys={['riaa_certified_works', 'riaa_gold', 'riaa_platinum', 'riaa_diamond', 'riaa_certified_units']} />
      <CertBreakdown d={d} />
      <div className="mt-3">
        <DataTable rows={shown} defaultSort={sort?.key || 'work'} defaultDir={sort?.dir || 'asc'} empty="No certifications." columns={[
          { key: 'work', label: 'Work', sort: (c) => c.title, render: (c) => <span className={`inline-flex items-center gap-2 ${c.is_current ? '' : 'text-bone-dim'}`}><CertDisc c={c} size={16} muted={!c.is_current} /><span><WorkName w={c.work} className={c.is_current ? 'font-semibold text-bone' : ''} />{!c.is_current && <span className="ml-1.5 text-[10px] uppercase tracking-wider">earlier level</span>}</span></span> },
          { key: 'type', label: 'Type', sort: (c) => c.work_type, render: (c) => (c.work_type === 'song' ? 'Song' : 'Release'), hideSm: true },
          { key: 'body', label: 'Body', sort: (c) => c.body, render: (c) => <abbr title={c.body_name} className="no-underline">{c.body.toUpperCase()}</abbr> },
          { key: 'level', label: 'Level', sort: (c) => (c.level === 'gold' ? 0 : c.multiplier), firstDir: 'desc', render: (c) => <b className={certClass(c)}>{certLevel(c)}</b> },
          { key: 'units', label: 'Certified units', abbr: 'UNITS', align: 'right', firstDir: 'desc', sort: (c) => c.units, render: (c) => (c.units ? num(c.units) : <span className="text-bone-dim/60">—</span>) },
          { key: 'terr', label: 'Territory', sort: (c) => c.territory, render: (c) => c.territory || '—', hideSm: true },
          { key: 'date', label: 'Certified', sort: (c) => c.certified_on, className: 'whitespace-nowrap', render: (c) => fmtDate(c.certified_on, 'day') || '—' },
          // when a secondary source last checked the award -- shown apart, never as the certification date
          ...(rows.some((c) => c.source_checked_on) ? [{ key: 'checked', label: 'Source checked', abbr: 'CHECKED', sort: (c) => c.source_checked_on, className: 'whitespace-nowrap', hideSm: true, render: (c) => (c.source_checked_on ? <span className="text-bone-dim" title="The date the cited source last checked the RIAA database. Not the certification date.">{fmtDate(c.source_checked_on, 'day')}</span> : '—') }] : []),
        ]} />
      </div>
      <Note className="mt-2">Each work counts once, at its current highest level: an album certified Gold, then Platinum, then 3× Platinum is one certified work with 3,000,000 units. Upgrades never add up.</Note>
    </section>
  );
}

function Sales({ d }) {
  if (!d.sales) return <Unpublished id="sales" title="First Week Sales" />;
  const first = firstWeekRows(d.sales);
  const other = d.sales.filter((x) => x.period !== 'first_week');
  const done = d.sections?.sales?.status === 'complete';
  return (
    <section>
      <SectionTitle id="sales" count={first.length}>First Week Sales</SectionTitle>
      <div className="mt-3">
        <DataTable rows={first} defaultSort="units" defaultDir="desc" empty={done ? 'No reported first-week sales.' : 'Research pending.'} columns={[
          { key: 'release', label: 'Project', sort: (x) => x.title, render: (x) => <span className="flex items-center gap-2.5"><Thumb url={x.cover_url} /><WorkName w={x.work} className="font-semibold text-bone" /></span> },
          { key: 'year', label: 'Release year', abbr: 'YEAR', align: 'right', sort: (x) => x.release_date, render: (x) => (x.release_date ? x.release_date.slice(0, 4) : '—') },
          { key: 'units', label: 'First-week album-equivalent units', abbr: 'UNITS', align: 'right', firstDir: 'desc', sort: (x) => firstWeekUnits(x), render: (x) => (x.equivalent_units != null ? <b className="text-bone">{num(x.equivalent_units)}</b> : x.pure_sales != null ? <span title="Only pure album sales were reported (before streaming-equivalent units)">{num(x.pure_sales)} <span className="text-[10px] uppercase text-bone-dim">pure</span></span> : '—') },
          { key: 'pure', label: 'Pure album sales', abbr: 'PURE', align: 'right', firstDir: 'desc', sort: (x) => x.pure_sales, render: (x) => num(x.pure_sales), hideSm: true },
          { key: 'debut', label: 'Billboard 200 debut', abbr: 'B200 DEBUT', align: 'right', sort: (x) => x.b200_debut ?? 999, render: (x) => (x.b200_debut ? <b className="text-brand">{x.b200_debut}</b> : '—') },
          { key: 'by', label: 'Reported by', sort: (x) => x.reported_by, render: (x) => x.reported_by || '—', hideSm: true },
        ]} />
      </div>
      {other.length > 0 && <OtherSales rows={other} />}
    </section>
  );
}

/** Reports other than first weeks (e.g. cumulative totals): shown apart, never as first-week sales. */
function OtherSales({ rows }) {
  return (
    <div className="mt-8">
      <h3 className="text-[15px] font-bold text-bone">Other reported sales</h3>
      <div className="mt-3">
        <DataTable rows={rows} defaultSort="units" defaultDir="desc" columns={[
          { key: 'release', label: 'Release', sort: (x) => x.title, render: (x) => <WorkName w={x.work} className="font-semibold text-bone" /> },
          { key: 'period', label: 'Period', sort: (x) => x.period, render: (x) => titleCase(x.period) },
          { key: 'units', label: 'Equivalent album units', abbr: 'UNITS', align: 'right', firstDir: 'desc', sort: (x) => x.equivalent_units, render: (x) => num(x.equivalent_units) },
          { key: 'pure', label: 'Pure album sales', abbr: 'SALES', align: 'right', firstDir: 'desc', sort: (x) => x.pure_sales, render: (x) => num(x.pure_sales) },
          { key: 'sea', label: 'Streaming equivalent albums', abbr: 'SEA', align: 'right', sort: (x) => x.sea_units, render: (x) => num(x.sea_units), hideSm: true },
          { key: 'tea', label: 'Track equivalent albums', abbr: 'TEA', align: 'right', sort: (x) => x.tea_units, render: (x) => num(x.tea_units), hideSm: true },
          { key: 'terr', label: 'Territory', render: (x) => x.territory, hideSm: true },
          { key: 'by', label: 'Reported by', sort: (x) => x.reported_by, render: (x) => x.reported_by || '—' },
          { key: 'end', label: 'Tracking week ending', abbr: 'WEEK END', sort: (x) => x.tracking_end_date, render: (x) => fmtDate(x.tracking_end_date, 'day') || '—', hideSm: true },
        ]} />
      </div>
    </div>
  );
}

function Streaming({ d }) {
  if (!d.streaming) return <Unpublished id="streaming" title="Streams" />;
  const songs = songStreams(d.streaming);
  const other = otherStreams(d.streaming);
  const done = d.sections?.streaming?.status === 'complete';
  const count = (p, x) => (x ? <PlatformCount p={p} value={x.value} title={`as of ${fmtDate(x.measured_on, 'day')}`} /> : <span className="text-bone-dim/60">—</span>);
  const hasYt = songs.some((s) => s.youtube);
  return (
    <section>
      <SectionTitle id="streaming" count={songs.length}>Streams</SectionTitle>
      <Note className="mt-2">Songs with at least 1 million Spotify streams or YouTube views. Each count is the latest dated figure for its platform (hover for the date); counts from different dates are never added together, and a missing count is unknown, not zero.</Note>
      <div className="mt-3">
        <DataTable rows={songs} defaultSort="spotify" defaultDir="desc" empty={done ? 'No songs with 1 million streams or views.' : 'Research pending.'} columns={[
          { key: 'song', label: 'Song', sort: (x) => x.title, render: (x) => <span className="flex items-center gap-2.5"><Thumb url={x.cover_url} /><span className="min-w-0"><WorkName w={x.work} className="font-semibold text-bone" />{x.version && <span className="ml-1 text-xs text-bone-dim">({x.version})</span>}</span></span> },
          { key: 'spotify', label: 'Spotify', abbr: <PlatformHead p="spotify" label="" />, align: 'right', firstDir: 'desc', sort: (x) => x.spotify?.value ?? -1, render: (x) => count('spotify', x.spotify) },
          ...(hasYt ? [{ key: 'youtube', label: 'YouTube', abbr: <PlatformHead p="youtube" label="" />, align: 'right', firstDir: 'desc', sort: (x) => x.youtube?.value ?? -1, render: (x) => count('youtube', x.youtube) }] : []),
        ]} />
      </div>
      {other.length > 0 && <OtherStreams d={d} rows={other} />}
    </section>
  );
}

/** artist and release measurements (listeners, followers...): shown apart from song streams */
function OtherStreams({ d, rows }) {
  return (
    <div className="mt-8">
      <h3 className="text-[15px] font-bold text-bone">Other measurements</h3>
      <div className="mt-3">
        <DataTable rows={rows} defaultSort="date" defaultDir="desc" columns={[
          { key: 'platform', label: 'Platform', sort: (x) => x.platform, render: (x) => PLATFORM[x.platform] || titleCase(x.platform) },
          { key: 'metric', label: 'Metric', sort: (x) => x.metric, render: (x) => STREAM_METRIC[x.metric] || titleCase(x.metric) },
          { key: 'subject', label: 'Of', render: (x) => (x.work ? <WorkName w={x.work} /> : d.artist.name) },
          { key: 'value', label: 'Value', align: 'right', firstDir: 'desc', sort: (x) => x.value, render: (x) => <b>{num(x.value)}</b> },
          { key: 'terr', label: 'Territory', render: (x) => titleCase(x.territory), hideSm: true },
          { key: 'date', label: 'Measured', sort: (x) => x.measured_on, firstDir: 'desc', render: (x) => fmtDate(x.measured_on, 'day') },
        ]} />
      </div>
    </div>
  );
}

function Labels({ d }) {
  const a = d.artist;
  const groups = [...(a.groups || []).map((g) => ({ ...g, other: g.artist, rel: 'Member of' })), ...(a.members || []).map((m) => ({ ...m, other: m.artist, rel: 'Member' }))];
  if (!d.labels && !groups.length) return <Unpublished id="labels" title="Labels & Collectives" />;
  return (
    <section className="space-y-6">
      <div>
        <SectionTitle id="labels" count={d.labels?.length}>Labels &amp; Collectives</SectionTitle>
        <div className="mt-3">
          {d.labels ? <DataTable rows={d.labels} defaultSort="from" empty="No label affiliations." columns={[
            { key: 'label', label: 'Label', sort: (l) => l.name, render: (l) => <OrgName l={l} slot={anyLogo(d.labels)} /> },
            { key: 'type', label: 'Type', sort: (l) => l.affiliation_type, render: (l) => AFFILIATION[l.affiliation_type] || l.affiliation_type },
            { key: 'from', label: 'From', sort: (l) => l.start_date, render: (l) => fmtDate(l.start_date, l.start_date_precision) || '—' },
            { key: 'to', label: 'To', sort: (l) => l.end_date || (l.status === 'current' ? '9999' : null), render: (l) => (l.status === 'current' ? <b className="text-brand">Present</b> : fmtDate(l.end_date, l.end_date_precision) || '—') },
            { key: 'status', label: 'Status', sort: (l) => l.status, render: (l) => titleCase(l.status) },
          ]} /> : <Empty>Label research not added yet.</Empty>}
        </div>
      </div>
      {groups.length > 0 && (
        <div>
          <h3 className="text-[15px] font-bold text-bone">Groups &amp; collectives</h3>
          <div className="mt-2">
            <DataTable rows={groups} defaultSort="from" columns={[
              { key: 'name', label: 'Name', sort: (g) => g.other?.name, render: (g) => <ArtistName a={g.other} className="font-semibold text-bone" /> },
              { key: 'rel', label: 'Relation', render: (g) => g.rel },
              { key: 'role', label: 'Role', render: (g) => g.role || '—' },
              { key: 'from', label: 'Joined', sort: (g) => g.start_date, render: (g) => fmtDate(g.start_date, g.start_date_precision) || '—' },
              { key: 'to', label: 'Left', render: (g) => (g.status === 'current' ? 'Present' : fmtDate(g.end_date, g.end_date_precision) || '—') },
            ]} />
          </div>
        </div>
      )}
    </section>
  );
}

const SUPPORTS = {
  artists: 'biography', artist_aliases: 'aliases', artist_links: 'links', releases: 'discography', songs: 'songs', chart_entries: 'chart runs',
  award_nominations: 'awards', honor_recipients: 'honors', certifications: 'certifications', release_sales_reports: 'sales',
  streaming_snapshots: 'streaming', artist_label_affiliations: 'labels', artist_aggregate_stats: 'reported totals', release_tracks: 'tracklists', release_labels: 'release labels',
};
const SECTION_NAMES = { info: 'Biography', discography: 'Discography', songs: 'Songs & credits', hot100: 'Hot 100', billboard200: 'Billboard 200', awards: 'Awards', honors: 'Honors', certifications: 'Certifications', sales: 'First week sales', streaming: 'Streams', labels: 'Labels', sources: 'Reported totals' };

export function SourceList({ sources }) {
  if (!sources?.length) return <Empty>No sources cited yet.</Empty>;
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
  return (
    <ol className="divide-y divide-ink-line border-y border-ink-line text-sm">
      {sources.map((s, i) => (
        <li key={s.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2">
          <span className="w-6 shrink-0 text-right text-xs tabular-nums text-bone-dim">{i + 1}.</span>
          <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="min-w-0 flex-1 break-words font-semibold text-bone hover:text-brand hover:underline">
            {s.title || s.publisher || host(s.url)}
          </a>
          <span className="text-xs text-bone-dim">{[s.publisher && s.title ? s.publisher : host(s.url), (s.supports || []).map((t) => SUPPORTS[t] || t).join(', '), s.accessed_on ? `accessed ${fmtDate(s.accessed_on, 'day')}` : null].filter(Boolean).join(' · ')}</span>
          {s.archived_url && <a href={s.archived_url} target="_blank" rel="noopener noreferrer nofollow" className="text-xs font-bold uppercase text-bone-dim hover:text-brand">Archived</a>}
        </li>
      ))}
    </ol>
  );
}

function Sources({ d }) {
  return (
    <section className="space-y-5">
      <SectionTitle id="sources" count={d.sources?.length}>Sources</SectionTitle>
      <SourceList sources={d.sources} />
      {d.aggregates?.length > 0 && (
        <div>
          <h3 className="text-[15px] font-bold">Reported totals</h3>
          <Note className="mt-1">Totals cited from a source while detailed research is incomplete. They are shown with <sup className="font-bold text-brand">R</sup> and never added to researched records.</Note>
          <div className="mt-2"><DataTable rows={d.aggregates} defaultSort="label" columns={[
            { key: 'label', label: 'Statistic', sort: (x) => x.label },
            { key: 'value', label: 'Reported value', align: 'right', render: (x) => num(x.value) },
            { key: 'as_of', label: 'As of', render: (x) => fmtDate(x.as_of, 'day') },
            { key: 'scope', label: 'Scope', render: (x) => x.scope_note || x.territory || '—' },
          ]} /></div>
        </div>
      )}
      <div>
        <h3 className="text-[15px] font-bold">Research status</h3>
        <div className="mt-2 grid gap-px border border-ink-line bg-ink-line text-xs sm:grid-cols-3 lg:grid-cols-6">
          {Object.keys(SECTION_NAMES).map((k) => {
            const s = d.sections?.[k];
            return (
              <div key={k} className="bg-ink px-3 py-2">
                <p className="font-bold text-bone">{SECTION_NAMES[k]}</p>
                <p className="mt-0.5 text-bone-dim">{!s || s.status === 'not_started' ? 'Not started' : s.status === 'complete' ? `Complete${s.updated_at ? ` · ${fmtDate(s.updated_at.slice(0, 10), 'day')}` : ''}` : 'In progress'}</p>
              </div>
            );
          })}
        </div>
        <Note className="mt-2">Complete sections give exact figures; sections in progress show “at least” (≥) figures. <Link to="/methodology" className="text-brand hover:underline">Data sources &amp; methodology</Link>.</Note>
      </div>
    </section>
  );
}

export { yearOf };
