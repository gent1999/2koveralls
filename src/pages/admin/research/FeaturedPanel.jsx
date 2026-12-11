// Homepage "Featured artists" (public site): pick, order, remove. Only artists
// with a published profile appear publicly; others are kept but flagged.
import { useEffect, useState } from 'react';
import { rapi } from './api';

export default function FeaturedPanel() {
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [cands, setCands] = useState([]);
  const [msg, setMsg] = useState(null);
  const load = () => rapi('GET', '/featured').then((d) => setList(d.featured)).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const n = q.trim();
    if (n.length < 2) { setCands([]); return undefined; }
    const t = setTimeout(() => rapi('GET', `/artists?scope=subjects&q=${encodeURIComponent(n)}`).then((d) => setCands(d.artists.slice(0, 6))).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [q]);
  const save = async (ids) => {
    setMsg(null);
    try { await rapi('PUT', '/featured', { artist_ids: ids }); await load(); } catch (e) { setMsg(e.message); }
  };
  const ids = (list || []).map((a) => a.id);
  const move = (i, d) => { const n = [...ids]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; save(n); };
  return (
    <div className="border border-ink-line bg-ink-soft">
      <div className="flex items-center justify-between border-b border-ink-line px-3 py-2">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-bone">Homepage featured artists</span>
        <span className="text-[11px] text-bone-dim">{ids.length}/24</span>
      </div>
      <div className="space-y-2 p-3">
        {list === null ? <p className="text-[12px] text-bone-dim">Loading…</p> : !list.length ? <p className="text-[12px] text-bone-dim">None selected. The homepage shows recently updated profiles instead.</p> : (
          <ol className="space-y-1">
            {list.map((a, i) => (
              <li key={a.id} className="flex items-center gap-2 text-[13px]">
                <span className="w-4 text-right text-[11px] tabular-nums text-bone-dim">{i + 1}</span>
                {a.image_url ? <img src={a.image_url} alt="" className="h-6 w-6 object-cover" /> : <span className="h-6 w-6 bg-ink" />}
                <span className="min-w-0 flex-1 truncate text-bone">{a.stage_name}</span>
                {!a.is_public && <span title="Not shown publicly until a research section is published" className="text-[10px] uppercase text-brand">not public</span>}
                <button onClick={() => move(i, -1)} disabled={i === 0} className="px-1 text-bone-dim hover:text-bone disabled:opacity-20" aria-label="Move up">↑</button>
                <button onClick={() => move(i, 1)} disabled={i === list.length - 1} className="px-1 text-bone-dim hover:text-bone disabled:opacity-20" aria-label="Move down">↓</button>
                <button onClick={() => save(ids.filter((x) => x !== a.id))} className="px-1 text-bone-dim hover:text-down" aria-label="Remove">×</button>
              </li>
            ))}
          </ol>
        )}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a research subject…" className="w-full border border-ink-line bg-ink px-2.5 py-1 text-[13px] text-bone outline-none focus:border-brand/60" />
        {cands.length > 0 && (
          <ul className="border border-ink-line">
            {cands.map((c) => (
              <li key={c.id}>
                <button disabled={ids.includes(c.id) || ids.length >= 24} onClick={() => { save([...ids, c.id]); setQ(''); }}
                  className="flex w-full items-center justify-between px-2.5 py-1 text-left text-[13px] text-bone hover:bg-ink disabled:opacity-40">
                  {c.stage_name}<span className="text-[11px] text-bone-dim">{ids.includes(c.id) ? 'featured' : 'add'}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {msg && <p className="text-[12px] text-down">{msg}</p>}
      </div>
    </div>
  );
}
