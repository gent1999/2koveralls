import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

// 2koveralls no longer shows Cry808 articles (Server2K separation, 2026-12).
// Every /article/:id page here was a Cry808 article, so send the visitor to the
// same article on cry808.com. The web server answers these URLs with a 301 before
// the app loads; this only covers in-app navigation to an old /article/ link.
const ArticleDetail = () => {
  const { id: urlId = '' } = useParams();
  const target = `https://cry808.com/article/${encodeURIComponent(urlId)}`;

  useEffect(() => {
    window.location.replace(target);
  }, [target]);

  return (
    <div className="min-h-screen bg-ink text-bone flex items-center justify-center px-4">
      <Helmet>
        <meta name="robots" content="noindex" />
        <link rel="canonical" href={target} />
      </Helmet>
      <p className="text-bone-dim">
        This article now lives on <a href={target} className="text-brand underline">Cry808</a>.
      </p>
    </div>
  );
};

export default ArticleDetail;
