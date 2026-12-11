import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../../components/admin/AdminLayout';
import { MetricCard } from '../../../components/admin/ui';
import { rapi } from './api';
import { useAdmin, SECTION_LABELS, Toasts } from './ArtistWorkspace';
import { ActivityList, ago } from './panels';
import FeaturedPanel from './FeaturedPanel';

const SECTION_KEYS = Object.keys(SECTION_LABELS);

function AddArtist({ onCreated }) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState('person');
  const [cands, setCands] = useState([]);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const n = name.trim();
    if (n.length < 2) { setCands([]); return undefined; }
    const t = setTimeout(() => rapi('GET', `/artists/check?name=${encodeURIComponent(n)}`).then((d) => setCands(d.candidates)).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [name]);
  const create = async (body) => {
    setBusy(true); setErr(null);
    try { const a = await rapi('POST', '/artists', body); onCreated(a.id); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const exact = cands.filter((c) => c.match !== 'similar');
  return (
    <div className="border border-ink-line bg-ink-soft p-3">
      <div className="mb-2 font-display text-sm uppercase tracking-wide text-bone">Add an artist to research</div>
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Stage name" className="min-w-0 flex-1 border border-ink-line bg-ink px-2.5 py-1.5 text-[13px] text-bone outline-none focus:border-brand/60" />
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="border border-ink-line bg-ink px-2 text-[13px] text-bone">
          <option value="person">Person</option><option value="group">Group</option><option value="collective">Collective</option>
        </select>
        <button
          disabled={busy || !name.trim()}
          onClick={() => create({ stage_name: name.trim(), kind, confirm_distinct: cands.length > 0 })}
          className="shrink-0 border border-brand/50 bg-brand/10 px-3 text-[13px] font-medium text-brand hover:bg-brand/20 disabled:opacity-40"
        >
          {cands.length ? 'Create anyway' : 'Create'}
        </button>
      </div>
      <p className="mt-1.5 text-[11px] text-bone-dim">No 2K Overall is needed. Ratings stay separate from the researched facts.</p>
      {cands.length > 0 && (
        <div className="mt-2 border border-brand/30 bg-brand/[.05] p-2">
          <div className="mb-1 text-[11px] text-brand">{exact.length ? 'This artist may already exist:' : 'Similar names already in the database:'}</div>
          {cands.map((c) => (
            <div key={c.id} className="flex items-center gap-2 py-0.5 text-[12px]">
              {c.image_url ? <img src={c.image_url} alt="" className="h-6 w-6 object-cover" /> : <span className="h-6 w-6 bg-ink" />}
              <span className="text-bone">{c.stage_name}</span>
              <span className="text-bone-dim">#{c.id} · {c.kind} · {c.match}{c.has_overall ? ' · rated' : ''}{c.is_research_subject ? '' : ' · stub'}</span>
              <span className="ml-auto flex gap-2">
                {!c.is_research_subject && <button onClick={() => create({ stage_name: c.stage_name, promote_id: c.id })} className="text-brand/80 hover:text-brand">Research this stub</button>}
                <button onClick={() => onCreated(c.id)} className="text-bone-dim hover:text-bone">Open</button>
              </span>
            </div>
          ))}
        </div>
      )}
      {err && <div className="mt-1.5 text-[12px] text-down">{err}</div>}
    </div>
  );
}

export default function ResearchHome() {
  const navigate = useNavigate();
  const [admin, logout] = useAdmin();
  const [scope, setScope] = useState('subjects');
  const [q, setQ] = useState('');
  const [artists, setArtists] = useState(null);
  const [overview, setOverview] = useState(null);
  const [sort, setSort] = useState('recent');

  useEffect(() => {
    const t = setTimeout(() => {
      rapi('GET', `/artists?scope=${scope}&q=${encodeURIComponent(q)}`).then((d) => setArtists(d.artists)).catch(() => setArtists([]));
    }, 150);
    return () => clearTimeout(t);
  }, [scope, q]);
  useEffect(() => { rapi('GET', '/overview').then(setOverview).catch(() => {}); }, []);

  const sorted = useMemo(() => {
    if (!artists) return [];
    const list = [...artists];
    if (sort === 'name') list.sort((a, b) => a.stage_name.localeCompare(b.stage_name));
    if (sort === 'progress') list.sort((a, b) => (b.progress?.complete || 0) - (a.progress?.complete || 0));
    if (sort === 'least') list.sort((a, b) => (a.progress?.complete || 0) - (b.progress?.complete || 0));
    return list;
  }, [artists, sort]);
  const open = (id) => navigate(`/admin/research/artists/${id}`);
  const t = overview?.totals;

  return (
    <AdminLayout
      admin={admin}
      onLogout={logout}
      title="Research Center"
      subtitle="Hip-hop statistics database — manual research, sourced and verified"
      actions={<button onClick={() => navigate('/admin/research/duplicates')} className="border border-ink-line px-2.5 py-1 text-[12px] text-bone hover:border-brand/50">Duplicates & merges</button>}
    >
      <Toasts />
      {t && (
        <div className="mb-3 grid grid-cols-4 gap-2 xl:grid-cols-8">
          <MetricCard label="Research subjects" value={t.subjects} meta={`${t.stubs} credited stubs`} />
          <MetricCard label="Sections complete" value={`${t.sections_complete}/${t.sections_total}`} meta={`${t.sections_published} published`} tone="brand" />
          <MetricCard label="Releases" value={t.releases} />
          <MetricCard label="Songs" value={t.songs} />
          <MetricCard label="Chart runs" value={t.chart_entries} />
          <MetricCard label="Certifications" value={t.certifications} />
          <MetricCard label="Nominations" value={t.nominations} />
          <MetricCard label="Sources" value={t.sources} />
        </div>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_360px] gap-3">
        <div className="border border-ink-line bg-ink-soft">
          <div className="flex flex-wrap items-center gap-2 border-b border-ink-line px-3 py-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search artists or aliases…" autoFocus className="w-64 border border-ink-line bg-ink px-2.5 py-1 text-[13px] text-bone outline-none focus:border-brand/60" />
            <div className="flex border border-ink-line text-[12px]">
              {[['subjects', 'Research subjects'], ['stubs', 'Stubs'], ['all', 'All']].map(([k, l]) => (
                <button key={k} onClick={() => setScope(k)} className={`px-2.5 py-1 ${scope === k ? 'bg-brand/15 text-brand' : 'text-bone-dim hover:text-bone'}`}>{l}</button>
              ))}
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="ml-auto border border-ink-line bg-ink px-2 py-1 text-[12px] text-bone">
              <option value="recent">Recently researched</option><option value="name">Name</option><option value="progress">Most complete</option><option value="least">Least complete</option>
            </select>
          </div>
          <table className="w-full text-[13px]">
            <thead className="bg-ink text-[11px] uppercase tracking-wide text-bone-dim">
              <tr>
                <th className="px-3 py-1.5 text-left">Artist</th>
                <th className="px-2 py-1.5 text-left">Research progress ({SECTION_KEYS.length} sections)</th>
                <th className="px-2 py-1.5 text-right">Releases</th>
                <th className="px-2 py-1.5 text-right">Credits</th>
                <th className="px-2 py-1.5 text-right">2K</th>
                <th className="px-3 py-1.5 text-right">Updated</th>
              </tr>
            </thead>
            <tbody>
              {artists === null && <tr><td colSpan={6} className="px-3 py-6 text-center text-bone-dim">Loading…</td></tr>}
              {sorted.map((a) => {
                const p = a.progress;
                return (
                  <tr key={a.id} onClick={() => open(a.id)} className="cursor-pointer border-t border-ink-line hover:bg-ink">
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2.5">
                        {a.image_url ? <img src={a.image_url} alt="" className="h-8 w-8 object-cover" /> : <span className="h-8 w-8 bg-ink" />}
                        <div>
                          <div className="font-medium text-bone">{a.stage_name}</div>
                          <div className="text-[11px] text-bone-dim">{a.kind}{a.is_research_subject ? '' : ' · stub'}{p?.stale ? <span className="text-brand"> · {p.stale} stale</span> : ''}{p?.awaiting_verification ? <span className="text-brand"> · {p.awaiting_verification} to verify</span> : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-1.5">
                      {p ? (
                        <div className="flex items-center gap-2">
                          <div className="flex h-2 w-44 gap-px">
                            {Array.from({ length: SECTION_KEYS.length }).map((_, i) => (
                              <span key={i} className={`flex-1 ${i < p.complete ? (i < p.verified ? 'bg-up' : 'bg-up/50') : i < p.complete + p.in_progress ? 'bg-brand/70' : 'bg-ink-line'}`} />
                            ))}
                          </div>
                          <span className="text-[11px] tabular-nums text-bone-dim">{p.complete}/{SECTION_KEYS.length}{p.published ? ` · ${p.published} pub` : ''}</span>
                        </div>
                      ) : <span className="text-[11px] text-bone-dim">not a research subject</span>}
                    </td>
                    <td className="px-2 py-1.5 text-right tabular-nums text-bone-dim">{a.releases || ''}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums text-bone-dim">{a.song_credits || ''}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums text-brand">{a.overall_rating ?? ''}</td>
                    <td className="px-3 py-1.5 text-right text-[11px] text-bone-dim">{a.research_updated_at ? ago(a.research_updated_at) : '—'}</td>
                  </tr>
                );
              })}
              {artists && !sorted.length && <tr><td colSpan={6} className="px-3 py-6 text-center text-bone-dim">No artists match.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="space-y-3">
          <AddArtist onCreated={open} />
          <FeaturedPanel />
          <div className="border border-ink-line bg-ink-soft">
            <div className="border-b border-ink-line px-3 py-2 font-display text-sm uppercase tracking-wide text-bone">Needs attention</div>
            <div className="max-h-56 overflow-y-auto">
              {overview?.needs_attention?.map((n) => (
                <button key={`${n.artist_id}${n.section}`} onClick={() => navigate(`/admin/research/artists/${n.artist_id}?section=${n.section}`)} className="flex w-full items-center gap-2 border-b border-ink-line px-3 py-1.5 text-left text-[12px] hover:bg-ink">
                  <span className="text-bone">{n.stage_name}</span>
                  <span className="text-bone-dim">{SECTION_LABELS[n.section]}</span>
                  <span className="ml-auto text-brand">{n.reason === 'stale' ? `verified ${ago(n.verified_at)}` : 'complete, not verified'}</span>
                </button>
              ))}
              {overview && !overview.needs_attention.length && <div className="px-3 py-2 text-[12px] text-bone-dim">Nothing stale or awaiting verification.</div>}
            </div>
          </div>
          <div className="border border-ink-line bg-ink-soft">
            <div className="border-b border-ink-line px-3 py-2 font-display text-sm uppercase tracking-wide text-bone">Recent research</div>
            <div className="max-h-[42vh] overflow-y-auto">{overview && <ActivityList items={overview.recent_activity} showArtist />}</div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-bone-dim">Sections: {SECTION_KEYS.map((k) => SECTION_LABELS[k]).join(' · ')}</p>
    </AdminLayout>
  );
}
