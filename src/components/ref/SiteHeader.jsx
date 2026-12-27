// Public header: logo + wordmark, database navigation, global search (not on the homepage).
// Sticky; publishes its height as --hdr for the sidebar and anchor offsets.
import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import logo from '../../assets/2koveralls_logo_header.webp'; // cropped to the visible wordmark: same height as the icon
import icon from '../../assets/2ko_icon_web.webp';
import GlobalSearch from './GlobalSearch';
import { PRIMARY_NAV } from './siteNav';
// import GetFeaturedLink from './GetFeaturedLink'; // Get Featured is off until submissions have a working destination

export default function SiteHeader({ onMenu, menuOpen }) {
  const hdr = useRef(null);
  useEffect(() => {
    const el = hdr.current; if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--hdr', `${el.offsetHeight}px`));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // the homepage has its own large search: no second one in the header there
  const home = useLocation().pathname === '/';
  // Bold uppercase (Inter 800) with the wordmark's orange bar under the current page.
  const navCls = ({ isActive }) => `relative px-2.5 py-2 text-[13px] xl:px-3 xl:text-[13.5px] font-extrabold uppercase leading-none tracking-[0.08em] transition-colors 2xl:px-3.5
    after:absolute after:inset-x-2.5 xl:after:inset-x-3 after:-bottom-0.5 after:h-[4px] after:origin-left after:bg-brand after:transition-transform after:duration-200 2xl:after:inset-x-3.5
    ${isActive ? 'text-white after:scale-x-100' : 'text-white after:scale-x-0 hover:text-brand'}`;

  return (
    <header ref={hdr} className="sticky top-0 z-50 border-b-2 border-brand bg-ink bg-[linear-gradient(100deg,rgba(154,52,18,0.34)_0%,rgba(124,45,18,0.14)_45%,rgba(10,10,10,0)_75%,rgba(154,52,18,0.16)_100%)]">
      <div className="flex h-12 items-center gap-2 px-2 sm:h-14 sm:gap-3 sm:px-4 lg:gap-6 lg:px-5">
        <button type="button" onClick={onMenu} className="p-1.5 text-bone hover:text-brand sm:-ml-1 sm:p-2 lg:hidden" aria-label="Open navigation" aria-expanded={!!menuOpen} aria-controls="site-drawer">
          <Menu className="h-5 w-5" strokeWidth={2} aria-hidden />
        </button>
        <Link to="/" className="flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="2K Overalls home">
          <img src={icon} alt="" className="h-7 w-auto sm:h-9" width="31" height="36" />
          <img src={logo} alt="2K Overalls" className="h-7 w-auto sm:h-9" width="185" height="36" />
        </Link>
        <nav className="hidden items-center lg:flex" aria-label="Main">
          {PRIMARY_NAV.map((l) => <NavLink key={l.to} to={l.to} className={navCls}>{l.label}</NavLink>)}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3 lg:gap-4">
          {!home && <div className="hidden w-[clamp(200px,24vw,340px)] md:block"><GlobalSearch /></div>}
        </div>
      </div>
    </header>
  );
}
