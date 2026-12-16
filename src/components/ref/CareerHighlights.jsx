// "Career Highlights": five headline statistics under the artist header.
// Four fixed metrics plus the most notable known accomplishment. Values come
// straight from the backend statistics (never recalculated). The research
// notation (≥, R) stays out of the big numbers: the basis is explained in each
// tooltip and a single "Research in progress" flag. Unknown is "—", never 0.
import { compact, num } from '../../lib/ref';
import { pickHighlights, knownStat as known } from '../../lib/artistPreview';

function tooltip(c, s) {
  if (!known(s)) return `${c.label}: not yet researched (unknown, not zero).`;
  const fmt = (v) => (c.units ? compact(v) : num(v));
  const exact = c.units ? `${num(s.value)} units` : num(s.value);
  const parts = [
    s.basis === 'partial' ? `${c.label}: at least ${exact}. Research is still in progress, so this figure may increase.`
      : s.basis === 'aggregate' ? `${c.label}: ${exact}, a reported total from a cited source${s.aggregate?.as_of ? ` (as of ${s.aggregate.as_of})` : ''}; detailed research is incomplete.`
        : `${c.label}: ${exact}. Research for this section is complete.`,
  ];
  if (s.lead != null && s.featured != null && (s.lead > 0 || s.featured > 0)) parts.push(`${fmt(s.lead)} as lead artist · ${fmt(s.featured)} as featured artist (counted separately).`);
  return parts.join('\n');
}

export default function CareerHighlights({ stats, onOpen }) {
  const items = pickHighlights(stats);
  const inProgress = items.some(({ s }) => !known(s) || s.basis !== 'confirmed');
  const none = items.every(({ s }) => !known(s));
  const five = items.length === 5;
  return (
    <section aria-labelledby="career-highlights" className="rounded-[4px] border border-ink-line bg-ink-soft">
      <div className="flex items-center justify-between gap-3 px-3.5 pt-2.5">
        <h2 id="career-highlights" className="flex items-baseline gap-2 text-[15px] font-bold leading-tight tracking-tight text-bone">
          <span className="inline-block h-3.5 w-1 shrink-0 translate-y-0.5 bg-brand" aria-hidden />Career Highlights
        </h2>
        {inProgress && (
          <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-bone-dim" title="Some of these figures come from research that is still in progress (they are at least the number shown) or from reported totals. Hover a figure for details.">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand/80" aria-hidden />{none ? 'Not yet researched' : 'Research in progress'}
          </span>
        )}
      </div>
      <ul className={`mx-3.5 mt-2 grid gap-px overflow-hidden bg-ink-line ${five ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {items.map((c, i) => {
          const s = c.s;
          const k = known(s);
          const v = k ? (c.units ? compact(s.value) : num(s.value)) : '—';
          const label = k && Number(s.value) === 1 && c.one ? c.one : c.label;
          return (
            <li key={c.key} className={`min-w-0 bg-ink-soft ${five && i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}>
              <a href={`#${c.tab}`} title={tooltip(c, s)}
                onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onOpen(c.tab, c.sort ? { sort: c.sort } : undefined); }}
                className="group block px-2 py-2.5 text-center hover:bg-brand/[0.06] sm:py-3">
                <span className={`block font-display text-[2rem] leading-none tabular-nums sm:text-[2.35rem] ${k ? 'text-brand' : 'text-bone-dim/50'}`}>{v}</span>
                <span className="mt-1.5 block truncate text-[11.5px] font-semibold text-bone group-hover:text-brand sm:text-[12px]">{label}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="px-3.5 pb-2.5 pt-2 text-[11px] text-bone-dim">
        Currently documented career statistics. Figures may increase as research continues.
      </p>
    </section>
  );
}
