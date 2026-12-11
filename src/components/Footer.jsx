import { Link } from 'react-router-dom';
import logo from '../assets/logo_2koveralls.png';

const COLUMNS = [
  { title: 'Database', links: [
    { to: '/artists', label: 'Artists' }, { to: '/albums', label: 'Albums' }, { to: '/songs', label: 'Songs' }, { to: '/labels', label: 'Labels' },
  ] },
  { title: 'Reference', links: [
    { to: '/glossary', label: 'Statistical glossary' }, { to: '/methodology', label: 'Data sources & methodology' }, { to: '/overalls', label: '2K Overall ratings' },
  ] },
  { title: '2K Overalls', links: [
    { to: '/news', label: 'Articles' }, { to: '/playlists', label: 'Playlists' }, { to: '/about', label: 'About' }, { to: '/contact', label: 'Contact' }, { to: '/submit-music', label: 'Submit music' },
  ] },
  { title: 'Legal', links: [
    { to: '/privacy', label: 'Privacy policy' }, { to: '/terms', label: 'Terms of use' }, { to: '/dmca', label: 'DMCA' },
  ] },
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t-2 border-brand bg-[#070707]">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_3fr]">
          <div>
            <Link to="/" className="flex items-center gap-2.5" aria-label="2K Overalls home">
              <img src={logo} alt="" className="h-9 w-auto" width="36" height="36" loading="lazy" />
              <span className="font-display text-2xl uppercase leading-none text-bone">2K Overalls</span>
            </Link>
            <p className="mt-4 font-display text-3xl uppercase leading-none text-brand">Rap has stats now.</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-bone-dim">
              The hip-hop reference database: career statistics, discographies, chart history, certifications and awards — researched and sourced.
            </p>
            <a href="https://www.instagram.com/2koveralls" target="_blank" rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-bone-dim hover:text-brand">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.2.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 100 12.4 6.2 6.2 0 000-12.4zM12 16a4 4 0 110-8 4 4 0 010 8zm6.4-11.8a1.4 1.4 0 100 2.9 1.4 1.4 0 000-2.9z" /></svg>
              @2koveralls
            </a>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {COLUMNS.map((c) => (
              <div key={c.title}>
                <p className="border-b border-ink-line pb-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-bone-dim">{c.title}</p>
                <ul className="mt-3 space-y-2">
                  {c.links.map((l) => <li key={l.to}><Link to={l.to} className="text-sm text-bone/85 hover:text-brand">{l.label}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-ink-line pt-4 text-xs text-bone-dim sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} 2K Overalls. Statistics are researched from cited sources; 2K Overall ratings are editorial opinion.</p>
          <a href="https://pluggpress.com" target="_blank" rel="noopener noreferrer" className="font-bold uppercase tracking-[0.14em] hover:text-brand">A PluggPress property</a>
        </div>
      </div>
    </footer>
  );
}
