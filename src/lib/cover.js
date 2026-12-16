// Release artwork: cover_url is the ONE canonical URL (the 600 px "standard" WebP). Artwork
// stored by the Archivist (releases/<id>/cover-<hash>.webp) has two siblings with the same
// name: -thumb (250 px) and -large (up to 1200 px). Any other URL (set by hand) is used as is.
const CANON = /\/releases\/\d+\/cover-[0-9a-f]{16}\.webp$/;

/** variant: 'thumb' | 'standard' | 'large' */
export function coverVariant(url, variant = 'standard') {
  if (!url || variant === 'standard' || !CANON.test(url)) return url || null;
  return url.replace(/\.webp$/, `-${variant}.webp`);
}

/** srcSet for a canonical cover (standard 600w + large 1200w); null for other URLs. */
export const coverSrcSet = (url) => (url && CANON.test(url) ? `${url} 600w, ${coverVariant(url, 'large')} 1200w` : null);
