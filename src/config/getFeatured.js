// Where every "Get Featured" button goes. One place to change it.
// Set VITE_GET_FEATURED_URL at build time (a path like /submit-music or a full
// https:// URL to an external submission form); the default is the site's
// existing Submit Music page.
const raw = (import.meta.env.VITE_GET_FEATURED_URL || '').trim();
export const GET_FEATURED_HREF = raw || '/submit-music';
export const GET_FEATURED_EXTERNAL = /^https?:\/\//i.test(GET_FEATURED_HREF);
