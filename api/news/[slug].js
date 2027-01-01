// Attribute/text-safe output: titles like 'Kaspa Killa … "Heist"' would
// otherwise break out of the meta content="" attributes.
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// middleware.js rewrites only crawler user agents here — humans never reach
// this function, so there's no UA check needed. serveIndex() below is now
// only an error fallback (backend fetch failure), not a UA branch.
export default async function handler(req, res) {
  const { slug } = req.query;

  // Extract numeric ID from slug (e.g., "170-drake-new-album" -> "170")
  const articleId = slug ? slug.split('-')[0] : null;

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

  if (!articleId) {
    return serveIndex();
  }

  try {
    const apiUrl = process.env.VITE_API_URL || 'https://server808.vercel.app';
    // Same lookup order as the article page (src/pages/NewsDetail.jsx): native
    // 2K write-ups first, then the Trends / cross-promoted feed. The two
    // tables have separate id spaces.
    let response = await fetch(`${apiUrl}/api/koveralls-articles/${articleId}`);
    if (!response.ok) {
      response = await fetch(`${apiUrl}/api/lowkeygrid/articles/${articleId}`);
    }

    if (!response.ok) {
      res.status(404).send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Article Not Found | 2K Overalls</title>
  <meta name="robots" content="noindex">
</head>
<body>
  <h1>Article Not Found</h1>
  <p><a href="/">Return to 2koveralls Home</a></p>
</body>
</html>`);
      return;
    }

    const article = await response.json();

    // Strip markdown from content for description
    const stripMarkdown = (text) => {
      return String(text || '')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[#*_~`>\[\]]/g, '')
        .replace(/\n+/g, ' ')
        .trim();
    };

    const description = stripMarkdown(article.content).substring(0, 160) + '...';
    const url = `https://2koveralls.com/news/${slug}`;

    // Resize image to 1200x630 for optimal Open Graph display
    let ogImage = '';
    if (article.image_url) {
      ogImage = `https://images.weserv.nl/?url=${encodeURIComponent(article.image_url)}&w=1200&h=630&fit=cover&output=jpg`;
    }

    // Generate JSON-LD structured data
    const structuredData = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "headline": article.title,
      "description": description,
      "image": ogImage || article.image_url,
      "datePublished": article.created_at,
      "dateModified": article.updated_at || article.created_at,
      "author": {
        "@type": "Person",
        "name": article.author
      },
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

    if (article.tags && article.tags.length > 0) {
      structuredData.keywords = article.tags.join(', ');
    }

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(article.title)} | 2K Overalls</title>
  <meta name="description" content="${escapeHtml(description)}">
  ${article.tags && article.tags.length > 0 ? `<meta name="keywords" content="${escapeHtml(article.tags.join(', '))}, hip hop, rap, music news">` : ''}
  <meta name="author" content="${escapeHtml(article.author)}">
  <link rel="canonical" href="${url}">

  <!-- Structured Data for Google Rich Results -->
  <script type="application/ld+json">
  ${JSON.stringify(structuredData)}
  </script>

  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="article">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${escapeHtml(article.title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${ogImage || 'https://2koveralls.com/2koveralls-banner-20261222.jpg'}">
  <meta property="og:image:width" content="${ogImage ? 1200 : 1672}">
  <meta property="og:image:height" content="${ogImage ? 630 : 941}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:site_name" content="2K Overalls">
  <meta property="article:published_time" content="${article.created_at}">
  <meta property="article:author" content="${escapeHtml(article.author)}">
  ${article.tags ? article.tags.map(tag => `<meta property="article:tag" content="${escapeHtml(tag)}">`).join('\n  ') : ''}

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${url}">
  <meta name="twitter:title" content="${escapeHtml(article.title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${ogImage || 'https://2koveralls.com/2koveralls-banner-20261222.jpg'}">
</head>
<body>
  <h1>${escapeHtml(article.title)}</h1>
  <p>By ${escapeHtml(article.author)} | ${new Date(article.created_at).toLocaleDateString()}</p>
  <p>${escapeHtml(description)}</p>
  ${ogImage ? `<img src="${ogImage}" alt="${escapeHtml(article.title)}" style="max-width: 100%; height: auto;">` : ''}
  <p><a href="/news/${slug}">Read full article</a></p>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(html);
  } catch (error) {
    console.error('Error fetching news article for crawler:', error);
    res.status(500).send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Error Loading Article | 2K Overalls</title>
  <meta name="robots" content="noindex">
</head>
<body>
  <h1>Error Loading Article</h1>
  <p>Sorry, there was an error loading this article. Please try again later.</p>
  <p><a href="/">Return to 2koveralls Home</a></p>
</body>
</html>`);
  }
}
