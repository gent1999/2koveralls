// Vercel Routing Middleware — runs before static file resolution and before
// vercel.json's rewrites are evaluated, so it's the only reliable place to
// split crawler traffic from human traffic here. Previously this file only
// handled "/" and only for social-preview bots, using an inline Response —
// meanwhile /article/:id, /news/:id and /overalls/:slug decided bot-vs-human
// *inside* their own serverless functions, keyed on the same URL for every
// visitor. That's unsafe for edge caching: whichever response (bot HTML or
// the plain SPA shell) got cached first for a given URL would then be served
// to everyone else hitting that URL, regardless of who they actually are.
//
// Crawlers (search engines, AdSense's reviewer, and social preview bots) get
// rewritten to the matching /api/* function for real meta tags / SEO / OG
// content. Everyone else falls through untouched to the static SPA shell —
// zero function invocation, zero cost, and a cache-safe split since the
// audience for a given URL is now fixed before any caching decision happens.
import { rewrite, next } from '@vercel/functions';

const CRAWLER_RE = /facebookexternalhit|twitterbot|slackbot|telegrambot|whatsapp|linkedinbot|discordbot|pinterestbot|googlebot|mediapartners-google|adsbot-google|apis-google|storebot-google/i;

export const config = {
  matcher: ['/', '/article/:id', '/news/:id', '/overalls/:slug'],
};

export default function middleware(request) {
  const userAgent = request.headers.get('user-agent') || '';
  if (!CRAWLER_RE.test(userAgent)) return next();

  const url = new URL(request.url);

  if (url.pathname === '/') return rewrite(new URL('/api/home', request.url));

  if (url.pathname.startsWith('/article/')) {
    const slug = url.pathname.slice('/article/'.length);
    return rewrite(new URL(`/api/article/${slug}`, request.url));
  }

  if (url.pathname.startsWith('/news/')) {
    const slug = url.pathname.slice('/news/'.length);
    return rewrite(new URL(`/api/news/${slug}`, request.url));
  }

  if (url.pathname.startsWith('/overalls/')) {
    const slug = url.pathname.slice('/overalls/'.length);
    return rewrite(new URL(`/api/overalls/${slug}`, request.url));
  }

  return next();
}
