// First-visit welcome modal ("Hip Hop, By the Numbers.").
// INTRO_VIDEO_URL: the 20-second demo (MP4/WebM, 16:9), e.g. in the Cloud808 bucket
// https://media.2koveralls.com/2koveralls/site-video/... Override at build time with
// VITE_INTRO_VIDEO_URL. While it is empty the modal never opens by itself
// (no visitor spends their one-time intro on a missing video); /?intro=1 previews it.
export const INTRO_VIDEO_URL = (import.meta.env.VITE_INTRO_VIDEO_URL || '').trim();
export const INTRO_POSTER_URL = (import.meta.env.VITE_INTRO_POSTER_URL || '').trim();
export const INTRO_AUTO = Boolean(INTRO_VIDEO_URL);
export const INTRO_DELAY_MS = 2000;
export const INTRO_SEEN_KEY = '2ko_intro_seen_v1';

export function introSeen() {
  try { return localStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch { return true; } // storage blocked: never nag
}
export function markIntroSeen() {
  try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* private mode */ }
}
