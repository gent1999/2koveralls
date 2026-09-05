// Skeleton placeholders for the homepage's loading state — each one mirrors
// the exact sizing classes of its real counterpart (BoardCard, TrendCard,
// ArticleCard's featured variant, etc.) so swapping skeleton -> real content
// causes zero layout shift. See HomeSkeletons usage in Home.jsx.

export function Skeleton({ className = '' }) {
  return <div className={`animate-skeletonPulse bg-ink-raised ${className}`} />;
}

// ── The Board ────────────────────────────────────────────────────────────────
export function BoardCardSkeleton() {
  return (
    <div className="border border-ink-line bg-ink-soft">
      <Skeleton className="aspect-[3/4] w-full" />
      <div className="border-t border-ink-line px-3 py-2.5">
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="mt-2 h-4 w-1/3" />
      </div>
    </div>
  );
}

// Mirrors BoardCarousel's own scroll container exactly (scrollbar-none flex
// gap-5 overflow-x-auto sm:gap-6, one full-width card per screen on mobile,
// three visible on sm+) so the skeleton scrolls the same way the real
// carousel does instead of clipping cards 2-3 off-screen.
export function BoardSkeletonRow() {
  return (
    <div className="scrollbar-none flex gap-5 overflow-x-auto sm:gap-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="w-full flex-shrink-0 sm:w-[calc((100%-3rem)/3)]">
          <BoardCardSkeleton />
        </div>
      ))}
    </div>
  );
}

// ── Trends ───────────────────────────────────────────────────────────────────
export function TrendCardSkeleton() {
  return (
    <div className="relative block aspect-video overflow-hidden border border-ink-line bg-ink-soft">
      <Skeleton className="absolute inset-0" />
      <div className="absolute bottom-0 left-0 right-0 p-2.5">
        <Skeleton className="h-3 w-4/5" />
      </div>
    </div>
  );
}

// ── Trending Now ticker ──────────────────────────────────────────────────────
const TrendIcon = () => (
  <svg className="h-3.5 w-3.5 flex-shrink-0 text-brand" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 16l6-6 4 4 7-7" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 7h6v6" />
  </svg>
);

export function TickerSkeleton() {
  const widths = ['w-20', 'w-24', 'w-16', 'w-28', 'w-20', 'w-24'];
  return (
    <div className="flex h-16 items-stretch border-y border-ink-line bg-black">
      <div className="mx-auto flex w-full max-w-7xl items-stretch">
        <div className="flex h-full flex-shrink-0 items-center gap-2 border-r border-ink-line px-4 text-xs font-bold uppercase tracking-wider text-brand">
          <TrendIcon />
          <span>Trending Now</span>
        </div>
        <div className="flex flex-1 items-stretch overflow-hidden">
          {widths.map((w, i) => (
            <div key={i} className="flex h-full flex-shrink-0 items-center gap-2 border-r border-ink-line px-4">
              <Skeleton className="h-5 w-5 flex-shrink-0 rounded-full" />
              <Skeleton className={`h-3 ${w}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── The Latest ───────────────────────────────────────────────────────────────
export function FeaturedArticleSkeleton() {
  return (
    <div className="relative block aspect-[16/10] overflow-hidden border border-ink-line bg-ink-soft sm:aspect-[16/9] lg:aspect-auto lg:h-full">
      <Skeleton className="absolute inset-0" />
      <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-4 h-6 w-full" />
        <Skeleton className="mt-2 h-6 w-2/3" />
        <Skeleton className="mt-3 h-3 w-40" />
      </div>
    </div>
  );
}

export function LatestSideCardSkeleton() {
  return (
    <div className="relative flex-1 aspect-[16/9] overflow-hidden border border-ink-line bg-ink-soft lg:aspect-auto lg:min-h-[180px]">
      <Skeleton className="absolute inset-0" />
      <div className="absolute bottom-0 left-0 right-0 p-3">
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="mt-2 h-3.5 w-full" />
        <Skeleton className="mt-1 h-3.5 w-3/4" />
        <Skeleton className="mt-2 h-2.5 w-32" />
      </div>
    </div>
  );
}

// ── Stock Watch ──────────────────────────────────────────────────────────────
export function StockRowSkeleton() {
  return (
    <div className="flex items-center justify-between border border-ink-line bg-ink px-3 py-2">
      <Skeleton className="h-3.5 w-32" />
      <Skeleton className="h-3.5 w-10" />
    </div>
  );
}

// ── Rookie Class (OverallCard size="small") ─────────────────────────────────
export function OverallCardSkeleton() {
  return (
    <div className="relative block aspect-square overflow-hidden border border-ink-line bg-ink-soft">
      <Skeleton className="absolute inset-0" />
      <div className="absolute bottom-0 left-0 right-0 p-2">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="mt-1.5 h-2.5 w-1/3" />
      </div>
    </div>
  );
}

// ── AUX / Playlists ──────────────────────────────────────────────────────────
export function PlaylistCardSkeleton() {
  return (
    <div className="relative block aspect-square overflow-hidden border border-ink-line bg-ink-soft">
      <Skeleton className="absolute inset-0" />
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}
