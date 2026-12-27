// Public site shell: sticky header, Wikipedia-style sidebar (collapsible to an
// icon rail from 1024px, remembered in localStorage; a drawer below 1024px),
// a flexible content area and the footer. Not used by /admin.
import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import SiteHeader from './SiteHeader';
import GlobalSearch from './GlobalSearch';
import Footer from '../Footer';
import logo from '../../assets/2koveralls_logo_web.webp';
import { SIDEBAR, isActive } from './siteNav';

const PREF = '2k.sidebar';
// The visitor's choice wins; without one, the sidebar starts as an icon rail
// on smaller desktops (below 1440px) and expanded on larger screens.
const readPref = () => {
  let v = null;
  try { v = localStorage.getItem(PREF); } catch { /* private mode */ }
  if (v === 'collapsed' || v === 'expanded') return v === 'collapsed';
  return typeof window !== 'undefined' && window.innerWidth < 1440;
};

export default function PublicLayout({ children }) {
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState(readPref);
  // The drawer belongs to the page it was opened on, so navigating closes it.
  const [drawerAt, setDrawerAt] = useState(null);
  const drawer = drawerAt === loc.key;
  const setDrawer = (open) => setDrawerAt(open ? loc.key : null);

  const toggle = () => setCollapsed((c) => {
    try { localStorage.setItem(PREF, c ? 'expanded' : 'collapsed'); } catch { /* private mode */ }
    return !c;
  });

  // Light paper theme for every public page (index.html sets it before the first
  // paint; this keeps it right after client-side navigation from /admin and back).
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add('theme-paper');
    return () => html.classList.remove('theme-paper');
  }, []);

  // New page: go to the anchor, or to the top.
  useEffect(() => {
    if (loc.hash) {
      const id = decodeURIComponent(loc.hash.slice(1));
      const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 60);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [loc.pathname, loc.hash]);

  // Drawer: Escape closes it; the page behind does not scroll.
  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDrawerAt(null);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [drawer]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:bg-brand focus:px-3 focus:py-2 focus:text-ink">Skip to content</a>
      <SiteHeader onMenu={() => setDrawer(true)} menuOpen={drawer} />
      <div className="flex">
        <aside aria-label="Site" style={{ top: 'var(--hdr, 57px)', height: 'calc(100vh - var(--hdr, 57px))' }}
          className={`theme-dark sticky hidden shrink-0 overflow-y-auto overflow-x-hidden border-r border-black bg-[#181818] [scrollbar-width:thin] lg:block ${collapsed ? 'w-14' : 'w-[220px]'}`}>
          <div className={`flex border-b border-white/10 ${collapsed ? 'justify-center py-2' : 'justify-end px-2 py-1.5'}`}>
            <button type="button" onClick={toggle} className="flex items-center gap-1.5 p-1.5 text-[12px] font-medium text-white/70 hover:text-brand"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden /> : <><span>Hide</span><PanelLeftClose className="h-4 w-4" aria-hidden /></>}
            </button>
          </div>
          <SideNav compact={collapsed} loc={loc} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <main id="main" className="min-w-0 flex-1">{children}</main>
          <Footer />
        </div>
      </div>

      {/* below 1024px: navigation drawer */}
      <div className={`fixed inset-0 z-[60] lg:hidden ${drawer ? '' : 'pointer-events-none'}`} aria-hidden={!drawer}>
        <div className={`absolute inset-0 bg-black/70 transition-opacity ${drawer ? 'opacity-100' : 'opacity-0'}`} onClick={() => setDrawer(false)} />
        <div id="site-drawer" role="dialog" aria-modal="true" aria-label="Navigation" inert={!drawer}
          className={`absolute inset-y-0 left-0 flex w-[290px] max-w-[85vw] theme-dark flex-col border-r border-black bg-[#181818] transition-transform duration-200 ${drawer ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-black/15 bg-[#F57818] px-4">
            <Link to="/" aria-label="2K Overalls home"><img src={logo} alt="2K Overalls" className="h-11 w-auto" width="132" height="44" /></Link>
            <button type="button" onClick={() => setDrawer(false)} className="-mr-2 p-2 text-black hover:text-black/70" aria-label="Close navigation"><X className="h-5 w-5" aria-hidden /></button>
          </div>
          <div className="border-b border-white/10 p-3"><GlobalSearch size="drawer" onNavigate={() => setDrawer(false)} /></div>
          <div className="flex-1 overflow-y-auto"><SideNav loc={loc} /></div>
        </div>
      </div>
    </>
  );
}

function SideNav({ compact = false, loc }) {
  return (
    <nav aria-label="Sections" className="pb-6">
      {SIDEBAR.map((g, gi) => (
        <div key={g.title} className={`${gi ? 'border-t border-white/10' : ''} ${compact ? 'py-2' : 'px-2 pb-3 pt-3'}`}>
          {!compact && <p className="mb-1 px-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-brand">{g.title}</p>}
          <ul className="space-y-px">
            {g.items.map((it) => {
              const on = isActive(it, loc);
              const Icon = it.icon;
              return (
                <li key={it.to}>
                  <Link to={it.to} aria-current={on ? 'page' : undefined} title={compact ? it.label : undefined}
                    className={`flex items-center gap-2.5 text-[14px] font-medium transition-colors ${compact ? 'justify-center py-2' : 'px-2.5 py-[7px]'} ${on ? 'bg-brand text-white' : 'text-white hover:bg-white/[0.06] hover:text-brand'}`}>
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden />
                    {compact ? <span className="sr-only">{it.label}</span> : <span className="truncate">{it.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
