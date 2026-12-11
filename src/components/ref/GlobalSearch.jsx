// Global database search: artists (incl. aliases), albums, songs, labels, plus
// articles and 2K Overall rating pages. Keyboard: arrows + Enter; Enter with no
// selection opens the full results page.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { refGet, releaseType, yearOf } from '../../lib/ref';
import { generateNewsUrl } from '../../utils/slugify';

export function flattenResults(r) {
  if (!r) return [];
  return [
    ...r.artists.map((a) => ({ group: 'Artists', key: `a${a.id}`, to: `/artists/${a.slug}`, title: a.name, sub: a.matched_alias && a.matched_alias.toLowerCase() !== a.name.toLowerCase() ? `a.k.a. ${a.matched_alias}` : 'Artist' })),
    ...r.releases.map((x) => ({ group: 'Albums & releases', key: `r${x.id}`, to: `/albums/${x.slug}`, title: x.title, sub: [x.artist, releaseType(x.release_type), yearOf(x.date)].filter(Boolean).join(' · ') })),
    ...r.songs.map((x) => ({ group: 'Songs', key: `s${x.id}`, to: `/songs/${x.slug}`, title: x.title, sub: [x.artist, yearOf(x.date)].filter(Boolean).join(' · ') })),
    ...r.labels.map((x) => ({ group: 'Labels', key: `l${x.id}`, to: `/labels/${x.slug}`, title: x.name, sub: 'Record label' })),
    ...(r.articles || []).map((x) => ({ group: 'Articles', key: `n${x.id}`, to: generateNewsUrl(x.id, x.title), title: x.title, sub: null })),
    ...(r.overalls || []).map((x) => ({ group: '2K Overall ratings', key: `o${x.id}`, to: `/overalls/${x.slug}`, title: x.title, sub: typeof x.overall === 'number' ? `${x.overall} OVR (rating)` : null })),
  ];
}

export default function GlobalSearch({ size = 'md', placeholder = 'Search artists, albums, songs, labels...', autoFocus = false, onNavigate }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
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
    if (t.length < 2) { setRes(null); return undefined; }
    const timer = setTimeout(() => {
      refGet(`/search?q=${encodeURIComponent(t)}`).then((r) => { setRes(r); setOpen(true); setHi(-1); }).catch(() => setRes(null));
    }, 180);
    return () => clearTimeout(timer);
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
  const big = size === 'lg';
  let lastGroup = null;
  return (
    <div ref={box} className="relative w-full" role="search">
      <label className="sr-only" htmlFor={`gs-${size}`}>Search the database</label>
      <div className="relative">
        <svg className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-bone-dim ${big ? 'left-4 h-5 w-5' : 'left-3 h-4 w-4'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="square" strokeWidth={2.2} d="M21 21l-5.2-5.2M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
        </svg>
        <input id={`gs-${size}`} type="search" value={q} autoFocus={autoFocus} autoComplete="off" spellCheck={false}
          onChange={(e) => setQ(e.target.value)} onFocus={() => res && setOpen(true)} onKeyDown={onKey}
          placeholder={placeholder} role="combobox" aria-expanded={open} aria-controls={`gs-list-${size}`}
          className={`w-full border bg-ink text-bone placeholder-bone-dim/70 focus:border-brand focus:outline-none ${big ? 'border-bone/25 py-4 pl-12 pr-4 text-base sm:text-lg' : 'border-ink-line py-2 pl-9 pr-3 text-sm'}`} />
      </div>
      {open && q.trim().length >= 2 && res && (
        <div id={`gs-list-${size}`} role="listbox" className="absolute left-0 right-0 top-full z-50 mt-1 max-h-[70vh] overflow-y-auto border border-ink-line bg-[#111] shadow-2xl shadow-black">
          {!items.length ? <p className="px-4 py-3 text-sm text-bone-dim">No public records match “{q.trim()}”.</p> : items.map((it, i) => {
            const head = it.group !== lastGroup; lastGroup = it.group;
            return (
              <div key={it.key}>
                {head && <p className="border-t border-ink-line px-3 pb-1 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-brand first:border-0">{it.group}</p>}
                <Link to={it.to} role="option" aria-selected={hi === i} onClick={() => { setOpen(false); setQ(''); onNavigate?.(); }}
                  className={`flex items-baseline justify-between gap-3 px-3 py-1.5 text-sm ${hi === i ? 'bg-brand/15 text-bone' : 'text-bone hover:bg-ink-raised'}`}>
                  <span className="truncate font-semibold">{it.title}</span>
                  {it.sub && <span className="shrink-0 truncate text-xs text-bone-dim">{it.sub}</span>}
                </Link>
              </div>
            );
          })}
          <Link to={`/search?q=${encodeURIComponent(q.trim())}`} onClick={() => { setOpen(false); onNavigate?.(); }}
            className="block border-t border-ink-line px-3 py-2 text-xs font-bold uppercase tracking-wider text-bone-dim hover:text-brand">All results for “{q.trim()}” →</Link>
        </div>
      )}
    </div>
  );
}
