// Global database search: artists (incl. aliases), albums, songs, labels, plus
// articles and 2K Overall rating pages. Keyboard: arrows + Enter; Enter with no
// selection opens the full results page. size="hero" is the homepage search
// (a full-width charcoal bar with an orange Search button).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { refGet, releaseType, yearOf } from '../../lib/ref';
import { coverVariant } from '../../lib/cover';
import { generateNewsUrl } from '../../utils/slugify';

export function flattenResults(r) {
  if (!r) return [];
  return [
    ...r.artists.map((a) => ({ group: 'Artists', kind: 'artist', img: a.image_url || null, key: `a${a.id}`, to: `/artists/${a.slug}`, title: a.name, sub: a.matched_alias && a.matched_alias.toLowerCase() !== a.name.toLowerCase() ? `a.k.a. ${a.matched_alias}` : 'Artist' })),
    ...r.releases.map((x) => ({ group: 'Albums & releases', kind: 'release', img: coverVariant(x.cover_url, 'thumb'), key: `r${x.id}`, to: `/albums/${x.slug}`, title: x.title, sub: [x.artist, releaseType(x.release_type), yearOf(x.date)].filter(Boolean).join(' · ') })),
    ...r.songs.map((x) => ({ group: 'Songs', kind: 'song', img: coverVariant(x.cover_url, 'thumb'), key: `s${x.id}`, to: `/songs/${x.slug}`, title: x.title, sub: [x.artist, yearOf(x.date)].filter(Boolean).join(' · ') })),
    ...r.labels.map((x) => ({ group: 'Labels', kind: 'label', key: `l${x.id}`, to: `/labels/${x.slug}`, title: x.name, sub: 'Record label' })),
    ...(r.articles || []).map((x) => ({ group: 'Articles', kind: 'article', img: x.thumbnail_url || x.image_url || null, key: `n${x.id}`, to: generateNewsUrl(x.id, x.title), title: x.title, sub: null })),
    ...(r.overalls || []).map((x) => ({ group: '2K Overall ratings', kind: 'overall', key: `o${x.id}`, to: `/overalls/${x.slug}`, title: x.title, sub: typeof x.overall === 'number' ? `${x.overall} OVR (rating)` : null })),
  ];
}

const GLYPH = { song: '♪', label: '◎', overall: 'OVR', artist: '', release: '', article: '' };
function ResultThumb({ it }) {
  const [broken, setBroken] = useState(false);
  const shape = it.kind === 'artist' ? 'rounded-full' : 'rounded-[3px]';
  if (it.img && !broken) {
    return <img src={it.img} alt="" loading="lazy" decoding="async" width="32" height="32" onError={() => setBroken(true)}
      className={`h-8 w-8 shrink-0 bg-ink-raised object-cover ${shape}`} />;
  }
  return <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center bg-ink-raised text-[10px] font-bold text-bone-dim ${shape}`}>{GLYPH[it.kind] || ''}</span>;
}

/** The homepage search's border: a static thin white outline (CSS) plus a bright comet -- a
 *  head and a fading trail of dots -- travelling the pill's perimeter at constant speed.
 *  Every dot moves with a transform-only Web Animation (translate to the end cap's centre,
 *  rotate, push out by the radius), so the browser runs it on the compositor: no layout,
 *  no repaint, ~0 main-thread work per frame. */
const CYCLE_MS = 6000;
const TRAIL = 24; // dots behind the head (2 px apart: they blend into one streak)
function SearchGlow() {
  const root = useRef(null);
  useLayoutEffect(() => {
    const wrap = root.current; const pill = wrap?.parentElement;
    if (!pill || typeof wrap.animate !== 'function') return undefined;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let anims = [];
    const stop = () => { anims.forEach((a) => a.cancel()); anims = []; };
    const start = () => {
      stop();
      const w = pill.offsetWidth; const h = pill.offsetHeight;
      if (!w || !h || still?.matches) return;
      const r = h / 2 - 1; const cy = h / 2; const xl = h / 2; const xr = w - h / 2; // r: the centre of the 2 px border
      const L = xr - xl; const arc = Math.PI * r; const P = 2 * L + 2 * arc;
      const at = (x, a) => `translate(${x}px, ${cy}px) rotate(${a}deg) translateX(${r}px)`;
      const frames = [
        { offset: 0, transform: at(xl, -90) }, { offset: L / P, transform: at(xr, -90) },
        { offset: (L + arc) / P, transform: at(xr, 90) }, { offset: (2 * L + arc) / P, transform: at(xl, 90) },
        { offset: 1, transform: at(xl, 270) },
      ];
      const gap = CYCLE_MS * (2 / P); // 2 px between trail dots
      anims = [...wrap.children].map((dot, i) => dot.animate(frames, { duration: CYCLE_MS, iterations: Infinity, easing: 'linear', delay: -CYCLE_MS + i * gap }));
    };
    start();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(start) : null; ro?.observe(pill);
    still?.addEventListener?.('change', start);
    return () => { stop(); ro?.disconnect(); still?.removeEventListener?.('change', start); };
  }, []);
  return (
    <span ref={root} className="hs-orbit" aria-hidden>
      <i className="hs-dot hs-head" />
      {Array.from({ length: TRAIL }, (_, i) => <i key={i} className="hs-dot" style={{ '--k': (i + 1) / (TRAIL + 1) }} />)}
    </span>
  );
}

export default function GlobalSearch({ size = 'md', placeholder = 'Search artists, albums, songs, labels...', autoFocus = false, onNavigate }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const box = useRef(null);
  const nav = useNavigate();

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) { setRes(null); setLoading(false); setFailed(false); return undefined; }
    let live = true;
    setLoading(true);
    const timer = setTimeout(() => {
      refGet(`/search?q=${encodeURIComponent(t)}`).then((r) => { if (live) { setRes(r); setFailed(false); setOpen(true); setHi(-1); } })
        .catch(() => { if (live) { setRes(null); setFailed(true); } }).finally(() => live && setLoading(false));
    }, 180);
    return () => { live = false; clearTimeout(timer); };
  }, [q]);

  const items = flattenResults(res);
  const go = (to) => { setOpen(false); setQ(''); onNavigate?.(); nav(to); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, -1)); }
    else if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (hi >= 0 && items[hi]) go(items[hi].to);
      else if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`);
    }
  };
  // keep the highlighted option in view while arrowing through a long list
  useEffect(() => { if (hi >= 0) document.getElementById(`gs-opt-${size}-${hi}`)?.scrollIntoView({ block: 'nearest' }); }, [hi, size]);

  const hero = size === 'hero';
  const big = size === 'lg';
  const showList = open && q.trim().length >= 2 && (res || loading || failed);
  const spinner = loading && <span className={`absolute top-1/2 -translate-y-1/2 animate-spin rounded-full border-2 ${hero ? 'border-white/15 border-t-white/70 right-[104px] h-4 w-4 sm:right-[140px]' : 'right-3 h-3.5 w-3.5'}`} aria-hidden />;
  let lastGroup = null;
  return (
    <div ref={box} className={`relative w-full ${hero ? 'theme-dark' : ''}`} role="search">
      <label className="sr-only" htmlFor={`gs-${size}`}>Search the database</label>
      <div className={hero ? 'relative flex h-11 border border-black bg-[#181818] sm:h-14' : 'relative'}>

        <svg className={`pointer-events-none absolute top-1/2 z-[1] -translate-y-1/2 ${hero ? 'left-4 h-4 w-4 text-white/60 sm:left-5 sm:h-5 sm:w-5' : `text-bone-dim ${big ? 'left-4 h-5 w-5' : 'left-3 h-4 w-4'}`}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap={hero ? 'round' : 'square'} strokeWidth={2.2} d="M21 21l-5.2-5.2M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
        </svg>
        <input id={`gs-${size}`} type="search" value={q} autoFocus={autoFocus} autoComplete="off" spellCheck={false}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => res && setOpen(true)} onKeyDown={onKey}
          placeholder={placeholder} role="combobox" aria-expanded={!!showList} aria-controls={`gs-list-${size}`} aria-autocomplete="list"
          aria-activedescendant={hi >= 0 ? `gs-opt-${size}-${hi}` : undefined}
          className={hero
            ? 'relative h-full min-w-0 flex-1 text-ellipsis border-0 bg-transparent pl-11 pr-9 sm:pl-14 text-[15px] sm:pr-10 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand sm:text-base [&::-webkit-search-cancel-button]:hidden'
            : `w-full border bg-ink text-bone placeholder-bone-dim/70 focus:border-brand focus:outline-none ${big ? 'border-bone/25 py-4 pl-12 pr-4 text-base sm:text-lg' : 'border-ink-line py-2 pl-9 pr-3 text-sm'}`} />
        {spinner}
        {hero && (
          <button type="button" onClick={() => (q.trim() ? go(`/search?q=${encodeURIComponent(q.trim())}`) : document.getElementById(`gs-${size}`)?.focus())}
            className="flex w-[92px] shrink-0 items-center justify-center gap-2 bg-brand text-[13px] font-extrabold uppercase tracking-[0.08em] text-black transition-colors hover:bg-[#ff8a2e] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-black sm:w-[128px] sm:text-[14px]">
            <svg className="hidden h-4 w-4 sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="square" strokeWidth={2.6} d="M21 21l-5.2-5.2M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" /></svg>Search
          </button>
        )}
      </div>
      {showList && (
        <div id={`gs-list-${size}`} role="listbox" aria-busy={loading}
          className={`absolute left-0 right-0 top-full z-40 overflow-y-auto bg-ink-soft shadow-xl shadow-black/30 ${hero ? 'mt-1 max-h-[min(70vh,560px)] border border-bone/15 py-1.5' : 'mt-1 max-h-[70vh] border border-ink-line'}`}>
          {!res ? <p className="px-4 py-3 text-sm text-bone-dim">{loading ? 'Searching…' : 'Search is unavailable right now. Try again.'}</p>
            : !items.length ? <p className="px-4 py-3 text-sm text-bone-dim">No public records match “{q.trim()}”.</p> : items.map((it, i) => {
              const head = it.group !== lastGroup; lastGroup = it.group;
              return (
                <div key={it.key}>
                  {head && <p className={`border-t border-ink-line pb-1 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-brand first:border-0 ${hero ? 'px-4' : 'px-3'}`}>{it.group}</p>}
                  <Link id={`gs-opt-${size}-${i}`} to={it.to} role="option" aria-selected={hi === i} onMouseEnter={() => setHi(i)} onClick={() => { setOpen(false); setQ(''); onNavigate?.(); }}
                    className={`flex items-center gap-3 border-l-2 py-1.5 text-sm ${hero ? 'px-3.5' : 'px-2.5'} ${hi === i ? 'border-brand bg-brand/[0.13] text-bone' : 'border-transparent text-bone hover:bg-ink-raised'}`}>
                    <ResultThumb it={it} />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate font-semibold ${hi === i ? 'text-brand' : ''}`}>{it.title}</span>
                      {it.sub && <span className="block truncate text-xs text-bone-dim">{it.sub}</span>}
                    </span>
                  </Link>
                </div>
              );
            })}
          {res && (
            <Link to={`/search?q=${encodeURIComponent(q.trim())}`} onClick={() => { setOpen(false); onNavigate?.(); }}
              className={`block border-t border-ink-line py-2 text-xs font-bold uppercase tracking-wider text-bone-dim hover:text-brand ${hero ? 'px-4' : 'px-3'}`}>All results for “{q.trim()}” →</Link>
          )}
        </div>
      )}
    </div>
  );
}
