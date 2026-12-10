// Artist-specific research links. These only OPEN the reference sites in a new
// tab for manual research -- nothing is fetched or collected automatically.
const enc = encodeURIComponent;
const slug = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/&/g, 'and').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const site = (domain, name, extra = '') => `https://www.google.com/search?q=${enc(`site:${domain} "${name}"${extra ? ` ${extra}` : ''}`)}`;

/**
 * @param {{stage_name: string}} artist
 * @param {{platform: string, external_id: string}[]} ids
 * @returns {{key, label, url, sections: string[], group}[]}
 */
export function quickLinks(artist, ids = []) {
  const name = artist?.stage_name || '';
  const id = (p) => ids.find((x) => x.platform === p)?.external_id;
  const bb = slug(name);
  const spotify = id('spotify');
  const mb = id('musicbrainz');
  const discogs = id('discogs');
  const wikidata = id('wikidata');
  return [
    { key: 'bb-hot100', group: 'Charts', label: 'Billboard · Hot 100 history', url: `https://www.billboard.com/artist/${bb}/chart-history/hsi/`, sections: ['hot100', 'songs'] },
    { key: 'bb-200', group: 'Charts', label: 'Billboard · Billboard 200 history', url: `https://www.billboard.com/artist/${bb}/chart-history/tlp/`, sections: ['billboard200', 'discography'] },
    { key: 'bb-artist', group: 'Charts', label: 'Billboard · artist page', url: `https://www.billboard.com/artist/${bb}/`, sections: ['hot100', 'billboard200'] },
    { key: 'bb-search', group: 'Charts', label: 'Billboard · search news (first-week sales)', url: site('billboard.com', name, 'first week'), sections: ['sales'] },
    { key: 'riaa', group: 'Certifications', label: 'RIAA Gold & Platinum database', url: `https://www.riaa.com/gold-platinum/?tab_active=default-award&se=${enc(name)}#search_section`, sections: ['certifications'] },
    { key: 'grammy', group: 'Awards', label: 'Grammy.com · artist', url: site('grammy.com/artists', name), sections: ['awards'] },
    { key: 'grammy-wiki', group: 'Awards', label: 'Wikipedia · list of awards', url: `https://en.wikipedia.org/w/index.php?search=${enc(`List of awards and nominations received by ${name}`)}`, sections: ['awards'] },
    { key: 'honors-xxl', group: 'Honors', label: 'XXL · Freshman Class coverage', url: site('xxlmag.com', name, 'Freshman'), sections: ['honors'] },
    { key: 'honors-lists', group: 'Honors', label: 'Billboard 21 Under 21 · Forbes 30 Under 30', url: `https://www.google.com/search?q=${enc(`"${name}" ("21 Under 21" OR "30 Under 30")`)}`, sections: ['honors'] },
    { key: 'honors-programs', group: 'Honors', label: 'Spotify RADAR · Apple Up Next · Audiomack · BET Amplified', url: `https://www.google.com/search?q=${enc(`"${name}" ("Spotify RADAR" OR "Up Next" OR "UpNow" OR "BET Amplified")`)}`, sections: ['honors'] },
    { key: 'mb', group: 'Discography', label: mb ? 'MusicBrainz · artist' : 'MusicBrainz · search', url: mb ? `https://musicbrainz.org/artist/${enc(mb)}` : `https://musicbrainz.org/search?query=${enc(name)}&type=artist`, sections: ['discography', 'songs', 'info'] },
    { key: 'discogs', group: 'Discography', label: discogs ? 'Discogs · artist' : 'Discogs · search', url: discogs ? `https://www.discogs.com/artist/${enc(discogs)}` : `https://www.discogs.com/search/?q=${enc(name)}&type=artist`, sections: ['discography', 'labels'] },
    { key: 'allmusic', group: 'Discography', label: 'AllMusic · search', url: `https://www.allmusic.com/search/artists/${enc(name)}`, sections: ['discography', 'info'] },
    { key: 'genius', group: 'Credits', label: 'Genius · search (credits, producers)', url: `https://genius.com/search?q=${enc(name)}`, sections: ['songs'] },
    { key: 'wiki', group: 'Biography', label: 'Wikipedia', url: `https://en.wikipedia.org/w/index.php?search=${enc(name)}`, sections: ['info', 'discography', 'labels'] },
    { key: 'wikidata', group: 'Biography', label: wikidata ? 'Wikidata · item' : 'Wikidata · search', url: wikidata ? `https://www.wikidata.org/wiki/${enc(wikidata)}` : `https://www.wikidata.org/w/index.php?search=${enc(name)}`, sections: ['info'] },
    { key: 'spotify', group: 'Streaming', label: spotify ? 'Spotify · artist' : 'Spotify · search', url: spotify ? `https://open.spotify.com/artist/${enc(spotify)}` : `https://open.spotify.com/search/${enc(name)}`, sections: ['streaming'] },
    { key: 'kworb', group: 'Streaming', label: spotify ? 'Kworb · Spotify totals' : 'Kworb · (add the Spotify ID for a direct link)', url: spotify ? `https://kworb.net/spotify/artist/${enc(spotify)}_songs.html` : site('kworb.net', name), sections: ['streaming'] },
    { key: 'apple', group: 'Streaming', label: 'Apple Music · search', url: `https://music.apple.com/us/search?term=${enc(name)}`, sections: ['streaming'] },
    { key: 'youtube', group: 'Streaming', label: 'YouTube · search', url: `https://www.youtube.com/results?search_query=${enc(name)}`, sections: ['streaming'] },
  ];
}
