// middleware.js rewrites only crawler user agents here — humans never reach
// this function, so there's no UA check needed. serveIndex() below is now
// only an error fallback (backend fetch failure), not a UA branch.
export default async function handler(req, res) {
  const { slug } = req.query;

  const serveIndex = async () => {
    try {
      const indexResponse = await fetch(`https://${req.headers.host}/index.html`);
      const indexHtml = await indexResponse.text();
      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send(indexHtml);
    } catch (error) {
      console.error('Error fetching index.html:', error);
      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send('<html><body><script>window.location.href="/"</script></body></html>');
    }
  };

  if (!slug) {
    return serveIndex();
  }

  try {
    const apiUrl = process.env.VITE_API_URL || 'https://server808.vercel.app';
    const response = await fetch(`${apiUrl}/api/overalls/slug/${slug}`);

    if (!response.ok) {
      res.status(404).send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Overall Not Found | 2K Overalls</title>
  <meta name="robots" content="noindex">
</head>
<body>
  <h1>Overall Not Found</h1>
  <p><a href="/">Return to 2koveralls Home</a></p>
</body>
</html>`);
      return;
    }

    const overall = await response.json();

    // Strip markdown from content for description
    const stripMarkdown = (text) => {
      return text
        .replace(/[#*_~`>\[\]]/g, '')
        .replace(/\n+/g, ' ')
        .trim();
    };

    const description = stripMarkdown(overall.content).substring(0, 160) + '...';
    const url = `https://2koveralls.com/overalls/${slug}`;

    // Resize image to 1200x630 for optimal Open Graph display
    let ogImage = '';
    if (overall.image_url) {
      ogImage = `https://images.weserv.nl/?url=${encodeURIComponent(overall.image_url)}&w=1200&h=630&fit=cover&output=jpg`;
    }

    // Generate JSON-LD structured data
    const structuredData = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": overall.title,
      "description": description,
      "image": ogImage || overall.image_url,
      "datePublished": overall.created_at,
      "dateModified": overall.updated_at || overall.created_at,
      "publisher": {
        "@type": "Organization",
        "name": "2K Overalls",
        "logo": {
          "@type": "ImageObject",
          "url": "https://2koveralls.com/2koveralls-banner-20261222.jpg"
        }
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": url
      }
    };

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${overall.title} Overall Rating | 2K Overalls</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">

  <!-- Structured Data for Google Rich Results -->
  <script type="application/ld+json">
  ${JSON.stringify(structuredData)}
  </script>

  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="article">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${overall.title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${ogImage || 'https://2koveralls.com/2koveralls-banner-20261222.jpg'}">
  <meta property="og:image:width" content="${ogImage ? 1200 : 1672}">
  <meta property="og:image:height" content="${ogImage ? 630 : 941}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:site_name" content="2K Overalls">
  <meta property="article:published_time" content="${overall.created_at}">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${url}">
  <meta name="twitter:title" content="${overall.title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${ogImage || 'https://2koveralls.com/2koveralls-banner-20261222.jpg'}">
</head>
<body>
  <h1>${overall.title}</h1>
  <p>${new Date(overall.created_at).toLocaleDateString()}</p>
  <p>${description}</p>
  ${ogImage ? `<img src="${ogImage}" alt="${overall.title}" style="max-width: 100%; height: auto;">` : ''}
  <p><a href="/overalls/${slug}">View full rating</a></p>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(html);
  } catch (error) {
    console.error('Error fetching overall for crawler:', error);
    res.status(500).send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Error Loading Overall | 2K Overalls</title>
  <meta name="robots" content="noindex">
</head>
<body>
  <h1>Error Loading Overall</h1>
  <p>Sorry, there was an error loading this page. Please try again later.</p>
  <p><a href="/">Return to 2koveralls Home</a></p>
</body>
</html>`);
  }
}
