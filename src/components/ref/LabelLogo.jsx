// Label & collective logos: the artist header strip and the logo beside an
// organization's name in tables. Kept apart from the achievement badges
// (ArtistBadges): a logo says who an artist works with, not what they achieved.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { labelLogo, orderAffiliations } from '../../lib/labelLogos';

// Every logo gets the same visual area (size × size) whatever its shape, keeping
// its own aspect ratio: wide marks get shorter, tall marks taller (up to `tall`× the
// size) and narrower, so a wordmark and an emblem read as the same weight.
function box(size, ratio, tall) {
  if (!ratio) return { width: size, height: size };
  let h = Math.min(size * tall, size / Math.sqrt(ratio));
  let w = h * ratio;
  if (w > size * 2.4) { w = size * 2.4; h = w / ratio; }
  return { width: Math.round(w), height: Math.round(h) };
}

export function LabelLogo({ l, size = 40, tall = 1.5, link = true, className = '' }) {
  const url = labelLogo(l);
  const [ratio, setRatio] = useState(null);
  if (!url) return null;
  const seen = (img) => { if (img?.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight); };
  const img = (
    <img src={url} alt={`${l.name} logo`} {...box(size, ratio, tall)} decoding="async"
      ref={(el) => { if (el?.complete && !ratio) seen(el); }} onLoad={(e) => seen(e.currentTarget)}
      className="block shrink-0 object-contain" />
  );
  if (!link || !l.slug) return <span className={`inline-flex shrink-0 items-center ${className}`} title={l.name}>{img}</span>;
  return (
    <Link to={`/labels/${l.slug}`} title={l.name} aria-label={`${l.name} label profile`}
      className={`inline-flex shrink-0 items-center opacity-90 transition hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${className}`}>
      {img}
    </Link>
  );
}

/** Logos of an artist's current affiliations (only those with a logo), distinctive ones first. */
export function AffiliationLogos({ list, size = 40, className = '' }) {
  const shown = orderAffiliations((list || []).filter((l) => labelLogo(l)));
  if (!shown.length) return null;
  return (
    <div className={`flex flex-wrap items-center gap-4 ${className}`} aria-label="Current labels and collectives">
      {shown.map((l) => <LabelLogo key={l.label_id} l={l} size={size} />)}
    </div>
  );
}

/** A table cell: the logo (in a fixed slot, so names line up) and the linked name. */
export function OrgName({ l, slot = true, className = 'font-semibold text-bone hover:text-brand hover:underline' }) {
  const has = !!labelLogo(l);
  return (
    <span className="flex items-center gap-2.5">
      {(slot || has) && <span className="flex h-7 w-8 shrink-0 items-center justify-center">{has && <LabelLogo l={l} size={22} tall={1.25} link={false} />}</span>}
      <Link to={`/labels/${l.slug}`} className={className}>{l.name}</Link>
    </span>
  );
}

export const anyLogo = (rows) => (rows || []).some((r) => labelLogo(r));
