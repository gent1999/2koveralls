// "In the database" panel for an article about an artist in the 2K Overalls
// database. The API only sends public artists and known, non-zero statistics,
// so nothing here is ever a placeholder; with no artist the panel is not drawn.
import { Link } from 'react-router-dom';
import { ArrowRight, Database } from 'lucide-react';
import { Portrait } from '../ref/ui';

export default function ArtistPanel({ artist: a }) {
  if (!a) return null;
  const rating = a.rating && a.rating.value != null ? a.rating : null;
  return (
    <section className="border border-ink-line bg-white" aria-label={`${a.name} in the 2K Overalls database`} data-testid="artist-panel">
      <div className="flex items-center gap-2 bg-[#141414] px-3 py-2">
        <Database className="h-3.5 w-3.5 text-[#F57818]" strokeWidth={2.4} aria-hidden />
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white">In the <span className="text-[#F57818]">Database</span></p>
      </div>
      <div className="flex items-stretch gap-3 p-3">
        <Link to={`/artists/${a.slug}`} className="block w-[72px] shrink-0" tabIndex={-1} aria-hidden>
          <Portrait image={a.image} name={a.name} className="aspect-[4/5] w-full border border-ink-line" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <Link to={`/artists/${a.slug}`} className="font-head text-[19px] font-extrabold leading-tight text-bone hover:text-[#c45608]">{a.name}</Link>
          {rating && (
            <div className="mt-1.5 flex items-end gap-2" data-testid="artist-rating">
              <span className="font-display text-[38px] leading-[0.9] text-[#F57818]">{rating.value}</span>
              <span className="pb-0.5 text-[10.5px] font-bold uppercase leading-tight tracking-[0.08em] text-bone-dim">
                2K Overall<br />{rating.kind === 'editorial' ? 'Editorial rating' : rating.provisional ? 'Provisional' : 'Rating'}
              </span>
            </div>
          )}
        </div>
      </div>
      {a.stats?.length > 0 && (
        <dl className="grid grid-cols-2 border-t border-ink-line" data-testid="artist-stats">
          {a.stats.map((s, i) => (
            <div key={s.key} className={`px-3 py-2 ${i % 2 ? 'border-l border-ink-line' : ''} ${i > 1 ? 'border-t border-ink-line' : ''}`}>
              <dd className="font-display text-[22px] leading-none text-bone">{s.display}</dd>
              <dt className="mt-1 text-[10.5px] font-semibold uppercase leading-tight tracking-[0.06em] text-bone-dim">{s.label}</dt>
            </div>
          ))}
        </dl>
      )}
      <Link to={`/artists/${a.slug}`}
        className="group flex items-center justify-center gap-1.5 border-t border-black bg-black px-3 py-2.5 text-[12px] font-extrabold uppercase tracking-[0.1em] text-white hover:text-[#F57818]">
        View Artist Profile <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={2.6} aria-hidden />
      </Link>
    </section>
  );
}
