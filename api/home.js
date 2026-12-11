// middleware.js rewrites only crawler user agents here (search engines,
// AdSense's reviewer, and social preview bots) — humans never reach this
// function, so there's no UA check needed.
export default async function handler(req, res) {
  const url = 'https://2koveralls.com/';
  const title = '2K Overalls — The Hip-Hop Reference Database | Rap Has Stats Now';
  const description = 'Explore the numbers behind the culture. Artist career statistics, discographies, chart history, certifications, awards and more.';
  const image = 'https://2koveralls.com/2koveralls_banner.png';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">

  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1672">
  <meta property="og:image:height" content="941">
  <meta property="og:site_name" content="2K Overalls">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${url}">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">
</head>
<body>
  <h1>${title}</h1>
  <p>${description}</p>
  <img src="${image}" alt="2koveralls" style="max-width: 100%; height: auto;">
  <nav><a href="/artists">Artists</a> · <a href="/albums">Albums</a> · <a href="/songs">Songs</a> · <a href="/labels">Labels</a> · <a href="/news">Articles</a> · <a href="/glossary">Glossary</a></nav>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.status(200).send(html);
}
