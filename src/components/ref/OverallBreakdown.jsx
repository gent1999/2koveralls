// "Overall Breakdown" tab: the published calculated 2K Overall and its eight attributes.
// Shown only once a calculated rating has been approved and published (shadow ratings
// never reach the site). Everything here comes from the API's calculated_overall.
import { Link } from 'react-router-dom';
import { SectionTitle } from './ui';
import { compact, num } from '../../lib/ref';

export const ATTRIBUTES = [
  ['singles', 'Singles Performance', 'Billboard Hot 100 peaks and chart weeks'],
  ['streaming', 'Streaming Power', 'Documented Spotify streams and YouTube views, song milestones'],
  ['albums', 'Album Performance', 'Billboard 200 peaks and chart weeks'],
  ['commercial', 'Commercial Success', 'RIAA certifications, highest per work'],
  ['firstWeek', 'First Week Sales', 'Highest, median and total opening weeks'],
  ['longevity', 'Career Longevity', 'Distinct years with measurable success'],
  ['awards', 'Awards & Honors', 'Grammy and BET awards, XXL Freshman Class'],
  ['momentum', 'Current Momentum', 'Charts, sales and streaming growth in the last 12 months'],
];

const RESEARCH = { complete: 'Complete research', partial: 'Research in progress: “at least” figures', missing: 'Not researched yet: not counted' };
const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

function facts(key, i = {}) {
  switch (key) {
    case 'singles': return [plural(i.entries || 0, 'Hot 100 entry', 'Hot 100 entries'), i.top10s ? plural(i.top10s, 'top 10') : null, i.numberOnes ? plural(i.numberOnes, 'No. 1') : null];
    case 'albums': return [plural(i.entries || 0, 'Billboard 200 entry', 'Billboard 200 entries'), i.numberOnes ? plural(i.numberOnes, 'No. 1') : null];
    case 'commercial': return [plural(i.certifiedWorks || 0, 'RIAA-certified work')];
    case 'streaming': return Object.entries(i.platforms || {}).map(([p, x]) => (x.status === 'missing' ? `${p === 'youtube' ? 'YouTube' : 'Spotify'}: not researched` : `${p === 'youtube' ? 'YouTube' : 'Spotify'}: ${compact(x.total)} across ${plural(x.songs, 'song')}`));
    case 'firstWeek': return i.projects ? [plural(i.projects, 'opening week'), `best ${compact(i.highest)} units`] : ['No documented opening weeks'];
    case 'longevity': return [i.years ? `${plural(i.years, 'year')}${i.first ? ` between ${i.first} and ${i.last}` : ''}` : 'No measurable years yet'];
    case 'awards': return [i.grammyWins || i.grammyNominations ? `Grammys: ${num(i.grammyWins || 0)} won, ${num(i.grammyNominations || 0)} more nominations` : null,
      i.betWins || i.betNominations ? `BET: ${num(i.betWins || 0)} won, ${num(i.betNominations || 0)} more nominations` : null, i.xxl ? 'XXL Freshman Class' : null];
    case 'momentum': return ['Last 12 months'];
    default: return [];
  }
}

export default function OverallBreakdown({ c }) {
  const provisional = c.status !== 'rated';
  return (
    <section>
      <SectionTitle id="breakdown">Overall Breakdown</SectionTitle>
      <div className="mt-4 grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="rounded-[4px] border border-ink-line bg-ink-soft px-5 py-5">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-bone-dim">Calculated 2K Overall</p>
          <p className="mt-1 font-display text-6xl leading-none text-brand">{c.ovr}</p>
          {provisional && <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-bone">Provisional</p>}
          <p className="mt-1.5 text-xs leading-relaxed text-bone-dim">
            {!provisional ? 'Every attribute is fully researched.' : (c.coverage || 0) >= 0.995 ? 'Every attribute has research, but some of it is still partial; the rating can change as research is completed.' : `Based on research covering ${Math.round((c.coverage || 0) * 100)}% of the formula's weight; it can change as research is completed.`}
          </p>
          <Link to="/methodology#calculated-overall" className="mt-3 inline-block text-[12px] font-bold uppercase tracking-wider text-brand hover:text-bone">How it is calculated →</Link>
        </div>
        <ul className="divide-y divide-ink-line border-y border-ink-line">
          {ATTRIBUTES.map(([key, label, what]) => {
            const a = c.attributes?.[key] || { status: 'missing' };
            const missing = a.status === 'missing';
            const f = facts(key, a.inputs).filter(Boolean);
            return (
              <li key={key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 py-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-bone">{label} <span className="ml-1 text-[11.5px] font-semibold text-bone-dim">{Math.round((a.weight || 0) * 100)}%</span></p>
                  <p className="text-xs text-bone-dim">{what}{f.length && !missing ? ` · ${f.join(' · ')}` : ''}</p>
                </div>
                <p className={`text-right font-display text-3xl leading-none ${missing ? 'text-bone-dim/50' : 'text-bone'}`}>{missing ? '—' : a.score}</p>
                <div className="col-span-2">
                  <div className="h-1.5 w-full bg-ink-line" aria-hidden><div className="h-full bg-brand" style={{ width: `${missing ? 0 : a.score}%` }} /></div>
                  <p className="mt-1 text-[11px] text-bone-dim">{RESEARCH[a.status] || ''}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-bone-dim">Attribute scores run from 0 to 100 on fixed reference levels (not relative to other artists). The overall is 50 + 49 × S<sup>0.55</sup>, where S is the weighted sum of the attribute scores. Labels, collectives and media appearances have no effect. Formula {c.formula_version}.</p>
    </section>
  );
}
