// 2K Overalls TV on the homepage: the three latest published videos, side by side at 9:16.
// Desktop: the video height is the smaller of the column height (minus captions) and what three
// 9:16 videos allow across the column width (container query units), so the section never grows.
// Muted, looping, inline; they play only while on screen (IntersectionObserver) and the
// tab is visible. Each has pause/play and sound controls; turning one's sound on mutes
// the other. With prefers-reduced-motion, or when the browser blocks autoplay, the poster
// shows with a play button instead. Videos come from Server2K /api/tv (re-encoded for the
// web by the tv-worker, H.264 + faststart, poster frame generated there).
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';

const INSTAGRAM_PROFILE = 'https://www.instagram.com/2koveralls/';

/** The colored Instagram app logo (gradient square, white glyph). */
function InstagramLogo({ className = 'h-4 w-4' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden focusable="false">
      <defs>
        <radialGradient id={`ig${id}`} cx="30%" cy="107%" r="150%">
          <stop offset="0" stopColor="#fdf497" /><stop offset="0.05" stopColor="#fdf497" />
          <stop offset="0.45" stopColor="#fd5949" /><stop offset="0.6" stopColor="#d6249f" /><stop offset="0.9" stopColor="#285aeb" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill={`url(#ig${id})`} />
      <rect x="5" y="5" width="14" height="14" rx="4" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="16.3" cy="7.7" r="1.05" fill="#fff" />
    </svg>
  );
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function TvVideo({ v, soundOn, onSound, first }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [needsTap, setNeedsTap] = useState(reducedMotion); // reduced motion, or autoplay blocked
  const userPaused = useRef(false);
  const visible = useRef(false);

  // play while visible (unless the visitor paused it or prefers reduced motion)
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const still = reducedMotion();
    const tryPlay = () => {
      if (still || userPaused.current || !visible.current || document.hidden) return;
      el.play().then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
    };
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      if (e.isIntersecting) tryPlay(); else el.pause();
    }, { threshold: 0.5 });
    io.observe(el);
    const onVis = () => (document.hidden ? el.pause() : tryPlay());
    document.addEventListener('visibilitychange', onVis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  useEffect(() => { if (ref.current) ref.current.muted = !soundOn; }, [soundOn]);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      userPaused.current = false;
      el.play().then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
    } else {
      userPaused.current = true;
      el.pause();
    }
  };

  const ctl = 'flex h-7 w-7 items-center justify-center bg-black/65 text-white transition-colors hover:bg-brand hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';
  return (
    <figure className="flex min-h-0 min-w-0 flex-col xl:w-fit xl:flex-none">
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[240px] overflow-hidden border border-ink-line bg-black xl:mx-0 xl:h-[min(calc(100cqh_-_58px),calc((100cqw_-_24px)_*_16_/_27))] xl:w-auto xl:max-w-none">
        <video
          ref={ref}
          src={v.video_url}
          poster={v.poster_url || undefined}
          muted
          loop
          playsInline
          preload={first ? 'metadata' : 'none'}
          className="absolute inset-0 h-full w-full object-cover"
          aria-label={v.title}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        {needsTap && !playing && (
          <button type="button" onClick={toggle} className="absolute inset-0 flex items-center justify-center bg-black/25" aria-label={`Play ${v.title}`}>
            <span className="flex h-12 w-12 items-center justify-center bg-brand text-black"><Play className="h-5 w-5 translate-x-px" fill="currentColor" aria-hidden /></span>
          </button>
        )}
        {v.artist && (
          <Link to={`/artists/${v.artist.slug}`} className="absolute left-2 right-2 top-2 w-fit max-w-[calc(100%-1rem)] truncate bg-black/65 px-1.5 py-0.5 text-[11px] font-bold text-white hover:bg-brand hover:text-black">
            {v.artist.name}
          </Link>
        )}
        <div className="absolute bottom-2 left-2 flex gap-1">
          <button type="button" onClick={toggle} className={ctl} aria-label={playing ? `Pause ${v.title}` : `Play ${v.title}`}>
            {playing ? <Pause className="h-3.5 w-3.5" fill="currentColor" aria-hidden /> : <Play className="h-3.5 w-3.5" fill="currentColor" aria-hidden />}
          </button>
          <button type="button" onClick={() => onSound(soundOn ? null : v.id)} className={ctl} aria-pressed={soundOn} aria-label={soundOn ? `Mute ${v.title}` : `Unmute ${v.title}`}>
            {soundOn ? <Volume2 className="h-3.5 w-3.5" aria-hidden /> : <VolumeX className="h-3.5 w-3.5" aria-hidden />}
          </button>
        </div>
      </div>
      <figcaption className="mx-auto mt-1.5 w-full max-w-[240px] min-w-0 xl:mx-0 xl:w-0 xl:min-w-full xl:max-w-none">
        <p className="truncate font-head text-[13.5px] font-extrabold leading-tight text-bone" title={v.title}>{v.title}</p>
        {/* View Reel: charcoal button, thin Instagram-gradient border (1px gradient frame around the face) */}
        <a href={v.instagram_url} target="_blank" rel="noopener noreferrer" aria-label={`View reel: ${v.title} (opens Instagram)`}
          className="group mt-1.5 block rounded-md bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] p-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <span className="grid h-7 grid-cols-[14px_1fr_12px] items-center gap-1 rounded-[5px] bg-[#242424] px-1.5 text-white transition-colors group-hover:bg-[image:linear-gradient(90deg,rgba(131,58,180,.32),rgba(225,48,108,.32),rgba(247,119,55,.32))]">
            <InstagramLogo className="h-3.5 w-3.5" />
            <span className="truncate text-center text-[11.5px] font-bold">View Reel</span>
            <ArrowUpRight className="h-3 w-3 text-white/80" strokeWidth={2.4} aria-hidden />
          </span>
        </a>
      </figcaption>
    </figure>
  );
}

export default function TvSection({ videos }) {
  const [soundId, setSoundId] = useState(null); // one video with sound at a time
  return (
    <section className="flex min-w-0 flex-col theme-dark bg-black px-3 pb-3 sm:px-4 xl:h-[380px]" aria-labelledby="home-tv">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2.5 pt-3">
        <h2 id="home-tv" className="flex items-center gap-2 font-head text-[17px] font-extrabold uppercase leading-none tracking-[0.01em] text-white sm:text-[22px]">
          <span className="h-[0.95em] w-[4px] bg-brand" aria-hidden />
          <span>2K Overalls <span className="text-brand">TV</span></span>
        </h2>
        <a href={INSTAGRAM_PROFILE} target="_blank" rel="noopener noreferrer" aria-label="2K Overalls on Instagram (@2koveralls, opens Instagram)"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.06] px-2 py-1 text-[11.5px] font-bold text-white transition-colors hover:border-white/30 hover:bg-white/[0.12] sm:text-[12.5px]">
          <InstagramLogo className="h-4 w-4" />@2koveralls
        </a>
      </div>
      <div className="mt-2.5 grid min-h-0 flex-1 grid-cols-3 gap-2.5 sm:gap-4 xl:flex xl:justify-between xl:gap-3 xl:[container-type:size]">
        {videos.map((v, i) => <TvVideo key={v.id} v={v} first={i === 0} soundOn={soundId === v.id} onSound={setSoundId} />)}
      </div>
    </section>
  );
}
