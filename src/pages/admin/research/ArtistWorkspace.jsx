import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import AdminLayout from '../../../components/admin/AdminLayout';
import DataGrid from './DataGrid';
import { rapi, loadMeta, download, uploadArtistImage } from './api';
import { quickLinks } from './quickLinks';
import { StatsPanel, SourcesPanel, NotesPanel, ActivityPanel, CitationsDialog, BasisTag, ago } from './panels';

export const SECTION_LABELS = {
  info: 'Artist info', discography: 'Discography', songs: 'Songs & credits', hot100: 'Hot 100', billboard200: 'Billboard 200',
  awards: 'Awards', honors: 'Honors', certifications: 'Certifications', sales: 'Sales', streaming: 'Streaming', labels: 'Labels', sources: 'Sources & totals',
};
const SECTION_HINTS = {
  info: 'Identity facts. Imported values from the 2K Overall are unverified until you check them.',
  discography: 'One row per release this artist is credited on (lead = primary artist). Deluxe editions: set “Edition of” — they never count as extra albums.',
  songs: 'One row per credit. The same song can hold several credits; producer credits are tracked but never count as performing appearances.',
  hot100: 'One run per song. A run is shared by every credited artist — enter it once (from any of them). Open “Weekly” to derive the run from chart weeks.',
  billboard200: 'One run per base release (editions chart with their base release).',
  awards: 'For: artist (Best New Artist, Producer of the Year…: no work; the nominee defaults to the stage name), song or release. Shared nominations are stored once; adding the same nomination from a co-nominee just adds them as a recipient.',
  honors: 'Career honors outside awards, charts and certifications (XXL Freshman Class, 21 Under 21, Hall of Fame…). One row per class; everyone in the same class shares one class record. Pick a known program and its organization fills in; a new program needs its organization. Only verified rows of a published section appear on the public profile.',
  certifications: 'Enter every award (Gold, then Platinum…). Only the current highest level counts in totals; units are never added across upgrades.',
  sales: 'First-week and cumulative figures per release, with who reported them.',
  streaming: 'Point-in-time snapshots. Totals use the latest value, never a sum over time.',
  labels: 'Label stints and the labels on each release.',
  sources: 'Cited aggregate totals (e.g. “12 Hot 100 entries per Billboard”) — used only while detail research is incomplete, never added to it.',
};
const STATUS = [['not_started', 'Not started'], ['in_progress', 'In progress'], ['complete', 'Complete']];
const DOT = { not_started: 'bg-ink-line', in_progress: 'bg-brand', complete: 'bg-up' };

function useAdmin() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  useEffect(() => {
    if (!localStorage.getItem('adminToken')) { navigate('/admin/login'); return; }
    const info = localStorage.getItem('adminInfo');
    if (info) setAdmin(JSON.parse(info));
  }, [navigate]);
  const logout = () => { localStorage.removeItem('adminToken'); localStorage.removeItem('adminInfo'); navigate('/admin/login'); };
  return [admin, logout];
}
export { useAdmin };

export function Toasts() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const on = (e) => {
      const id = Math.random();
      setItems((x) => [...x, { id, text: e.detail }]);
      setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4500);
    };
    window.addEventListener('research-toast', on);
    return () => window.removeEventListener('research-toast', on);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] space-y-2">
      {items.map((t) => <div key={t.id} className="border border-ink-line bg-ink-raised px-3 py-2 text-[13px] text-bone shadow-2xl">{t.text}</div>)}
    </div>
  );
}
const toast = (detail) => window.dispatchEvent(new CustomEvent('research-toast', { detail }));

// ── Artist info form (autosaves each field) ──────────────────────────────────
function InfoForm({ artist, onSaved }) {
  const [vals, setVals] = useState({});
  const [state, setState] = useState({});
  useEffect(() => { setVals({}); setState({}); }, [artist.id]);
  const v = (k) => (k in vals ? vals[k] : artist[k] ?? '');
  const save = async (k, value) => {
    if (String(value ?? '') === String(artist[k] ?? '')) return;
    setState((s) => ({ ...s, [k]: 'saving' }));
    try {
      await rapi('PATCH', `/artists/${artist.id}`, { [k]: value === '' ? null : value });
      setState((s) => ({ ...s, [k]: 'saved' }));
      setVals((x) => { const n = { ...x }; delete n[k]; return n; });
      onSaved();
    } catch (e) { setState((s) => ({ ...s, [k]: e.message })); }
  };
  const field = (k, label, { type = 'text', options, wide, placeholder } = {}) => {
    const st = state[k];
    const common = {
      value: v(k), onChange: (e) => setVals((x) => ({ ...x, [k]: e.target.value })),
      onBlur: (e) => save(k, e.target.value),
      className: `w-full border bg-ink px-2 py-1.5 text-[13px] text-bone outline-none focus:border-brand/60 ${st && st !== 'saving' && st !== 'saved' ? 'border-down/60' : 'border-ink-line'}`,
    };
    return (
      <label key={k} className={`block ${wide ? 'col-span-2' : ''}`}>
        <span className="mb-0.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-bone-dim">
          {label}
          <span className={st === 'saving' ? 'text-brand' : st === 'saved' ? 'text-up' : 'normal-case tracking-normal text-down'}>{st === 'saving' ? 'saving…' : st === 'saved' ? 'saved' : st || ''}</span>
        </span>
        {options ? (
          <select {...common} onChange={(e) => { setVals((x) => ({ ...x, [k]: e.target.value })); save(k, e.target.value); }}>
            {options.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
          </select>
        ) : type === 'textarea' ? <textarea rows={4} {...common} /> : <input {...common} placeholder={placeholder} />}
      </label>
    );
  };
  return (
    <div className="grid grid-cols-4 gap-x-3 gap-y-2.5 border border-ink-line bg-ink-soft p-3">
      {field('stage_name', 'Stage name')}
      {field('kind', 'Kind', { options: ['person', 'group', 'collective'] })}
      {field('real_name', 'Real name')}
      {field('sort_name', 'Sort name', { placeholder: 'e.g. Cole, J.' })}
      {field('birth_date', artist.kind === 'person' ? 'Born' : 'Formed', { placeholder: 'YYYY / YYYY-MM / YYYY-MM-DD' })}
      {field('birthplace', 'Birthplace')}
      {field('hometown', 'Hometown / based in')}
      {field('death_date', artist.kind === 'person' ? 'Died' : 'Disbanded', { placeholder: 'YYYY-MM-DD' })}
      {field('career_start', 'Career start', { placeholder: 'YYYY' })}
      {field('career_end', 'Career end', { placeholder: 'YYYY' })}
      {field('career_status', 'Career status', { options: ['unknown', 'active', 'inactive', 'hiatus', 'retired', 'deceased', 'disbanded'] })}
      {field('verification_status', 'Info verified?', { options: ['unverified', 'verified', 'disputed'] })}
      {field('bio', 'Bio (research summary)', { type: 'textarea', wide: true })}
      {field('research_note', 'Research note', { type: 'textarea', wide: true })}
      <div className="col-span-4 flex flex-wrap items-center gap-4 text-[11px] text-bone-dim">
        <span>Slug: <code className="text-bone">{artist.slug}</code></span>
        <button
          onClick={() => { const s = window.prompt('New slug (the old one keeps redirecting):', artist.slug); if (s && s !== artist.slug) rapi('PATCH', `/artists/${artist.id}`, { slug: s }).then(onSaved).catch((e) => toast(e.message)); }}
          className="text-brand/80 hover:text-brand"
        >change</button>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={!!artist.is_research_subject} onChange={(e) => rapi('PATCH', `/artists/${artist.id}`, { is_research_subject: e.target.checked }).then(onSaved)} className="accent-brand" />
          Research subject (stubs are credited artists not researched themselves)
        </label>
        {artist.verified_at && <span>Info verified {String(artist.verified_at).slice(0, 10)}</span>}
      </div>
    </div>
  );
}

function ImageStrip({ artist, onChanged }) {
  const [busy, setBusy] = useState(false);
  const onFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    try { await uploadArtistImage(artist.id, f); toast('Image uploaded'); onChanged(); } catch (err) { toast(`Upload failed: ${err.message}`); }
    setBusy(false); e.target.value = '';
  };
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 border border-ink-line px-2 py-1 text-[12px] text-bone-dim hover:text-bone">
      <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={onFile} className="hidden" />
      {busy ? 'Uploading…' : 'Upload image'}
    </label>
  );
}

// ── Section header: progress, verification, publishing ──────────────────────
function SectionBar({ artistId, section, state, links, onChanged }) {
  const [err, setErr] = useState(null);
  const act = async (fn) => { setErr(null); try { await fn(); onChanged(); } catch (e) { setErr(e.message); } };
  const setStatus = (status) => act(() => rapi('PATCH', `/artists/${artistId}/sections/${section}`, { status }));
  const verify = (verified) => act(() => rapi('POST', `/artists/${artistId}/sections/${section}/verify`, { verified }));
  const publish = (published) => act(() => rapi('POST', `/artists/${artistId}/sections/${section}/publish`, { published }));
  const fresh = state.freshness;
  return (
    <div className="border border-ink-line bg-ink-soft px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-lg uppercase tracking-wide text-bone">{SECTION_LABELS[section]}</h2>
        <div className="flex border border-ink-line">
          {STATUS.map(([k, label]) => (
            <button key={k} onClick={() => setStatus(k)} className={`px-2.5 py-1 text-[12px] ${state.status === k ? (k === 'complete' ? 'bg-up/15 text-up' : k === 'in_progress' ? 'bg-brand/15 text-brand' : 'bg-ink text-bone') : 'text-bone-dim hover:text-bone'}`}>{label}</button>
          ))}
        </div>
        {state.status === 'complete' && !state.verified_at && (
          <button onClick={() => verify(true)} className="border border-up/50 bg-up/10 px-2.5 py-1 text-[12px] font-medium text-up hover:bg-up/20" title="Attest that the section is complete and every record in it is verified">Verify section</button>
        )}
        {state.verified_at && (
          <span className="flex items-center gap-2 text-[12px]">
            <span className={fresh === 'stale' ? 'text-brand' : 'text-up'}>✓ Verified {ago(state.verified_at)}{fresh === 'stale' ? ` · older than ${state.stale_after_days} days` : ''}</span>
            <button onClick={() => verify(false)} className="text-bone-dim hover:text-bone">withdraw</button>
          </span>
        )}
        <span className="flex items-center gap-2 text-[12px]">
          {state.publish_status === 'published' ? (
            <>
              <span className="border border-sky-400/40 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-sky-300">Published</span>
              <button onClick={() => publish(false)} className="text-bone-dim hover:text-bone">unpublish</button>
            </>
          ) : (
            <button
              disabled={!state.verified_at}
              onClick={() => publish(true)}
              title={state.verified_at ? (section === 'honors' ? 'Show the verified honors on the artist’s public 2K Overall page' : 'Make this section available to future public pages') : 'Only a complete, verified section can be published'}
              className="border border-ink-line px-2 py-0.5 text-bone-dim hover:text-bone disabled:cursor-not-allowed disabled:opacity-40"
            >Publish section</button>
          )}
        </span>
        {state.changed_since_verified > 0 && (
          <span className="text-[11px] text-brand" title="Records in this section were changed after it was verified">{state.changed_since_verified} change(s) since verification — re-verify</span>
        )}
      </div>
      <p className="mt-1.5 max-w-5xl text-[11.5px] leading-relaxed text-bone-dim">{SECTION_HINTS[section]}</p>
      {links.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {links.map((l) => (
            <a key={l.key} href={l.url} target="_blank" rel="noreferrer noopener" className="border border-ink-line bg-ink px-2 py-0.5 text-[11px] text-bone-dim hover:border-brand/50 hover:text-brand">{l.label} ↗</a>
          ))}
        </div>
      )}
      {err && <div className="mt-1.5 text-[12px] text-down">{err}</div>}
    </div>
  );
}

function PreviewDialog({ artistId, onClose }) {
  const [data, setData] = useState(null);
  useEffect(() => { rapi('GET', `/artists/${artistId}/published`).then(setData); }, [artistId]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60" onMouseDown={onClose}>
      <div className="max-h-[85vh] w-[760px] overflow-y-auto border border-ink-line bg-ink-soft" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ink-line px-4 py-2.5">
          <div className="font-display text-sm uppercase tracking-wide text-bone">Public preview — published sections only</div>
          <button onClick={onClose} className="text-bone-dim hover:text-bone">✕</button>
        </div>
        {!data ? <div className="p-4 text-sm text-bone-dim">Loading…</div> : (
          <div className="space-y-3 p-4 text-[13px] text-bone">
            <p className="text-[12px] text-bone-dim">This is exactly what future public statistics pages may show. Nothing here is public yet.</p>
            {data.published_sections.length === 0 ? <div className="text-bone-dim">No section is published yet.</div> : (
              <>
                <div className="text-bone-dim">Published: {data.published_sections.map((s) => SECTION_LABELS[s]).join(', ')}</div>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(data.stats).map(([k, s]) => (
                    <div key={k} className="border border-ink-line bg-ink px-2.5 py-2">
                      <div className="text-[10px] uppercase tracking-wide text-bone-dim">{s.label}</div>
                      <div className="flex items-center justify-between"><span className="text-lg font-semibold">{s.display}</span><BasisTag basis={s.basis} /></div>
                    </div>
                  ))}
                </div>
                {Object.entries(data.sections).map(([sec, views]) => (
                  <div key={sec} className="text-[12px] text-bone-dim">{SECTION_LABELS[sec]}: {Object.entries(views).map(([v, r]) => `${r.length} ${v.replace(/_/g, ' ')}`).join(', ')}</div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── The workspace ────────────────────────────────────────────────────────────
export default function ArtistWorkspace() {
  const { id } = useParams();
  const artistId = Number(id);
  const navigate = useNavigate();
  const [admin, logout] = useAdmin();
  const [search, setSearch] = useSearchParams();
  const section = SECTION_LABELS[search.get('section')] ? search.get('section') : 'info';
  const [meta, setMeta] = useState(null);
  const [ws, setWs] = useState(null);
  const [error, setError] = useState(null);
  const [panel, setPanel] = useState(() => localStorage.getItem('research-panel') || 'totals');
  const [selected, setSelected] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [citing, setCiting] = useState(null);
  const [drill, setDrill] = useState(null); // {view: 'tracklist'|'chart_weeks', parent, title}
  const [preview, setPreview] = useState(false);
  const [linksOpen, setLinksOpen] = useState(false);

  useEffect(() => { loadMeta().then(setMeta).catch((e) => setError(e.message)); }, []);
  const reload = useCallback(() => rapi('GET', `/artists/${artistId}`).then(setWs).catch((e) => setError(e.message)), [artistId]);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { localStorage.setItem('research-panel', panel); }, [panel]);
  useEffect(() => { setDrill(null); setSelected([]); }, [section, artistId]);
  const changed = useCallback(() => { setRefreshKey((k) => k + 1); reload(); }, [reload]);
  const links = useMemo(() => (ws ? quickLinks(ws.artist, ws.external_ids) : []), [ws]);

  if (error) return <AdminLayout admin={admin} onLogout={logout} title="Research"><div className="text-down">{error}</div></AdminLayout>;
  if (!meta || !ws) return <AdminLayout admin={admin} onLogout={logout} title="Research"><div className="text-bone-dim">Loading workspace…</div></AdminLayout>;

  const { artist, sections, counts } = ws;
  const sec = sections[section];
  const views = meta.section_views[section];
  const go = (s) => setSearch({ section: s });
  const doneCount = Object.values(sections).filter((s) => s.status === 'complete').length;

  const rowActions = (view) => (row) => {
    if (view === 'discography') return <button onClick={() => setDrill({ view: 'tracklist', parent: row.release_id, title: `Tracklist · ${row.title}` })} className="text-bone-dim hover:text-brand">Tracklist{row.track_count ? ` (${row.track_count})` : ''}</button>;
    if (view === 'hot100' || view === 'billboard200') return <button onClick={() => setDrill({ view: 'chart_weeks', parent: row.id, title: `Weekly positions · ${row.work}` })} className="text-bone-dim hover:text-brand">Weekly{row.weekly_rows ? ` (${row.weekly_rows})` : ''}</button>;
    return null;
  };

  return (
    <AdminLayout
      admin={admin}
      onLogout={logout}
      title={artist.stage_name}
      subtitle={`${artist.kind}${artist.is_research_subject ? '' : ' · stub'} · ${doneCount}/${Object.keys(SECTION_LABELS).length} sections complete · last research ${artist.research_updated_at ? ago(artist.research_updated_at) : 'never'}`}
      actions={(
        <>
          {artist.overall_id ? (
            <Link to={`/admin/overalls/edit/${artist.overall_id}`} className="border border-ink-line px-2.5 py-1 text-[12px] text-bone-dim hover:text-bone" title="Subjective rating — kept separate from the verified facts">2K Overall: <b className="text-brand">{artist.overall_rating ?? '—'}</b></Link>
          ) : <span className="text-[12px] text-bone-dim">No 2K Overall</span>}
          <div className="relative">
            <button onClick={() => setLinksOpen((o) => !o)} className="border border-ink-line px-2.5 py-1 text-[12px] text-bone hover:border-brand/50">Research links ▾</button>
            {linksOpen && (
              <div className="absolute right-0 top-full z-40 mt-1 w-[320px] border border-ink-line bg-ink-raised p-2 shadow-2xl" onMouseLeave={() => setLinksOpen(false)}>
                {[...new Set(links.map((l) => l.group))].map((g) => (
                  <div key={g} className="mb-1.5">
                    <div className="px-1 text-[10px] font-semibold uppercase tracking-wide text-bone-dim">{g}</div>
                    {links.filter((l) => l.group === g).map((l) => <a key={l.key} href={l.url} target="_blank" rel="noreferrer noopener" className="block truncate px-1 py-0.5 text-[12px] text-bone hover:bg-ink-soft hover:text-brand">{l.label} ↗</a>)}
                  </div>
                ))}
                <div className="px-1 pt-1 text-[10px] text-bone-dim">Opens the sites for manual research; nothing is collected automatically.</div>
              </div>
            )}
          </div>
          <button onClick={() => download(`/artists/${artistId}/export.csv`, `${artist.slug}-statistics.csv`)} className="border border-ink-line px-2.5 py-1 text-[12px] text-bone hover:border-brand/50">Export CSV</button>
          <button onClick={() => setPreview(true)} className="border border-ink-line px-2.5 py-1 text-[12px] text-bone hover:border-brand/50">Preview published</button>
          <button onClick={() => navigate(`/admin/research/duplicates?artist=${artistId}`)} className="border border-ink-line px-2.5 py-1 text-[12px] text-bone-dim hover:text-bone">Merge…</button>
        </>
      )}
    >
      <Toasts />
      <div className="grid grid-cols-[190px_minmax(0,1fr)_340px] gap-3">
        {/* section rail */}
        <nav className="sticky top-[76px] self-start border border-ink-line bg-ink-soft">
          <div className="flex items-center gap-2 border-b border-ink-line p-2.5">
            {artist.image_url ? <img src={artist.image_url} alt="" className="h-10 w-10 object-cover" /> : <div className="h-10 w-10 bg-ink" />}
            <div className="min-w-0">
              <Link to="/admin/research" className="text-[10px] uppercase tracking-wide text-bone-dim hover:text-brand">← All artists</Link>
              <div className="flex gap-px pt-1">{Object.keys(SECTION_LABELS).map((k) => <span key={k} className={`h-1.5 w-2.5 ${DOT[sections[k].status]}`} />)}</div>
            </div>
          </div>
          {Object.keys(SECTION_LABELS).map((k, i) => {
            const s = sections[k];
            return (
              <button key={k} onClick={() => go(k)} className={`flex w-full items-center gap-2 border-l-2 px-2.5 py-2 text-left text-[13px] ${section === k ? 'border-brand bg-brand/10 text-bone' : 'border-transparent text-bone-dim hover:bg-ink hover:text-bone'}`}>
                <span className="w-4 text-[10px] text-bone-dim/60">{i + 1}</span>
                <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[s.status]}`} title={s.status.replace('_', ' ')} />
                <span className="min-w-0 flex-1 truncate">{SECTION_LABELS[k]}</span>
                {s.publish_status === 'published' && <span className="text-[9px] text-sky-300" title="Published">●</span>}
                {s.freshness === 'stale' && <span className="text-[10px] text-brand" title="Verification is getting old">⚠</span>}
                {s.verified_at && s.freshness !== 'stale' && <span className="text-[10px] text-up" title="Verified">✓</span>}
                <span className="text-[10px] tabular-nums text-bone-dim/70">{counts[k] || ''}</span>
              </button>
            );
          })}
          <div className="border-t border-ink-line p-2.5 text-[10px] leading-relaxed text-bone-dim">
            Keys: Enter edit · Tab next cell · Del clear · Ctrl+V paste rows · tick rows to verify or cite in bulk.
          </div>
        </nav>

        {/* main */}
        <div className="min-w-0 space-y-3">
          <SectionBar artistId={artistId} section={section} state={sec} links={links.filter((l) => l.sections.includes(section))} onChanged={changed} />
          {section === 'info' && (
            <>
              <InfoForm artist={artist} onSaved={changed} />
              <div className="flex items-center gap-2 text-[12px] text-bone-dim">
                <ImageStrip artist={artist} onChanged={changed} />
                {ws.former_slugs.length > 0 && <span>Former slugs: {ws.former_slugs.join(', ')}</span>}
              </div>
            </>
          )}
          {views.map((vk) => (
            <div key={`${vk}-${artistId}`}>
              {views.length > 1 && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[.14em] text-bone-dim">{meta.views[vk].label}</div>}
              <DataGrid
                meta={meta.views[vk]}
                view={vk}
                artistId={artistId}
                staleDays={sec.stale_after_days}
                rowActions={rowActions(vk)}
                onChanged={changed}
                onSelection={setSelected}
                onShowCitations={setCiting}
                height={views.length > 1 ? 'max-h-[34vh]' : 'max-h-[58vh]'}
                emptyHint={section === 'hot100' || section === 'billboard200' ? 'No runs yet. Type a title (it must be among this artist’s songs/releases, or choose “create it”), or paste rows: Title · Debut · Debut # · Peak · Peak date · Weeks…' : 'No rows yet — type in the bottom row or paste from a spreadsheet.'}
              />
            </div>
          ))}
          {drill && (
            <div className="border border-brand/30 p-2">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="text-[12px] font-semibold uppercase tracking-wide text-brand">{drill.title}</div>
                <button onClick={() => setDrill(null)} className="text-[12px] text-bone-dim hover:text-bone">Close</button>
              </div>
              {drill.view === 'chart_weeks' && <p className="mb-1.5 text-[11px] text-bone-dim">Set the run’s Basis to “weekly” to derive debut, peak, weeks and weeks at No. 1 from these rows.</p>}
              <DataGrid key={`${drill.view}-${drill.parent}`} meta={meta.views[drill.view]} view={drill.view} artistId={artistId} parent={drill.parent} onChanged={changed} onShowCitations={setCiting} height="max-h-[40vh]" />
            </div>
          )}
        </div>

        {/* side panel */}
        <aside className="sticky top-[76px] self-start border border-ink-line bg-ink-soft">
          <div className="grid grid-cols-4 border-b border-ink-line text-[11px] font-semibold uppercase tracking-wide">
            {[['totals', 'Totals'], ['sources', `Sources${selected.length ? ` (${selected.length})` : ''}`], ['notes', `Notes (${ws.notes.length})`], ['activity', 'History']].map(([k, label]) => (
              <button key={k} onClick={() => setPanel(k)} className={`px-1 py-2 ${panel === k ? 'bg-brand/10 text-brand' : 'text-bone-dim hover:text-bone'}`}>{label}</button>
            ))}
          </div>
          <div className="max-h-[calc(100vh-140px)] overflow-y-auto">
            {panel === 'totals' && <StatsPanel artistId={artistId} refreshKey={refreshKey} sectionLabels={SECTION_LABELS} />}
            {panel === 'sources' && <SourcesPanel artistId={artistId} selected={selected} refreshKey={refreshKey} onCited={changed} />}
            {panel === 'notes' && <NotesPanel artistId={artistId} notes={ws.notes} section={section} onChanged={reload} />}
            {panel === 'activity' && <ActivityPanel artistId={artistId} refreshKey={refreshKey} />}
          </div>
        </aside>
      </div>
      {citing && <CitationsDialog row={citing} artistId={artistId} onClose={() => setCiting(null)} onChanged={changed} />}
      {preview && <PreviewDialog artistId={artistId} onClose={() => setPreview(false)} />}
    </AdminLayout>
  );
}
