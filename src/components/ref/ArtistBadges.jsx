// "Badges": an achievement snapshot between the artist header and Career
// Highlights. Which badges show comes from lib/badges.js (backend statistics
// only); the section is left out entirely when nothing is earned.
//
// Graphics: 2K Overalls' own badge drawings, not the RIAA or Billboard logos
// (no licence for those is on file). The Gold / Platinum / Diamond discs are the
// site's existing certification disc. To swap in licensed artwork later,
// replace the matching entry in GRAPHIC.
import { earnedBadges } from '../../lib/badges';
import { CertDisc } from './ui';

const SIZE = 44;

/** A record with an "RIAA" label: certified, any level. */
function RiaaSeal() {
  return (
    <svg viewBox="0 0 44 44" width={SIZE} height={SIZE} aria-hidden className="shrink-0">
      <circle cx="22" cy="22" r="21" fill="#0b0b0b" stroke="#f2f2f2" strokeWidth="1.4" />
      {[18.5, 16, 13.5].map((r) => <circle key={r} cx="22" cy="22" r={r} fill="none" stroke="#ffffff" strokeOpacity="0.13" strokeWidth="0.7" />)}
      <circle cx="22" cy="22" r="10.5" fill="#f2f2f2" />
      <text x="22" y="24.6" textAnchor="middle" fontSize="7.4" fontWeight="800" letterSpacing="0.4" fill="#0b0b0b" fontFamily="Inter, system-ui, sans-serif">RIAA</text>
      <path d="M8.5 13.5 A16 16 0 0 1 17 7.2" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="22" cy="31.4" r="1" fill="#f97316" />
    </svg>
  );
}

/** A chart plaque: small caption over a big number, with rising bars. */
function ChartPlaque({ top, big, bars }) {
  return (
    <svg viewBox="0 0 44 44" width={SIZE} height={SIZE} aria-hidden className="shrink-0">
      <rect x="1" y="1" width="42" height="42" rx="7" fill="#0b0b0b" stroke="#f2f2f2" strokeWidth="1.4" />
      <text x="22" y="13.2" textAnchor="middle" fontSize="6.4" fontWeight="800" letterSpacing="1.2" fill="#f97316" fontFamily="Inter, system-ui, sans-serif">{top}</text>
      <text x="22" y="28.4" textAnchor="middle" fontSize="14" fontWeight="900" letterSpacing="-0.4" fill="#ffffff" fontFamily="Inter, system-ui, sans-serif">{big}</text>
      {bars.map((h, i) => <rect key={i} x={13.5 + i * 4.5} y={37.5 - h} width="3" height={h} rx="0.6" fill="#ffffff" fillOpacity={0.35 + i * 0.16} />)}
    </svg>
  );
}

const GRAPHIC = {
  riaa: () => <RiaaSeal />,
  gold: () => <CertDisc c={{ level: 'gold' }} size={SIZE} />,
  platinum: () => <CertDisc c={{ level: 'platinum' }} size={SIZE} />,
  diamond: () => <CertDisc c={{ level: 'diamond' }} size={SIZE} />,
  hot100: () => <ChartPlaque top="HOT" big="100" bars={[3, 5, 7.5, 4.5, 6]} />,
  b200: () => <ChartPlaque top="ALBUMS" big="200" bars={[4, 6.5, 5, 7.5, 3.5]} />,
};

export default function ArtistBadges({ stats, onOpen }) {
  const badges = earnedBadges(stats);
  if (!badges.length) return null;
  return (
    <section aria-labelledby="artist-badges" className="frame bg-ink-soft">
      <h2 id="artist-badges" className="flex items-baseline gap-2 px-3.5 pt-2.5 text-[15px] font-bold leading-tight tracking-tight text-bone">
        <span className="inline-block h-3.5 w-1 shrink-0 translate-y-0.5 bg-brand" aria-hidden />Badges
      </h2>
      <ul className="grid grid-cols-3 gap-2 px-3.5 pb-3 pt-2.5 sm:grid-cols-[repeat(auto-fill,minmax(128px,1fr))]">
        {badges.map((b) => (
          <li key={b.key} className="min-w-0">
            <a href={`#${b.tab}`} title={b.tip}
              onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onOpen(b.tab, b.sort ? { sort: b.sort } : undefined); }}
              className="badge-tile group flex h-full flex-col items-center gap-1.5 bg-black/40 px-1.5 pb-2 pt-2.5 text-center">
              {GRAPHIC[b.graphic]()}
              <span className="block text-[11px] font-semibold leading-tight text-bone group-hover:text-brand sm:text-[11.5px]">{b.label}</span>
              <span className="sr-only">: {b.tip}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
