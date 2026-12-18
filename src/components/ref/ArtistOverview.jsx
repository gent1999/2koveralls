// The artist profile Overview tab: a two-column dashboard of compact panels,
// at most five records each, every panel linking to its full-width tab.
// Counts come from the complete datasets; previews never invent records.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArtistName, Automated, AwardLogo, CertDisc, CHART_TIP, PlatformCount, StatValue, Thumb, WorkName } from './ui';
import { refGet, compact, fmtDate, num, releaseType, certLevel, ROLE, AFFILIATION, PLATFORM, STREAM_METRIC, titleCase } from '../../lib/ref';
import {
  PREVIEW, recentReleases, recentSongs, topChart, topCerts, topAwards, topSales, firstWeekRows, firstWeekUnits, songStreams, topStreams, labelRows, topLabels, recentSources,
} from '../../lib/artistPreview';
import { OrgName, anyLogo } from './LabelLogo';
import hot100Logo from '../../assets/badges/web/bb_hot_100.webp';
import b200Logo from '../../assets/badges/web/bb_200.webp';

const SHORT_ROLE = { primary: 'Lead', featured: 'Feat.', producer: 'Prod.', co_producer: 'Co-prod.', additional_producer: 'Add. prod.' };
const dash = <span className="text-bone-dim/50">—</span>;

// ── Panel chrome ────────────────────────────────────────────────────────────

function Panel({ id, title, count: n, done, onOpen, linkLabel, footer, children }) {
  const titleId = `panel-${id}`;
  // zero records is only a figure once the section's research is complete; before that it is unknown
  const count = n === 0 && !done ? null : n;
  const showLink = linkLabel || count > 0;
  return (
    <section aria-labelledby={titleId} className="frame flex min-w-0 flex-col bg-ink-soft">
      <header className="flex items-center justify-between gap-3 border-b border-ink-line px-3.5 py-2">
        <h2 id={titleId} className="flex min-w-0 items-baseline gap-2 text-[15px] font-bold leading-tight tracking-tight text-bone">
          <span className="inline-block h-3.5 w-1 shrink-0 translate-y-0.5 bg-brand" aria-hidden />
          <span className="truncate">{title}</span>
          {count != null && <span className="shrink-0 text-xs font-semibold tabular-nums text-bone-dim">{num(count)}</span>}
        </h2>
        {showLink && (
          <a href={`#${id}`} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onOpen(id); }}
            className="shrink-0 whitespace-nowrap text-[12px] font-bold text-brand hover:text-bone">
            {linkLabel || <>View all ({num(count)})</>} <span aria-hidden>→</span>
          </a>
        )}
      </header>
      <div className="flex min-w-0 flex-1 flex-col px-1.5 pb-1">{children}</div>
      {footer && <div className="border-t border-ink-line/70 px-3.5 py-1.5 text-[11px] leading-relaxed text-bone-dim">{footer}</div>}
    </section>
  );
}

// Empty panels: a muted graphic and one short line. "Research pending." until the
// section's research is complete; only then does the panel say there is nothing.
const EMPTY_TEXT = {
  hot100: 'Has not charted on the Billboard Hot 100 yet.',
  billboard200: 'Has not charted on the Billboard 200 yet.',
  certifications: 'Has not received an RIAA certification yet.',
  awards: 'No awards or honors on record.',
  sales: 'No reported first-week sales.',
  streaming: 'No songs with 1 million streams or views.',
  discography: 'No releases on record.',
  songs: 'No songs on record.',
  labels: 'No label affiliations on record.',
};
const MUTED = 'opacity-40 grayscale-[35%]';
const EMPTY_GRAPHIC = {
  hot100: () => <img src={hot100Logo} alt="" aria-hidden decoding="async" draggable="false" className={`h-7 w-auto ${MUTED}`} />,
  billboard200: () => <img src={b200Logo} alt="" aria-hidden decoding="async" draggable="false" className={`h-7 w-auto ${MUTED}`} />,
  certifications: () => (
    <span className={`flex items-center ${MUTED}`} aria-hidden>
      {['gold', 'platinum', 'diamond'].map((level, i) => <CertDisc key={level} c={{ level }} size={34} className={i ? '-ml-3' : ''} />)}
    </span>
  ),
};

function PanelEmpty({ state, section }) {
  const Graphic = EMPTY_GRAPHIC[section];
  const done = state === 'none';
  return (
    <div className="flex min-h-[132px] flex-1 flex-col items-center justify-center gap-2.5 px-3 py-5 text-center">
      {Graphic && <Graphic />}
      <p className={`text-[12.5px] ${done ? 'text-bone/70' : 'text-bone-dim'}`}>{done ? EMPTY_TEXT[section] : 'Research pending.'}</p>
    </div>
  );
}

/** Compact fixed-layout table: long titles truncate instead of overflowing. */
function Rows({ cols, rows, rowKey = (r) => r.id, caption }) {
  const al = (c) => (c.align === 'right' ? 'text-right' : 'text-left');
  return (
    <table className="w-full table-fixed border-collapse text-[12.5px] tabular-nums">
      {caption && <caption className="sr-only">{caption}</caption>}
      <thead>
        <tr className="text-[10.5px] uppercase tracking-[0.06em] text-bone-dim">
          {cols.map((c) => (
            <th key={c.key} scope="col" className={`${c.w || ''} ${al(c)} ${c.hideSm ? 'hidden sm:table-cell' : ''} px-2 pb-1 pt-2 font-semibold`}>
              {c.abbr ? <abbr title={c.label} className="no-underline">{c.abbr}</abbr> : c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={rowKey(r)} className="border-t border-ink-line/70">
            {cols.map((c) => (
              <td key={c.key} className={`${al(c)} ${c.hideSm ? 'hidden sm:table-cell' : ''} truncate px-2 py-[7px] align-middle text-bone/90 ${c.className || ''}`}>
                {c.render(r)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Title cell with an optional small artwork thumbnail; truncates gracefully. */
function TitleCell({ cover, children, thumbs }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      {thumbs && <Thumb url={cover} className="h-7 w-7" />}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

/** A few backend statistics in one line (StatValue keeps ≥, R and — intact). */
function StatFoot({ d, items, extra }) {
  const shown = items.map(([k, l]) => [d.stats?.[k], l, k]).filter(([s]) => s);
  // nothing known yet: the panel's own message says so; a row of dashes adds nothing
  if (!extra && shown.every(([s]) => s.basis === 'unknown' || s.value == null)) return null;
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-0.5">
      {shown.map(([s, l, k]) => {
        const units = /units/.test(k); // unit totals read better compact (exact figure on hover)
        const known = s.basis !== 'unknown' && s.value != null;
        return (
          <span key={k}>{l} <b className="font-semibold text-bone">{units && known
            ? <span title={`${num(s.value)} units`}>{s.basis === 'partial' && '≥'}{compact(s.value)}{s.basis === 'aggregate' && <sup className="ml-0.5 font-bold text-brand">R</sup>}</span>
            : <StatValue s={s} />}</b>
            {known && s.featured > 0 && <span className="text-bone-dim/80"> ({units ? compact(s.lead) : s.lead} lead · {units ? compact(s.featured) : s.featured} feat.)</span>}</span>
        );
      })}
      {extra}
    </p>
  );
}

const isDone = (d, sec) => d.sections?.[sec]?.status === 'complete';
/** pending: not researched yet · progress: research under way, nothing found yet · none: confirmed empty */
const sectionState = (d, sec, published) => {
  const st = d.sections?.[sec]?.status;
  if (!published || !st || st === 'not_started') return 'pending';
  return st === 'complete' ? 'none' : 'progress';
};

const certText = (c) => (c.level === 'gold' ? 'text-[#d4a72c]' : c.level === 'diamond' ? 'text-sky-200' : 'text-bone');

// ── Panels ──────────────────────────────────────────────────────────────────

function DiscographyPanel({ d, open }) {
  const rows = d.discography;
  const footer = <StatFoot d={d} items={[['studio_albums', 'Albums'], ['mixtapes', 'Mixtapes'], ['eps', 'EPs'], ['singles', 'Singles']]} />;
  return (
    <Panel id="discography" title="Discography" count={rows?.length} onOpen={open} done={isDone(d, 'discography')} footer={rows ? footer : null}>
      {!rows?.length ? <PanelEmpty state={sectionState(d, 'discography', !!rows)} section="discography" /> : (
        <Rows caption="Five most recent releases" rows={recentReleases(rows)} cols={[
          { key: 't', label: 'Release', render: (r) => (
            <TitleCell thumbs cover={r.cover_url}>
              <WorkName w={{ ...r, type: 'release' }} className="font-semibold text-bone" />{r.edition_name && <span className="ml-1 text-bone-dim">({r.edition_name})</span>}{r.automated && <Automated />}
            </TitleCell>) },
          { key: 'type', label: 'Type', w: 'w-[27%] sm:w-[24%]', render: (r) => <>{releaseType(r.release_type)}{r.role !== 'primary' && <span className="ml-1 text-bone-dim">(feat.)</span>}</> },
          { key: 'date', label: 'Released', w: 'w-[104px]', align: 'right', className: 'text-bone-dim', render: (r) => fmtDate(r.date, r.precision) || dash },
        ]} />)}
    </Panel>
  );
}

// The profile carries the first songs page oldest-first; the newest five come from
// one small server-sorted request (or locally when the profile already has them all).
function useRecentSongs(d) {
  const all = d.songs && (d.songs_total ?? d.songs.length) <= d.songs.length;
  const [res, setRes] = useState(null);
  useEffect(() => {
    if (!d.songs || all) return undefined;
    let live = true;
    refGet(`/artists/${encodeURIComponent(d.artist.slug)}/songs?page=1&per=10&sort=date&dir=desc`)
      .then((b) => live && setRes({ songs: (b.songs || []).slice(0, PREVIEW) }))
      .catch(() => live && setRes({ error: true }));
    return () => { live = false; };
  }, [d.artist.slug, d.songs, all]);
  if (!d.songs) return null;
  if (all) return { songs: recentSongs(d.songs) };
  return res || { loading: true };
}

function SongsPanel({ d, open }) {
  const recent = useRecentSongs(d);
  const counts = d.songs_counts || (d.songs ? { all: d.songs.length } : null);
  const footer = d.songs && (counts?.all > 0 || isDone(d, 'songs')) ? (
    <p className="flex flex-wrap gap-x-4 gap-y-0.5">
      {[['lead', 'Lead'], ['featured', 'Featured'], ['producer', 'Producer']].filter(([k]) => counts?.[k] != null).map(([k, l]) => <span key={k}>{l} <b className="font-semibold text-bone">{num(counts[k])}</b></span>)}
    </p>) : null;
  let body;
  if (!d.songs || !counts?.all) body = <PanelEmpty state={sectionState(d, 'songs', !!d.songs)} section="songs" />;
  else if (recent.loading) body = <div className="space-y-1.5 px-2 py-3" aria-busy="true">{Array.from({ length: PREVIEW }).map((_, i) => <div key={i} className="h-5 animate-pulse bg-ink-raised" />)}<span className="sr-only">Loading songs…</span></div>;
  else if (recent.error) body = <p className="px-2 py-5 text-center text-[12px] text-bone-dim">Could not load the latest songs. The full list is under View all.</p>;
  else body = (
    <Rows caption="Five most recent songs" rows={recent.songs} cols={[
      { key: 't', label: 'Song', render: (s) => <TitleCell thumbs cover={s.cover_url}><WorkName w={{ ...s, type: 'song' }} className="font-semibold text-bone" />{s.version && <span className="ml-1 text-bone-dim">({s.version})</span>}{s.automated && <Automated />}</TitleCell> },
      { key: 'rel', label: 'Release', w: 'w-[32%]', render: (s) => (s.release ? <WorkName w={s.release} className="text-bone/80" /> : dash) },
      { key: 'yr', label: 'Year', w: 'w-[58px]', hideSm: true, className: 'text-bone-dim', render: (s) => (s.date ? s.date.slice(0, 4) : dash) },
      { key: 'cr', label: 'Credit', w: 'w-[22%] sm:w-[17%]', render: (s) => s.roles.map((r) => SHORT_ROLE[r] || ROLE[r] || r).join(', ') },
    ]} />);
  return <Panel id="songs" title="Songs & Credits" count={counts?.all} onOpen={open} done={isDone(d, 'songs')} footer={footer}>{body}</Panel>;
}

function chartPanel({ d, id, title, rows, statKeys, albums }) {
  const covers = albums ? new Map((d.discography || []).map((r) => [r.id, r.cover_url])) : null;
  const preview = rows?.length ? topChart(rows) : [];
  const anyFeat = preview.some((r) => r.role !== 'primary');
  return { id, title, rows, statKeys, preview, render: (open) => (
    <Panel id={id} title={title} count={rows?.length} onOpen={open} done={isDone(d, id)} footer={rows ? <StatFoot d={d} items={statKeys} /> : null}>
      {!rows?.length ? <PanelEmpty state={sectionState(d, id, !!rows)} section={id} /> : (
        <>
          <Rows caption={`Five highest-peaking ${albums ? 'albums' : 'songs'}`} rows={preview} cols={[
            { key: 't', label: albums ? 'Album' : 'Song', render: (r) => (
              <TitleCell thumbs cover={r.cover_url || covers?.get(r.work_id)}>
                <WorkName w={r.work} className="font-semibold text-bone" />{r.automated && <Automated tip={CHART_TIP} />}
              </TitleCell>) },
            { key: 'pk', label: 'Peak position', abbr: 'PK', w: 'w-[46px]', align: 'right', render: (r) => (r.peak_position ? <b className="text-brand">{r.peak_position}</b> : dash) },
            { key: 'wk', label: 'Weeks on chart', abbr: 'WKS', w: 'w-[50px]', align: 'right', render: (r) => r.weeks_on_chart ?? dash },
            ...(!albums || anyFeat ? [{ key: 'cr', label: 'Credit', w: 'w-[64px]', render: (r) => SHORT_ROLE[r.role] || r.role }] : []),
          ]} />
        </>)}
    </Panel>) };
}

function CertsPanel({ d, open }) {
  const rows = d.certifications;
  const current = rows ? rows.filter((c) => c.is_current).length : null;
  const footer = rows ? <StatFoot d={d} items={[['riaa_certified_works', 'RIAA works'], ['riaa_certified_units', 'Units']]} /> : null;
  return (
    <Panel id="certifications" title="Certifications" count={current} onOpen={open} done={isDone(d, 'certifications')} footer={footer}>
      {!current ? <PanelEmpty state={sectionState(d, 'certifications', !!rows)} section="certifications" /> : (
        <Rows caption="Five highest-certified works (strongest current level first)" rows={topCerts(rows)} cols={[
          { key: 't', label: 'Work', render: (c) => (
            <span className="flex min-w-0 items-center gap-2">
              <CertDisc c={c} />
              <span className="min-w-0 truncate"><WorkName w={c.work} className="font-semibold text-bone" /><span className="ml-1.5 text-[11px] text-bone-dim">{c.work_type === 'song' ? 'Song' : 'Album'}</span></span>
            </span>) },
          { key: 'lvl', label: 'Level', w: 'w-[38%] sm:w-[34%]', render: (c) => <span className={`font-semibold ${certText(c)}`}>{c.body !== 'riaa' && <span className="mr-1 text-bone-dim">{c.body.toUpperCase()}</span>}{certLevel(c)}</span> },
          { key: 'u', label: 'Certified units', abbr: 'UNITS', w: 'w-[60px]', align: 'right', render: (c) => (c.units ? <span title={`${num(c.units)} units`}>{compact(c.units)}</span> : dash) },
        ]} />)}
    </Panel>
  );
}

function AwardsPanel({ d, open }) {
  const published = !!(d.awards || d.honors);
  const count = published ? (d.awards?.length || 0) + (d.honors?.length || 0) : null;
  const footer = published ? <StatFoot d={d} items={[['award_wins', 'Wins'], ['award_nominations', 'Nominations'], ['grammy_wins', 'Grammy wins'], ['grammy_nominations', 'Grammy noms']]} /> : null;
  return (
    <Panel id="awards" title="Awards" count={count} onOpen={open} done={isDone(d, 'awards')} footer={footer}>
      {!count ? <PanelEmpty state={sectionState(d, 'awards', published)} section="awards" /> : (
        <Rows caption="Most significant awards: wins first" rows={topAwards(d.awards, d.honors)} rowKey={(r) => `${r.kind}${r.id}`} cols={[
          { key: 'org', label: 'Award', w: 'w-[34%]', render: (r) => <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-bone" title={r.organization}><AwardLogo org={r.organization} program={r.program} /><span className="truncate">{String(r.organization || '').replace(/\s*\([^)]*\)\s*$/, '')}</span></span> },
          { key: 'cat', label: 'Category', render: (r) => (r.kind === 'honor' ? <>{r.program}{r.distinction && <span className="text-bone-dim"> · {r.distinction}</span>}</> : r.category) },
          { key: 'res', label: 'Result', w: 'w-[76px]', render: (r) => (r.kind === 'honor' ? <span className="text-bone/80">Honored</span> : r.result === 'won' ? <b className="uppercase tracking-wider text-brand">Won</b> : <span className="text-bone-dim">Nominated</span>) },
          { key: 'yr', label: 'Year', w: 'w-[46px]', align: 'right', className: 'text-bone-dim', render: (r) => r.year ?? dash },
        ]} />)}
    </Panel>
  );
}

function SalesPanel({ d, open }) {
  const rows = d.sales ? firstWeekRows(d.sales) : null;
  return (
    <Panel id="sales" title="First Week Sales" count={rows?.length} onOpen={open} done={isDone(d, 'sales')}>
      {!rows?.length ? <PanelEmpty state={sectionState(d, 'sales', !!d.sales)} section="sales" /> : (
        <Rows caption="Five biggest first weeks" rows={topSales(rows)} cols={[
          { key: 't', label: 'Project', render: (x) => <TitleCell thumbs cover={x.cover_url}><WorkName w={x.work} className="font-semibold text-bone" /></TitleCell> },
          { key: 'y', label: 'Release year', abbr: 'YEAR', w: 'w-[52px]', align: 'right', className: 'text-bone-dim', render: (x) => (x.release_date ? x.release_date.slice(0, 4) : dash) },
          { key: 'u', label: 'First-week units', abbr: 'UNITS', w: 'w-[84px]', align: 'right', render: (x) => <FirstWeekFigure x={x} /> },
          { key: 'd', label: 'Billboard 200 debut', abbr: 'B200', w: 'w-[52px]', align: 'right', render: (x) => (x.b200_debut ? <b className="text-brand">{x.b200_debut}</b> : dash) },
        ]} />)}
    </Panel>
  );
}

/** Album-equivalent units; where only pure sales were reported (before streaming units), those, labelled. */
function FirstWeekFigure({ x }) {
  const v = firstWeekUnits(x);
  if (v == null) return dash;
  const pureOnly = x.equivalent_units == null;
  const tip = [x.equivalent_units != null && `${num(x.equivalent_units)} album-equivalent units`, x.pure_sales != null && `${num(x.pure_sales)} pure album sales`, x.sea_units != null && `${num(x.sea_units)} streaming-equivalent`, x.reported_by && `reported by ${x.reported_by}`].filter(Boolean).join(' · ');
  return <span title={tip}><b className="font-semibold text-bone">{compact(v)}</b>{pureOnly && <span className="ml-1 text-[10px] uppercase text-bone-dim">pure</span>}</span>;
}

function StreamingPanel({ d, open }) {
  const songs = d.streaming ? songStreams(d.streaming) : null;
  const count = (p, x) => (x ? <PlatformCount p={p} value={x.value} compactFn={compact} title={`${num(x.value)} as of ${fmtDate(x.measured_on, 'day')}`} /> : dash);
  const hasYt = songs?.some((s) => s.youtube);
  return (
    <Panel id="streaming" title="Streams" count={songs?.length} onOpen={open} done={isDone(d, 'streaming')}
      footer={songs?.length ? <p>Latest dated count per platform; counts from different dates are never added together.</p> : null}>
      {!songs?.length ? <PanelEmpty state={sectionState(d, 'streaming', !!d.streaming)} section="streaming" /> : (
        <Rows caption="Five leading songs" rows={topStreams(d.streaming)} cols={[
          { key: 't', label: 'Song', render: (x) => <TitleCell thumbs cover={x.cover_url}><WorkName w={x.work} className="font-semibold text-bone" /></TitleCell> },
          { key: 's', label: <span className="sr-only">Spotify</span>, w: 'w-[96px]', align: 'right', render: (x) => count('spotify', x.spotify) },
          ...(hasYt ? [{ key: 'y', label: <span className="sr-only">YouTube</span>, w: 'w-[96px]', align: 'right', render: (x) => count('youtube', x.youtube) }] : []),
        ]} />)}
    </Panel>
  );
}

function LabelsPanel({ d, open }) {
  const a = d.artist;
  const all = labelRows(d.labels, a.groups, a.members);
  const published = !!d.labels || all.length > 0;
  const slot = anyLogo(all.filter((r) => r.kind === 'label'));
  const span = (r) => `${fmtDate(r.from, r.fromP) || '?'} – ${r.status === 'current' ? 'present' : fmtDate(r.to, r.toP) || '?'}`;
  return (
    <Panel id="labels" title="Labels & Collectives" count={published ? all.length : null} onOpen={open} done={isDone(d, 'labels')}>
      {!all.length ? <PanelEmpty state={sectionState(d, 'labels', published)} section="labels" /> : (
        <Rows caption="Current labels and groups first" rows={topLabels(all)} rowKey={(r) => r.key} cols={[
          { key: 'n', label: 'Name', render: (r) => (r.kind === 'label' ? <OrgName l={r} slot={slot} /> : <ArtistName a={r.artist} className="font-semibold text-bone" />) },
          { key: 'r', label: 'Relation', w: 'w-[30%]', className: 'text-bone-dim', render: (r) => (r.kind === 'label' ? AFFILIATION[r.rel] || titleCase(r.rel) : r.kind === 'group' ? 'Member of' : 'Member') },
          { key: 's', label: 'Years', w: 'w-[34%] sm:w-[30%]', align: 'right', render: (r) => (r.status === 'current' ? <span><span className="text-bone-dim">{fmtDate(r.from, r.fromP) || '?'} – </span><b className="font-semibold text-brand">Present</b></span> : <span className="text-bone-dim">{r.from || r.to ? span(r) : titleCase(r.status) || '—'}</span>) },
        ]} />)}
    </Panel>
  );
}

function SourcesPanel({ d, open }) {
  const rows = d.sources || [];
  const done = Object.values(d.sections || {}).filter((s) => s.status === 'complete').length;
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
  const footer = (
    <p className="flex flex-wrap gap-x-4 gap-y-0.5">
      <span>{done} of 12 research sections complete</span>
      {d.aggregates?.length > 0 && <span>{d.aggregates.length} reported total{d.aggregates.length === 1 ? '' : 's'} <sup className="font-bold text-brand">R</sup></span>}
    </p>
  );
  return (
    <Panel id="sources" title="Sources" count={rows.length} onOpen={open} done={isDone(d, 'sources')} linkLabel={rows.length ? null : 'Research status'} footer={footer}>
      {!rows.length ? <p className="px-2 py-5 text-center text-[12px] text-bone-dim">No sources cited yet.</p> : (
        <Rows caption="Most recently checked sources" rows={recentSources(rows)} cols={[
          { key: 's', label: 'Source', render: (s) => <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-bone hover:text-brand hover:underline">{s.title || s.publisher || host(s.url)}</a> },
          { key: 'p', label: 'Publisher', w: 'w-[30%]', hideSm: true, className: 'text-bone-dim', render: (s) => (s.publisher && s.title ? s.publisher : host(s.url)) },
          { key: 'a', label: 'Accessed', w: 'w-[104px]', align: 'right', className: 'text-bone-dim', render: (s) => fmtDate(s.accessed_on, 'day') || dash },
        ]} />)}
    </Panel>
  );
}

// ── Dashboard ───────────────────────────────────────────────────────────────

export default function ArtistOverview({ d, open }) {
  const [bioOpen, setBioOpen] = useState(false);
  const hot = chartPanel({ d, id: 'hot100', title: 'Billboard Hot 100', rows: d.hot100, statKeys: [['hot100_top10', 'Top 10'], ['hot100_number_ones', '#1s'], ['hot100_weeks', 'Weeks']] });
  const b200 = chartPanel({ d, id: 'billboard200', title: 'Billboard 200', rows: d.billboard200, albums: true, statKeys: [['billboard200_top10', 'Top 10'], ['billboard200_number_ones', '#1s'], ['billboard200_weeks', 'Weeks']] });
  const automatedCharts = [...hot.preview, ...b200.preview].some((r) => r.automated);
  const bio = d.artist.bio;
  const long = bio && bio.length > 360;
  return (
    <div className="space-y-4">
      {bio && (
        <section aria-label="Biography" className="max-w-4xl">
          <p className={`whitespace-pre-line text-[14.5px] leading-relaxed text-bone/85 ${long && !bioOpen ? 'line-clamp-3' : ''}`}>{bio}</p>
          {long && <button type="button" onClick={() => setBioOpen((x) => !x)} aria-expanded={bioOpen} className="mt-1 text-[12px] font-bold text-brand hover:text-bone">{bioOpen ? 'Show less' : 'Read more'}</button>}
        </section>
      )}
      <div className="grid gap-3 md:grid-cols-2 lg:gap-4">
        <DiscographyPanel d={d} open={open} />
        <SongsPanel d={d} open={open} />
        {hot.render(open)}
        {b200.render(open)}
        <CertsPanel d={d} open={open} />
        <AwardsPanel d={d} open={open} />
        <SalesPanel d={d} open={open} />
        <StreamingPanel d={d} open={open} />
        <LabelsPanel d={d} open={open} />
        <SourcesPanel d={d} open={open} />
      </div>
      <p className="text-[11px] leading-relaxed text-bone-dim">
        Each panel previews at most {PREVIEW} records; the count beside each title is the complete known total. <Automated className="ml-0 mr-1" />marks unverified automated research
        {automatedCharts ? ' (chart positions as reported by Wikipedia, CC BY-SA 4.0, citing Billboard)' : ''}.
      </p>
    </div>
  );
}
