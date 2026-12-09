// Crawler handler for /article/:id. Every /article/:id page on 2koveralls was a
// Cry808 article; since the Server2K separation (2026-12) 2koveralls no longer
// shows them, so crawlers get a permanent redirect to the same article on
// cry808.com (the Dell's nginx already does this for everyone before the app or
// this handler is reached; this keeps the handler correct on its own).
export default function handler(req, res) {
  const slug = String(req.query.slug || '');
  const id = slug.split('-')[0];
  if (!/^\d+$/.test(id)) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain');
    return res.end('Not found');
  }
  res.statusCode = 301;
  res.setHeader('Location', `https://cry808.com/article/${encodeURIComponent(slug)}`);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.end();
}
