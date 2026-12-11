// Public header: logo -> home, database navigation, global search, slogan strip.
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import logo from '../../assets/logo_2koveralls.png';
import GlobalSearch from './GlobalSearch';
import { PreviewBanner, WRAP } from './ui';
import { MODE_KEY, viewMode } from '../../lib/ref';

const API_URL = import.meta.env.VITE_API_URL;
export const PRIMARY_NAV = [
  { to: '/artists', label: 'Artists' },
  { to: '/albums', label: 'Albums' },
  { to: '/songs', label: 'Songs' },
  { to: '/labels', label: 'Labels' },
  { to: '/news', label: 'Articles' },
];

export default function SiteHeader() {
  const [menu, setMenu] = useState(false);
  const [previewAvailable, setPreviewAvailable] = useState(false);
  const { pathname } = useLocation();
  const hdr = useRef(null);
  // Real header height (banner + bar + open menu) for sticky children and anchor offsets.
  useEffect(() => {
    const el = hdr.current; if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--hdr', `${el.offsetHeight}px`));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => { setMenu(false); }, [pathname]);
  // Rehearsal review: is draft preview available on this API? (never in production)
  useEffect(() => {
    fetch(`${API_URL}/api/reference/home`).then((r) => r.json()).then((d) => setPreviewAvailable(Boolean(d?.preview))).catch(() => {});
  }, []);
  const mode = viewMode();
  const toggle = () => { try { localStorage.setItem(MODE_KEY, mode === 'published' ? 'preview' : 'published'); } catch { /* ignore */ } window.location.reload(); };
  const navCls = ({ isActive }) => `relative px-3 py-2 text-[13px] font-bold uppercase tracking-[0.12em] transition-colors ${isActive ? 'text-bone after:absolute after:inset-x-3 after:-bottom-[13px] after:h-[3px] after:bg-brand' : 'text-bone-dim hover:text-bone'}`;

  return (
    <header ref={hdr} className="sticky top-0 z-50 border-b-2 border-brand bg-ink/95 backdrop-blur supports-[backdrop-filter]:bg-ink/85">
      {previewAvailable && <PreviewBanner preview mode={mode} onToggle={toggle} />}
      <div className={`${WRAP} flex h-14 items-center gap-4 lg:gap-8`}>
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="2K Overalls home">
          <img src={logo} alt="" className="h-8 w-auto" width="32" height="32" />
          <span className="hidden font-display text-xl uppercase leading-none tracking-wide text-bone sm:block">2K Overalls</span>
        </Link>
        <nav className="hidden items-center lg:flex" aria-label="Database">
          {PRIMARY_NAV.map((l) => <NavLink key={l.to} to={l.to} className={navCls}>{l.label}</NavLink>)}
        </nav>
        <div className="ml-auto hidden w-full max-w-sm md:block"><GlobalSearch /></div>
        <button type="button" onClick={() => setMenu((m) => !m)} className="ml-auto p-2 text-bone lg:hidden md:ml-0" aria-label="Menu" aria-expanded={menu}>
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            {menu ? <path strokeLinecap="square" strokeWidth={2} d="M6 6l12 12M18 6L6 18" /> : <path strokeLinecap="square" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
      {menu && (
        <div className="border-t border-ink-line bg-ink lg:hidden">
          <div className={`${WRAP} space-y-3 py-4`}>
            <div className="md:hidden"><GlobalSearch onNavigate={() => setMenu(false)} /></div>
            <nav className="grid grid-cols-2 gap-px border border-ink-line bg-ink-line sm:grid-cols-5" aria-label="Database">
              {PRIMARY_NAV.map((l) => <NavLink key={l.to} to={l.to} className={({ isActive }) => `bg-ink px-3 py-3 text-sm font-bold uppercase tracking-wider ${isActive ? 'text-brand' : 'text-bone'}`}>{l.label}</NavLink>)}
            </nav>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-bone-dim">
              <Link to="/playlists" className="hover:text-bone">Playlists</Link>
              <Link to="/glossary" className="hover:text-bone">Glossary</Link>
              <Link to="/about" className="hover:text-bone">About</Link>
              <Link to="/contact" className="hover:text-bone">Contact</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
