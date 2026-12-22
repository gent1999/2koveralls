// "Badges": an achievement snapshot between the artist header and the
// overview tabs. Which badges show comes from lib/badges.js (backend statistics
// only); the section is left out entirely when nothing is earned.
//
// Graphics: the owner's badge artwork in src/assets/badges (originals), served
// as trimmed WebP copies from badges/web. The RIAA discs come through CertDisc,
// which the Certifications tables share.
import { earnedBadges } from '../../lib/badges';
import { CertDisc } from './ui';
import hot100Logo from '../../assets/badges/web/bb_hot_100.webp';
import b200Logo from '../../assets/badges/web/bb_200.webp';
import xxlLogo from '../../assets/badges/web/xxl.webp';
import grammyLogo from '../../assets/badges/web/grammy.webp';
import betLogo from '../../assets/badges/web/bet.webp';

const SIZE = 44;

/** A logo (chart or publication), fitted inside the same 44px-high slot as the discs (aspect kept). */
function ChartLogo({ src }) {
  return (
    <span className="flex h-8 w-full items-center justify-center sm:h-11" aria-hidden>
      <img src={src} alt="" decoding="async" draggable="false" className="block h-auto max-h-[24px] w-auto max-w-[92%] object-contain sm:max-h-[34px]" />
    </span>
  );
}

const GRAPHIC = {
  gold: () => <CertDisc c={{ level: 'gold' }} size={SIZE} />,
  platinum: () => <CertDisc c={{ level: 'platinum' }} size={SIZE} />,
  diamond: () => <CertDisc c={{ level: 'diamond' }} size={SIZE} />,
  hot100: () => <ChartLogo src={hot100Logo} />,
  b200: () => <ChartLogo src={b200Logo} />,
  xxl: () => <ChartLogo src={xxlLogo} />,
  grammy: () => <ChartLogo src={grammyLogo} />,
  bet: () => <ChartLogo src={betLogo} />,
};

export default function ArtistBadges({ stats, records, onOpen }) {
  const badges = earnedBadges(stats, records);
  if (!badges.length) return null;
  return (
    <section aria-labelledby="artist-badges" className="frame bg-ink-soft">
      <h2 id="artist-badges" className="flex items-baseline gap-2 px-2.5 pt-2 text-[13px] font-bold sm:px-3.5 sm:pt-2.5 sm:text-[15px] leading-tight tracking-tight text-bone">
        <span className="inline-block h-3.5 w-1 shrink-0 translate-y-0.5 bg-brand" aria-hidden />Badges
      </h2>
      <ul className="grid grid-cols-4 gap-1 px-2 pb-2 pt-1.5 sm:grid-cols-[repeat(auto-fill,minmax(128px,1fr))] sm:gap-2 sm:px-3.5 sm:pb-3 sm:pt-2.5">
        {badges.map((b) => (
          <li key={b.key} className="min-w-0">
            <a href={`#${b.tab}`} title={b.tip}
              onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onOpen(b.tab, b.sort ? { sort: b.sort } : undefined); }}
              className="badge-tile group flex h-full flex-col items-center gap-1 px-0 pb-1.5 pt-1.5 text-center sm:gap-1.5 sm:px-1.5 sm:pb-2 sm:pt-2.5">
              {GRAPHIC[b.graphic]()}
              <span className="block text-[9.5px] font-semibold leading-tight text-bone group-hover:text-brand sm:text-[11.5px]">
                {b.kicker && <span className="block">{b.kicker}</span>}{b.kicker ? <span className="sr-only"> </span> : null}{b.label}
              </span>
              <span className="sr-only">: {b.tip}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
