// Public header: logo + wordmark, database navigation, global search (not on the homepage).
// Sticky; publishes its height as --hdr for the sidebar and anchor offsets.
import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import logo from '../../assets/2koveralls_logo_header.webp'; // cropped to the visible wordmark: same height as the icon
import icon from '../../assets/2ko_icon_web.webp';
import GlobalSearch from './GlobalSearch';
import { PRIMARY_NAV } from './siteNav';

export default function SiteHeader({ onMenu, menuOpen }) {
  const hdr = useRef(null);
  useEffect(() => {
    const el = hdr.current; if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--hdr', `${el.offsetHeight}px`));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // the homepage has its own large search: no second one in the header there
  const home = useLocation().pathname === '/';
  const navCls = ({ isActive }) => `relative px-2.5 py-2 text-[14px] font-semibold transition-colors 2xl:px-3 ${isActive ? 'text-bone after:absolute after:inset-x-2.5 after:-bottom-[11px] after:h-[2px] after:bg-brand' : 'text-bone/70 hover:text-bone'}`;

  return (
    <header ref={hdr} className="sticky top-0 z-50 border-b border-brand bg-ink/95 backdrop-blur supports-[backdrop-filter]:bg-ink/85">
      <div className="flex h-14 items-center gap-3 px-3 sm:px-4 lg:gap-6 lg:px-5">
        <button type="button" onClick={onMenu} className="-ml-1 p-2 text-bone hover:text-brand lg:hidden" aria-label="Open navigation" aria-expanded={!!menuOpen} aria-controls="site-drawer">
          <Menu className="h-5 w-5" strokeWidth={2} aria-hidden />
        </button>
        <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="2K Overalls home">
          <img src={icon} alt="" className="h-9 w-auto" width="31" height="36" />
          <img src={logo} alt="2K Overalls" className="h-9 w-auto" width="185" height="36" />
        </Link>
        <nav className="hidden items-center lg:flex" aria-label="Main">
          {PRIMARY_NAV.map((l) => <NavLink key={l.to} to={l.to} className={navCls}>{l.label}</NavLink>)}
        </nav>
        {!home && <div className="ml-auto hidden w-full max-w-[380px] md:block"><GlobalSearch /></div>}
      </div>
    </header>
  );
}
