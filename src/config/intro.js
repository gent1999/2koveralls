// First-visit welcome modal ("Hip Hop, By the Numbers.").
// INTRO_VIDEO_URL: the demo video (MP4/WebM, 16:9) in the Cloud808 bucket. Override at build time with
// VITE_INTRO_VIDEO_URL. While it is empty the modal never opens by itself
// (no visitor spends their one-time intro on a missing video); /?intro=1 previews it.
// The owner's demo (1280x720, 14.8s, 4.6 MB) + its first frame as the poster, both in Cloud808 site-video/.
const MEDIA = 'https://media.2koveralls.com/2koveralls/site-video/2026/12/';
export const INTRO_VIDEO_URL = (import.meta.env.VITE_INTRO_VIDEO_URL || `${MEDIA}7b1d9ff3-29d6-48fe-9321-d5e475ccfaf8.mp4`).trim();
export const INTRO_POSTER_URL = (import.meta.env.VITE_INTRO_POSTER_URL || `${MEDIA}90c9b89c-4fe7-4f3a-8a50-cd9405e5ddc0.webp`).trim();
export const INTRO_AUTO = Boolean(INTRO_VIDEO_URL);
export const INTRO_DELAY_MS = 2000;
export const INTRO_SEEN_KEY = '2ko_intro_seen_v1';

export function introSeen() {
  try { return localStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch { return true; } // storage blocked: never nag
}
export function markIntroSeen() {
  try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* private mode */ }
}
