// Public header: logo + wordmark, database navigation, global search (not on the homepage).
// Sticky; publishes its height as --hdr for the sidebar and anchor offsets.
import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import logo from '../../assets/2koveralls_logo_header.webp'; // cropped to the visible wordmark: same height as the icon
import icon from '../../assets/2ko_icon_web.webp';
import GlobalSearch from './GlobalSearch';
import { PRIMARY_NAV } from './siteNav';
// import GetFeaturedLink from './GetFeaturedLink'; // Get Featured is off until submissions have a working destination

// Submit Music: black block, SUBMIT white + MUSIC orange, same type as the nav links.
function SubmitMusicButton({ className = '' }) {
  return (
    <NavLink to="/submit-music" aria-label="Submit music"
      className={({ isActive }) => `inline-flex shrink-0 items-center gap-[0.35em] rounded-[2px] bg-black font-extrabold uppercase leading-none tracking-[0.08em] text-white transition-colors hover:bg-[#1f1f1f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${isActive ? 'ring-2 ring-black ring-offset-2 ring-offset-[#F57818]' : ''} ${className}`}>
      <span>Submit</span><span className="text-[#F57818]">Music</span>
    </NavLink>
  );
}

export default function SiteHeader({ onMenu, menuOpen }) {
  const hdr = useRef(null);
  useEffect(() => {
    const el = hdr.current; if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--hdr', `${el.offsetHeight}px`));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // the homepage has its own large search: no second one in the header there
  const home = useLocation().pathname === '/';
  // Bold uppercase (Inter 800), black on the orange bar; a black rule under the current page.
  const navCls = ({ isActive }) => `relative px-2.5 py-2 text-[13px] xl:px-3 xl:text-[13.5px] font-extrabold uppercase leading-none tracking-[0.08em] text-black transition-colors 2xl:px-3.5
    after:absolute after:inset-x-2.5 xl:after:inset-x-3 after:-bottom-0.5 after:h-[3px] after:origin-left after:bg-black after:transition-transform after:duration-200 2xl:after:inset-x-3.5
    ${isActive ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'}`;

  return (
    <header ref={hdr} className="sticky top-0 z-50 border-b border-black/15 bg-[#F57818]">
      <div className="flex h-12 items-center gap-2 px-2 sm:h-14 sm:gap-3 sm:px-4 lg:gap-6 lg:px-5">
        <button type="button" onClick={onMenu} className="p-1.5 text-black hover:text-black/70 sm:-ml-1 sm:p-2 lg:hidden" aria-label="Open navigation" aria-expanded={!!menuOpen} aria-controls="site-drawer">
          <Menu className="h-5 w-5" strokeWidth={2} aria-hidden />
        </button>
        <Link to="/" className="flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="2K Overalls home">
          <img src={icon} alt="" className="h-7 w-auto sm:h-9" width="31" height="36" />
          <img src={logo} alt="2K Overalls" className="h-7 w-auto sm:h-9" width="185" height="36" />
        </Link>
        <nav className="hidden items-center lg:flex" aria-label="Main">
          {PRIMARY_NAV.map((l) => <NavLink key={l.to} to={l.to} className={navCls}>{l.label}</NavLink>)}
          <SubmitMusicButton className="ml-2 px-3 py-2 text-[13px] xl:ml-3 xl:text-[13.5px]" />
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3 lg:gap-4">
          {!home && <div className="theme-dark hidden w-[clamp(200px,24vw,340px)] md:block lg:hidden min-[1180px]:block"><GlobalSearch /></div>}
          {/* 1024-1179px: the full nav + Submit Music leave no room for the search box; a search icon instead */}
          {!home && (
            <Link to="/search" aria-label="Search" className="hidden h-9 w-9 items-center justify-center rounded-[2px] bg-black text-white hover:bg-[#1f1f1f] lg:flex min-[1180px]:hidden">
              <Search className="h-4 w-4" strokeWidth={2.4} aria-hidden />
            </Link>
          )}
          {/* below lg the nav lives in the drawer; Submit Music stays in the bar */}
          <SubmitMusicButton className="px-2.5 py-2 text-[11.5px] sm:px-3 sm:text-[12.5px] lg:hidden" />
        </div>
      </div>
    </header>
  );
}
