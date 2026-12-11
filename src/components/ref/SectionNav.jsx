// Sticky in-page section navigation; highlights the section in view.
import { useEffect, useState } from 'react';
import { WRAP } from './ui';

export default function SectionNav({ items }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean);
    if (!els.length || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(vis[0].target.id);
    }, { rootMargin: '-160px 0px -60% 0px' });
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [items]);
  return (
    <nav aria-label="Sections" style={{ top: 'var(--hdr, 56px)' }} className="sticky z-40 mt-8 border-y border-ink-line bg-ink/95 backdrop-blur">
      <div className={`${WRAP} flex gap-0.5 overflow-x-auto [scrollbar-width:none]`}>
        {items.map((it) => (
          <a key={it.id} href={`#${it.id}`}
            onClick={(e) => { e.preventDefault(); document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', `#${it.id}`); }}
            className={`relative shrink-0 whitespace-nowrap px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] ${active === it.id ? 'text-bone after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-brand' : it.available ? 'text-bone-dim hover:text-bone' : 'text-bone-dim/40 hover:text-bone-dim'}`}>
            {it.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
