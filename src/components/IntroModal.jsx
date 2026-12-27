// "Hip Hop, By the Numbers." welcome modal: first homepage visit (see Home.jsx) and
// "Watch introduction" on /about. Closes on X, CTA, Escape or a click outside.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowRight } from 'lucide-react';
import { INTRO_VIDEO_URL, INTRO_POSTER_URL, markIntroSeen } from '../config/intro';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** onClose(reason): reason is 'cta' | 'close' | 'escape' | 'outside'. */
export default function IntroModal({ onClose, ctaLabel = 'Explore 2K Overalls' }) {
  const [shown, setShown] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const panel = useRef(null);

  const videoRef = useRef(null);
  const still = reducedMotion();

  const close = (reason) => {
    if (leaving) return;
    markIntroSeen();
    if (still) { onClose(reason); return; }
    setLeaving(true);
    setTimeout(() => onClose(reason), 160);
  };

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => setShown(true));
    panel.current?.focus({ preventScroll: true }); // the dialog itself (no focus ring on the X before any key press)
    if (!still) videoRef.current?.play?.().catch(() => {});
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close('escape'); return; }
    if (e.key !== 'Tab') return;
    const f = panel.current?.querySelectorAll('button, a[href], video[controls], [tabindex]:not([tabindex="-1"])');
    if (!f?.length) return;
    const first = f[0]; const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const vis = shown && !leaving;
  return createPortal(
    <div className="theme-dark fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6" onKeyDown={onKeyDown}>
      <div className={`absolute inset-0 bg-black/70 backdrop-blur-[3px] transition-opacity duration-200 motion-reduce:transition-none ${vis ? 'opacity-100' : 'opacity-0'}`}
        onClick={() => close('outside')} aria-hidden />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="intro-title" aria-describedby="intro-desc"
        className={`relative w-full max-w-[600px] overflow-hidden outline-none border border-ink-line bg-[#141414] shadow-[0_24px_80px_rgba(0,0,0,0.6)] transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${vis ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-3 scale-[0.98] opacity-0'}`}>
        {/* orange accents: top rule and a faint corner glow */}
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent" aria-hidden />
        <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_100%_0%,rgba(249,115,22,0.14),transparent_70%),radial-gradient(ellipse_45%_40%_at_0%_100%,rgba(249,115,22,0.08),transparent_70%)]" aria-hidden />

        <button type="button" onClick={() => close('close')} aria-label="Close introduction"
          className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center text-bone/60 transition-colors hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand sm:right-3 sm:top-3">
          <X className="h-5 w-5" aria-hidden />
        </button>

        <div className="relative px-4 pb-4 pt-5 sm:px-7 sm:pb-6 sm:pt-7">
          <h2 id="intro-title" className="pr-8 text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-bone sm:text-[28px]">
            Hip Hop, <span className="text-brand">By the Numbers.</span>
          </h2>
          <p id="intro-desc" className="mt-2 text-[13.5px] leading-relaxed text-bone/75 sm:text-[15px]">
            Explore your favorite artists, discover their career statistics, and stay connected with the latest in hip hop.
          </p>

          <div className="relative mt-4 aspect-video w-full overflow-hidden border border-ink-line bg-black sm:mt-5">
            {INTRO_VIDEO_URL ? (
              <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" src={INTRO_VIDEO_URL} poster={INTRO_POSTER_URL || undefined}
                muted loop playsInline autoPlay={!still} controls={still} preload="auto" aria-label="2K Overalls introduction video (20 seconds, no sound)" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(249,115,22,0.10),transparent_65%)] text-[12px] font-semibold uppercase tracking-[0.14em] text-bone/40">Introduction video coming soon</div>
            )}
          </div>

          <button type="button" onClick={() => close('cta')}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[5px] bg-brand px-5 py-2.5 text-[14px] font-bold text-ink transition-colors hover:bg-[#fb8a3c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:mt-5 sm:w-auto sm:py-3 sm:text-[15px]">
            {ctaLabel}<ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
