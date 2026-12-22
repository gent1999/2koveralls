// Crawler HTML for the reference database pages (/artists, /albums, /songs,
// /labels and their :slug pages). Shared by the thin handlers in api/artists,
// api/albums, api/songs, api/labels and api/reference-index.js.
//
// Crawlers only: nginx (or middleware.js) sends crawler user agents here. The
// data comes from the PUBLIC reference API (/api/reference, strict mode:
// published sections, verified records); there is no preview here.
const SITE = 'https://2koveralls.com';
const API = () => process.env.VITE_API_URL || 'https://api.2koveralls.com';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const date = (d, p) => {
  if (!d) return '';
  const [y, m, day] = String(d).slice(0, 10).split('-').map(Number);
  if (p === 'year') return String(y);
  if (p === 'month') return `${MONTHS[m - 1]} ${y}`;
  return `${MONTHS[m - 1]} ${day}, ${y}`;
};
const TYPE = { studio_album: 'Album', mixtape: 'Mixtape', ep: 'EP', single: 'Single', compilation: 'Compilation', live: 'Live album', soundtrack: 'Soundtrack', other: 'Release' };
const n = (v) => (v === null || v === undefined ? '—' : Number(v).toLocaleString('en-US'));
const cert = (c) => (c.level === 'gold' ? 'Gold' : c.level === 'diamond' ? 'Diamond' : !c.multiplier || c.multiplier === 1 ? 'Platinum' : `${c.multiplier}× Platinum`);
const artistLink = (a) => (a.slug ? `<a href="/artists/${esc(a.slug)}">${esc(a.name)}</a>` : esc(a.name));
const workLink = (w) => (w?.slug ? `<a href="/${w.type === 'song' ? 'songs' : 'albums'}/${esc(w.slug)}">${esc(w.title)}</a>` : esc(w?.title || ''));
const names = (list) => (list || []).map(artistLink).join(', ');

function page({ path, title, description, image, type = 'website', jsonLd = [], crumbs = [], body, noindex = false }) {
  const url = `${SITE}${path}`;
  const full = `${title} | 2K Overalls`;
  const img = image || `${SITE}/2koveralls-banner-20261222.jpg`;
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], ...(c[1] ? { item: `${SITE}${c[1]}` } : {}) })) };
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(full)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(url)}">${noindex ? '\n  <meta name="robots" content="noindex">' : ''}
  <meta property="og:type" content="${esc(type)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:title" content="${esc(full)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${esc(img)}">
  <meta property="og:site_name" content="2K Overalls">
  <meta name="twitter:card" content="${image ? 'summary' : 'summary_large_image'}">
  <meta name="twitter:title" content="${esc(full)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(img)}">
  ${[...jsonLd, ...(crumbs.length ? [bc] : [])].map((o) => `<script type="application/ld+json">${ld(o)}</script>`).join('\n  ')}
</head>
<body>
  <header><a href="/">2K Overalls</a> · Hip Hop Database &amp; Publication. <nav><a href="/artists">Artists</a> · <a href="/albums">Albums</a> · <a href="/songs">Songs</a> · <a href="/labels">Labels</a> · <a href="/news">Articles</a></nav></header>
  ${crumbs.length ? `<nav aria-label="Breadcrumb">${crumbs.map((c) => (c[1] ? `<a href="${esc(c[1])}">${esc(c[0])}</a>` : esc(c[0]))).join(' / ')}</nav>` : ''}
  <main>
${body}
  </main>
  <footer><a href="/glossary">Statistical glossary</a> · <a href="/methodology">Data sources &amp; methodology</a> · <a href="/about">About</a> · <a href="/contact">Contact</a></footer>
</body>
</html>`;
}

const table = (head, rows) => (rows.length ? `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '');
const section = (title, inner) => (inner ? `<section><h2>${esc(title)}</h2>${inner}</section>` : '');

function notFound(res, what) {
  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Cache-Control', 'public, s-maxage=300');
  return res.status(404).send(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${esc(what)} not found | 2K Overalls</title><meta name="robots" content="noindex"></head><body><h1>${esc(what)} not found</h1><p><a href="/">2K Overalls</a></p></body></html>`);
}
function send(res, html) {
  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  return res.status(200).send(html);
}
async function get(path) {
  const r = await fetch(`${API()}/api/reference${path}`);
  if (r.status === 404) return { status: 404 };
  const body = await r.json().catch(() => null);
  if (r.status === 301 && body?.redirect) return { status: 301, redirect: body.redirect };
  if (!r.ok) throw new Error(`reference API ${r.status}`);
  return { status: 200, body };
}

// ── renderers ───────────────────────────────────────────────────────────────
function artistHtml(d) {
  const a = d.artist; const st = d.stats;
  const val = (k) => (st[k] && st[k].basis !== 'unknown' && st[k].value !== null ? n(st[k].value) : null);
  const facts = [
    ['Real name', a.real_name], ['Born', a.birth_date ? `${date(a.birth_date.date, a.birth_date.precision)}${a.birthplace ? `, ${a.birthplace}` : ''}` : a.birthplace],
    ['Hometown', a.hometown], ['Genres', (a.genres || []).map((g) => g.name).join(', ')],
    ['Labels', (a.current_labels || []).map((l) => `<a href="/labels/${esc(l.slug)}">${esc(l.name)}</a>`).join(', ')],
    ['Also known as', (a.aliases || []).map((x) => esc(x.alias)).join(', ')],
  ].filter(([, v]) => v);
  const summary = [['Studio albums', 'studio_albums'], ['Mixtapes', 'mixtapes'], ['EPs', 'eps'], ['Billboard Hot 100 entries', 'hot100_entries'], ['Hot 100 top 10s', 'hot100_top10'],
    ['Billboard 200 entries', 'billboard200_entries'], ['Grammy nominations', 'grammy_nominations'], ['RIAA-certified works', 'riaa_certified_works'], ['RIAA certified units', 'riaa_certified_units']]
    .map(([l, k]) => [l, val(k)]).filter(([, v]) => v !== null);
  const desc = `${a.name} career statistics${summary.length ? `: ${summary.slice(0, 3).map(([l, v]) => `${v} ${l.toLowerCase().replace(/\beps\b/g, "EPs")}`).join(', ')}` : ''}. Discography, Billboard chart history, RIAA certifications and awards on 2K Overalls.`;
  const body = `<article>
  <h1>${esc(a.name)}</h1>
  ${a.image?.url ? `<figure><img src="${esc(a.image.url)}" alt="${esc(a.name)}" width="400">${a.image.license ? `<figcaption>${(() => { const au = (a.image.attribution || '').replace(/\s*\/\s*Wikimedia Commons/i, '').replace(/,\s*(CC[ -]?(BY|0)[^,]*|public domain)\s*$/i, '').trim(); return au && au.length <= 120 ? `Photo: ${esc(au)} · ` : ''; })()}${esc(a.image.license)}${a.image.source_url ? ` · <a href="${esc(a.image.source_url)}" rel="nofollow">Wikimedia Commons</a>` : ''}</figcaption>` : ''}</figure>` : ''}
  ${facts.length ? `<dl>${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${k === 'Labels' || k === 'Also known as' ? v : esc(v)}</dd>`).join('')}</dl>` : ''}
  ${a.bio ? `<p>${esc(a.bio)}</p>` : ''}
  ${summary.length ? section('Career statistics', `<dl>${summary.map(([l, v]) => `<dt>${esc(l)}</dt><dd>${v}</dd>`).join('')}</dl>`) : ''}
  ${d.discography ? section('Discography', table(['Released', 'Title', 'Type', 'Billboard 200 peak'], d.discography.map((r) => [esc(date(r.date, r.precision)), workLink({ ...r, type: 'release' }), esc(TYPE[r.release_type] || ''), r.b200_peak ? String(r.b200_peak) : '—']))) : ''}
  ${d.hot100 ? section('Billboard Hot 100', table(['Song', 'Debut', 'Peak', 'Weeks'], d.hot100.map((r) => [workLink(r.work), esc(date(r.debut_date)), r.peak_position ? String(r.peak_position) : '—', r.weeks_on_chart ?? '—']))) : ''}
  ${d.billboard200 ? section('Billboard 200', table(['Album', 'Debut', 'Peak', 'Weeks'], d.billboard200.map((r) => [workLink(r.work), esc(date(r.debut_date)), r.peak_position ? String(r.peak_position) : '—', r.weeks_on_chart ?? '—']))) : ''}
  ${d.certifications ? section('RIAA certifications', table(['Work', 'Level', 'Units', 'Certified'], d.certifications.filter((c) => c.is_current).map((c) => [workLink(c.work), esc(cert(c)), n(c.units), esc(date(c.certified_on))]))) : ''}
  ${d.awards ? section('Awards', table(['Year', 'Award', 'Category', 'Result'], d.awards.map((r) => [String(r.year), esc(r.organization), esc(r.category), r.result === 'won' ? 'Won' : 'Nominated']))) : ''}
  ${d.labels ? section('Labels', table(['Label', 'From', 'To'], d.labels.map((l) => [`<a href="/labels/${esc(l.slug)}">${esc(l.name)}</a>`, esc(date(l.start_date, l.start_date_precision)), l.status === 'current' ? 'Present' : esc(date(l.end_date, l.end_date_precision))]))) : ''}
  ${d.overall ? `<p><a href="/overalls/${esc(d.overall.slug)}">2K Overall rating: ${esc(d.overall.overall)}</a> (editorial opinion)</p>` : ''}
</article>`;
  const person = a.kind === 'person';
  return page({
    path: `/artists/${a.slug}`, title: `${a.name} | Career Stats, Discography & Charts`, description: desc, image: a.image?.url, type: 'profile', noindex: a.indexable === false,
    crumbs: [['Home', '/'], ['Artists', '/artists'], [a.name]],
    jsonLd: [{ '@context': 'https://schema.org', '@type': person ? 'Person' : 'MusicGroup', name: a.name, url: `${SITE}/artists/${a.slug}`,
      ...(a.image?.url ? { image: a.image.url } : {}), ...(a.aliases?.length ? { alternateName: a.aliases.map((x) => x.alias) } : {}),
      ...(person && a.birth_date?.precision === 'day' ? { birthDate: a.birth_date.date } : {}), ...(a.links?.length ? { sameAs: a.links.map((l) => l.url) } : {}) }],
    body,
  });
}

function albumHtml(d) {
  const r = d.release;
  const by = (r.primary_artists || []).map((a) => a.name).join(', ');
  const body = `<article>
  <h1>${esc(r.title)}</h1>
  <p>${esc(TYPE[r.release_type] || 'Release')}${by ? ` by ${names(r.primary_artists)}` : ''}${r.date ? ` · released ${esc(date(r.date, r.precision))}` : ''}</p>
  ${r.cover_url ? `<img src="${esc(r.cover_url)}" alt="${esc(r.title)}" width="400">` : ''}
  ${d.labels?.length ? `<p>Labels: ${d.labels.map((l) => `<a href="/labels/${esc(l.slug)}">${esc(l.name)}</a>`).join(', ')}</p>` : ''}
  ${section('Tracklist', d.tracklist.length ? `<ol>${d.tracklist.map((t) => `<li>${workLink(t.song)}${t.featured_artists?.length ? ` (feat. ${names(t.featured_artists)})` : ''}</li>`).join('')}</ol>` : '')}
  ${section('Chart history', table(['Chart', 'Entry', 'Debut', 'Peak', 'Weeks'], d.charts.map((c) => [esc(c.chart_name), workLink(c.work), esc(date(c.debut_date)), c.peak_position ? String(c.peak_position) : '—', c.weeks_on_chart ?? '—'])))}
  ${section('Certifications', table(['Body', 'Level', 'Units', 'Certified'], d.certifications.map((c) => [esc(c.body.toUpperCase()), esc(cert(c)), n(c.units), esc(date(c.certified_on))])))}
</article>`;
  return page({
    path: `/albums/${r.slug}`, title: `${r.title}${by ? ` by ${by}` : ''} | ${TYPE[r.release_type] || 'Release'}`, image: r.cover_url, type: 'music.album',
    description: `${r.title}${by ? ` by ${by}` : ''}: ${(TYPE[r.release_type] || 'release').toLowerCase()} released ${date(r.date, r.precision) || 'on an unknown date'}. Tracklist, chart history and certifications.`,
    crumbs: [['Home', '/'], ['Albums', '/albums'], [r.title]],
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'MusicAlbum', name: r.title, url: `${SITE}/albums/${r.slug}`,
      ...(by ? { byArtist: r.primary_artists.map((a) => ({ '@type': 'MusicGroup', name: a.name })) } : {}),
      ...(r.date && r.precision === 'day' ? { datePublished: r.date } : {}), ...(r.cover_url ? { image: r.cover_url } : {}), ...(d.tracklist.length ? { numTracks: d.tracklist.length } : {}) }],
    body,
  });
}

function songHtml(d) {
  const s = d.song;
  const by = (s.primary_artists || []).map((a) => a.name).join(', ');
  const body = `<article>
  <h1>${esc(s.title)}</h1>
  <p>${by ? `By ${names(s.primary_artists)}` : ''}${s.featured_artists?.length ? ` featuring ${names(s.featured_artists)}` : ''}${s.date ? ` · released ${esc(date(s.date, s.precision))}` : ''}</p>
  ${d.releases.length ? `<p>Appears on: ${d.releases.map(workLink).join(', ')}</p>` : ''}
  ${s.producers?.length ? `<p>Produced by ${names(s.producers)}</p>` : ''}
  ${section('Chart history', table(['Chart', 'Debut', 'Peak', 'Weeks'], d.charts.map((c) => [esc(c.chart_name), esc(date(c.debut_date)), c.peak_position ? String(c.peak_position) : '—', c.weeks_on_chart ?? '—'])))}
  ${section('Certifications', table(['Body', 'Level', 'Units', 'Certified'], d.certifications.map((c) => [esc(c.body.toUpperCase()), esc(cert(c)), n(c.units), esc(date(c.certified_on))])))}
</article>`;
  return page({
    path: `/songs/${s.slug}`, title: `${s.title}${by ? ` by ${by}` : ''} | Chart History & Certifications`, image: s.artwork, type: 'music.song',
    description: `${s.title}${by ? ` by ${by}` : ''}${s.featured_artists?.length ? ` featuring ${s.featured_artists.map((a) => a.name).join(', ')}` : ''}: credits, Billboard chart history and RIAA certifications.`,
    crumbs: [['Home', '/'], ['Songs', '/songs'], [s.title]],
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'MusicRecording', name: s.title, url: `${SITE}/songs/${s.slug}`,
      ...(by ? { byArtist: s.primary_artists.map((a) => ({ '@type': 'MusicGroup', name: a.name })) } : {}), ...(s.isrc ? { isrcCode: s.isrc } : {}) }],
    body,
  });
}

function labelHtml(d) {
  const l = d.label;
  const roster = (list) => table(['Artist', 'From', 'To'], list.map((t) => [artistLink(t.artist), esc(date(t.start_date, t.start_date_precision)), t.status === 'current' ? 'Present' : esc(date(t.end_date, t.end_date_precision))]));
  const body = `<article>
  <h1>${esc(l.name)}</h1>
  ${l.parent ? `<p>Parent label: ${l.parent.slug ? `<a href="/labels/${esc(l.parent.slug)}">${esc(l.parent.name)}</a>` : esc(l.parent.name)}</p>` : ''}
  ${section('Current roster', roster(d.roster.current))}
  ${section('Former artists', roster(d.roster.former))}
  ${section('Releases', table(['Release', 'Artist', 'Released'], d.releases.map((r) => [workLink(r), names(r.primary_artists), esc(date(r.date, r.precision))])))}
</article>`;
  return page({
    path: `/labels/${l.slug}`, title: `${l.name} | Roster, Artists & Releases`,
    description: `${l.name}: current and former artists, affiliation history and releases in the 2K Overalls hip-hop reference database.`,
    crumbs: [['Home', '/'], ['Labels', '/labels'], [l.name]],
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'Organization', name: l.name, url: `${SITE}/labels/${l.slug}`, ...(l.founded_year ? { foundingDate: String(l.founded_year) } : {}) }],
    body,
  });
}

const DETAIL = {
  artists: { api: 'artists', what: 'Artist', html: artistHtml },
  albums: { api: 'releases', what: 'Release', html: albumHtml },
  songs: { api: 'songs', what: 'Song', html: songHtml },
  labels: { api: 'labels', what: 'Label', html: labelHtml },
};

/** /:kind/:slug */
export async function renderDetail(kind, req, res) {
  const cfg = DETAIL[kind];
  const slug = String(req.query.slug || '');
  if (!slug) return notFound(res, cfg.what);
  try {
    const r = await get(`/${cfg.api}/${encodeURIComponent(slug)}`);
    if (r.status === 301) { res.setHeader('Location', `/${kind}/${encodeURIComponent(r.redirect)}`); return res.status(301).send(''); }
    if (r.status === 404) return notFound(res, cfg.what);
    return send(res, cfg.html(r.body));
  } catch (e) {
    console.error(`reference crawler ${kind}/${slug}:`, e.message);
    res.setHeader('Content-Type', 'text/plain');
    return res.status(503).send('Temporarily unavailable');
  }
}

const INDEX = {
  artists: { api: '/artists?per=120', title: 'Artists', h1: 'Artists', desc: 'Browse hip-hop artists in the 2K Overalls reference database: career statistics, discographies, chart history and certifications.',
    list: (b) => b.artists.map((a) => `<li><a href="/artists/${esc(a.slug)}">${esc(a.name)}</a></li>`) },
  albums: { api: '/releases?per=200', title: 'Albums, Mixtapes & EPs', h1: 'Albums', desc: 'Hip-hop albums, mixtapes and EPs in the 2K Overalls reference database, with chart peaks and certifications.',
    list: (b) => b.releases.map((r) => `<li><a href="/albums/${esc(r.slug)}">${esc(r.title)}</a>${r.primary_artists?.length ? ` by ${esc(r.primary_artists.map((a) => a.name).join(', '))}` : ''}</li>`) },
  songs: { api: '/songs?per=200', title: 'Songs', h1: 'Songs', desc: 'Hip-hop songs in the 2K Overalls reference database: credits, Billboard Hot 100 runs and RIAA certifications.',
    list: (b) => b.songs.map((s) => `<li><a href="/songs/${esc(s.slug)}">${esc(s.title)}</a>${s.primary_artists?.length ? ` by ${esc(s.primary_artists.map((a) => a.name).join(', '))}` : ''}</li>`) },
  labels: { api: '/labels', title: 'Record Labels', h1: 'Labels', desc: 'Hip-hop record labels in the 2K Overalls reference database: rosters, affiliation history and releases.',
    list: (b) => b.labels.map((l) => `<li><a href="/labels/${esc(l.slug)}">${esc(l.name)}</a></li>`) },
};

/** /artists, /albums, /songs, /labels (first page; the SPA pages the rest). */
export async function renderIndex(kind, req, res) {
  const cfg = INDEX[kind];
  if (!cfg) return notFound(res, 'Page');
  try {
    const r = await get(cfg.api);
    const items = r.status === 200 ? cfg.list(r.body) : [];
    return send(res, page({ path: `/${kind}`, title: cfg.title, description: cfg.desc, crumbs: [['Home', '/'], [cfg.h1]],
      body: `<h1>${esc(cfg.h1)}</h1>\n<p>${esc(cfg.desc)}</p>\n${items.length ? `<ul>${items.join('')}</ul>` : '<p>Profiles appear here as research is added.</p>'}` }));
  } catch (e) {
    console.error(`reference crawler index ${kind}:`, e.message);
    res.setHeader('Content-Type', 'text/plain');
    return res.status(503).send('Temporarily unavailable');
  }
}
