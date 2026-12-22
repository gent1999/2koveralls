// Sticky profile tabs. Each tab is a real #hash link (deep links, new-tab,
// back/forward); a plain click switches tabs through the router.
import { WRAP } from './ui';

export default function SectionNav({ items, active, onPick }) {
  return (
    <nav aria-label="Profile sections" style={{ top: 'var(--hdr, 56px)' }} className="sticky z-40 mt-3 border-y border-ink-line bg-ink/95 backdrop-blur sm:mt-5">
      <div className={`${WRAP} flex gap-0.5 overflow-x-auto [scrollbar-width:none]`}>
        {items.map((it) => (
          <a key={it.id} href={`#${it.id}`} aria-current={active === it.id ? 'page' : undefined}
            onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onPick(it.id); }}
            className={`relative shrink-0 whitespace-nowrap px-2.5 py-2 text-[12px] font-semibold sm:px-3 sm:py-2.5 sm:text-[13px] ${active === it.id ? 'text-bone after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-brand' : it.available ? 'text-bone-dim hover:text-bone' : 'text-bone-dim/40 hover:text-bone-dim'}`}>
            {it.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
