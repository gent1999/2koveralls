// 2K Overalls TV on the homepage: the three latest published videos, side by side at 9:16.
// Desktop: the video height is the smaller of the column height (minus captions) and what three
// 9:16 videos allow across the column width (container query units), so the section never grows.
// Muted, looping, inline; they play only while on screen (IntersectionObserver) and the
// tab is visible. Each has pause/play and sound controls; turning one's sound on mutes
// the other. With prefers-reduced-motion, or when the browser blocks autoplay, the poster
// shows with a play button instead. Videos come from Server2K /api/tv (re-encoded for the
// web by the tv-worker, H.264 + faststart, poster frame generated there).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';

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
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[240px] overflow-hidden border border-ink-line bg-black xl:mx-0 xl:h-[min(calc(100cqh_-_42px),calc((100cqw_-_24px)_*_16_/_27))] xl:w-auto xl:max-w-none">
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
        <a href={v.instagram_url} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-0.5 whitespace-nowrap text-[12px] font-bold text-brand hover:text-bone">
          <span className="hidden sm:inline xl:hidden 2xl:inline">Watch on&nbsp;</span>Instagram<ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
          <span className="sr-only">: watch {v.title} (opens Instagram)</span>
        </a>
      </figcaption>
    </figure>
  );
}

export default function TvSection({ videos, head }) {
  const [soundId, setSoundId] = useState(null); // one video with sound at a time
  return (
    <section className="flex min-w-0 flex-col theme-dark bg-black px-3 pb-3 sm:px-4 [&>div:first-child]:border-t-0 [&>div:first-child]:pt-3 xl:h-[380px]" aria-labelledby="home-tv">
      {head}
      <div className="mt-2 grid min-h-0 flex-1 grid-cols-3 gap-2.5 sm:gap-4 xl:flex xl:justify-between xl:gap-3 xl:[container-type:size]">
        {videos.map((v, i) => <TvVideo key={v.id} v={v} first={i === 0} soundOn={soundId === v.id} onSound={setSoundId} />)}
      </div>
    </section>
  );
}
