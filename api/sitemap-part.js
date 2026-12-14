// One part of the sitemap index (/sitemap-N.xml), proxied from Server2K. Only used
// once the reference database passes 40,000 URLs; until then /sitemap.xml is a
// single urlset and Server2K answers 404 here.
export default async function handler(req, res) {
  const n = Number(req.query?.n);
  if (!Number.isInteger(n) || n < 1 || n > 9999) { res.status(404).send('Not found'); return; }
  try {
    const apiUrl = process.env.VITE_API_URL || 'https://api.2koveralls.com';
    const response = await fetch(`${apiUrl}/lowkeygrid-sitemap-${n}.xml`);
    if (response.status === 404) { res.status(404).send('Not found'); return; }
    if (!response.ok) throw new Error(`Server2K ${response.status}`);
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    res.status(200).send(await response.text());
  } catch (error) {
    console.error('Error proxying sitemap part:', error);
    res.status(500).send('Error generating sitemap');
  }
}
