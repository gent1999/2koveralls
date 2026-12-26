// Public navigation: the header links and the Wikipedia-style sidebar.
// Only working destinations are listed here. Planned ones (Chart History,
// Certifications, Trends, Reviews, Interviews, Submit a Correction) are in
// the Server2K BACKLOG.md and get added once their pages exist.
import {
  BookOpen, Building2, Disc3, FlaskConical, House, Info, ListMusic, Music, Newspaper, TrendingUp, Users, Library,
} from 'lucide-react';

// Trends = news coverage (/trends, also the older /news list); Articles = 2K Overalls
// features, interviews and reviews (/articles). Story pages stay at /news/:id.
export const PRIMARY_NAV = [
  { to: '/trends', label: 'Trends' },
  { to: '/articles', label: 'Articles' },
  { to: '/artists', label: 'Artists' },
  { to: '/albums', label: 'Albums' },
  { to: '/songs', label: 'Songs' },
  { to: '/labels', label: 'Labels' },
];

// `match` decides the active item: a path prefix list, or exact for Home.
export const SIDEBAR = [
  {
    title: 'Publication',
    items: [
      { to: '/trends', label: 'Trends', icon: TrendingUp, match: ['/trends'] },
      { to: '/articles', label: 'Articles', icon: Newspaper, match: ['/articles', '/article'] },
      { to: '/playlists', label: 'Playlists', icon: ListMusic },
    ],
  },
  {
    title: 'Database',
    items: [
      { to: '/', label: 'Home', icon: House, exact: true },
      { to: '/artists', label: 'Artists', icon: Users },
      { to: '/albums', label: 'Albums', icon: Disc3 },
      { to: '/songs', label: 'Songs', icon: Music },
      { to: '/labels', label: 'Record Labels', icon: Building2 },
    ],
  },
  {
    title: 'Reference',
    items: [
      { to: '/about', label: 'About 2K Overalls', icon: Info },
      { to: '/glossary', label: 'Statistical Glossary', icon: BookOpen },
      { to: '/methodology', label: 'Methodology', icon: FlaskConical, notHash: '#data-sources' },
      { to: '/methodology#data-sources', label: 'Data Sources', icon: Library, hash: '#data-sources' },
    ],
  },
];

export function isActive(item, { pathname, hash }) {
  const [path] = item.to.split('#');
  if (item.hash) return pathname === path && hash === item.hash;
  if (item.notHash && hash === item.notHash) return false;
  if (item.exact) return pathname === path;
  return (item.match || [path]).some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
