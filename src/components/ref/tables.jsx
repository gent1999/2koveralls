// Record tables shared by the release, song and label pages.
import { Automated, CHART_TIP, DataTable, WorkName, Note } from './ui';
import { fmtDate, num, certLevel, certClass, PLATFORM, STREAM_METRIC, titleCase } from '../../lib/ref';

export function ChartTable({ rows, showWork = true }) {
  return (
    <DataTable rows={rows} defaultSort="debut" empty="No chart entries." columns={[
      { key: 'chart', label: 'Chart', sort: (r) => r.chart_name, render: (r) => <span className="whitespace-nowrap font-semibold">{r.chart_name}{r.automated && <Automated tip={CHART_TIP} />}</span> },
      ...(showWork ? [{ key: 'work', label: 'Entry', sort: (r) => r.title, render: (r) => <WorkName w={r.work} /> }] : []),
      { key: 'debut', label: 'Chart debut', sort: (r) => r.debut_date, className: 'whitespace-nowrap', render: (r) => fmtDate(r.debut_date, 'day') || '—' },
      { key: 'dp', label: 'Debut position', abbr: 'DEB', align: 'right', sort: (r) => r.debut_position, render: (r) => r.debut_position ?? <span className="text-bone-dim/60">—</span> },
      { key: 'pk', label: 'Peak position', abbr: 'PK', align: 'right', sort: (r) => r.peak_position, render: (r) => (r.peak_position ? <b className={r.peak_position === 1 ? 'text-brand' : ''}>{r.peak_position}</b> : '—') },
      { key: 'pd', label: 'Peak date', sort: (r) => r.peak_date, className: 'whitespace-nowrap', render: (r) => fmtDate(r.peak_date, 'day') || '—', hideSm: true },
      { key: 'wk', label: 'Weeks on chart', abbr: 'WKS', align: 'right', firstDir: 'desc', sort: (r) => r.weeks_on_chart, render: (r) => r.weeks_on_chart ?? '—' },
      { key: 'w1', label: 'Weeks at number one', abbr: 'WKS #1', align: 'right', sort: (r) => r.weeks_at_number_one, render: (r) => r.weeks_at_number_one || <span className="text-bone-dim/60">—</span> },
    ]} />
  );
}

export function CertTable({ rows }) {
  return (
    <>
      <DataTable rows={rows} defaultSort="date" empty="No certifications." columns={[
        { key: 'body', label: 'Body', sort: (c) => c.body, render: (c) => <abbr title={c.body_name} className="no-underline">{c.body.toUpperCase()}</abbr> },
        { key: 'level', label: 'Level', sort: (c) => c.units, render: (c) => <b className={c.is_current ? certClass(c) : 'text-bone-dim'}>{certLevel(c)}</b> },
        { key: 'units', label: 'Certified units', abbr: 'UNITS', align: 'right', sort: (c) => c.units, render: (c) => (c.units ? num(c.units) : '—') },
        { key: 'terr', label: 'Territory', render: (c) => c.territory || '—' },
        { key: 'date', label: 'Certified', sort: (c) => c.certified_on, className: 'whitespace-nowrap', render: (c) => fmtDate(c.certified_on, 'day') || '—' },
        { key: 'cur', label: 'Status', render: (c) => (c.is_current ? <span className="text-bone">Current</span> : <span className="text-bone-dim">Upgraded</span>) },
      ]} />
      <Note className="mt-2">Upgrades are listed as history; only the current level counts toward totals.</Note>
    </>
  );
}

export function AwardTable({ rows }) {
  return (
    <DataTable rows={rows} defaultSort="year" defaultDir="desc" empty="No award nominations." columns={[
      { key: 'year', label: 'Year', sort: (r) => r.year },
      { key: 'org', label: 'Award', sort: (r) => r.organization, render: (r) => r.organization },
      { key: 'cat', label: 'Category', sort: (r) => r.category, render: (r) => r.category },
      { key: 'nom', label: 'Nominee', render: (r) => r.nominee_text || '—' },
      { key: 'result', label: 'Result', sort: (r) => r.result, render: (r) => (r.result === 'won' ? <b className="uppercase tracking-wider text-brand">Won</b> : <span className="text-bone-dim">Nominated</span>) },
    ]} />
  );
}

export function StreamTable({ rows }) {
  return (
    <DataTable rows={rows} defaultSort="date" defaultDir="desc" empty="No dated streaming measurements." columns={[
      { key: 'platform', label: 'Platform', sort: (x) => x.platform, render: (x) => PLATFORM[x.platform] || titleCase(x.platform) },
      { key: 'metric', label: 'Metric', sort: (x) => x.metric, render: (x) => STREAM_METRIC[x.metric] || titleCase(x.metric) },
      { key: 'value', label: 'Value', align: 'right', sort: (x) => x.value, render: (x) => <b>{num(x.value)}</b> },
      { key: 'date', label: 'Measured', sort: (x) => x.measured_on, render: (x) => fmtDate(x.measured_on, 'day') },
    ]} />
  );
}
