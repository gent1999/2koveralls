import { useCallback, useEffect, useState } from 'react';
import { rapi } from './api';

const ago = (d) => {
  if (!d) return '';
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(d).toISOString().slice(0, 10);
};
export { ago };

export const BASIS = {
  confirmed: ['Confirmed', 'text-up border-up/40', 'Section complete and verified — this is the full figure (0 means a confirmed zero).'],
  complete: ['Complete', 'text-bone border-ink-line', 'Section marked complete but not yet verified.'],
  aggregate: ['Aggregate', 'text-sky-300 border-sky-400/40', 'A cited total entered while the detail records are still incomplete; never added to the detail.'],
  partial: ['Partial', 'text-brand border-brand/40', 'Research in progress: at least this many.'],
  unknown: ['Unknown', 'text-bone-dim border-ink-line', 'Not researched yet — not the same as zero.'],
};
export function BasisTag({ basis }) {
  const [label, cls, title] = BASIS[basis] || BASIS.unknown;
  return <span title={title} className={`border px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide ${cls}`}>{label}</span>;
}

// ── Totals ───────────────────────────────────────────────────────────────────
export function StatsPanel({ artistId, refreshKey, sectionLabels }) {
  const [data, setData] = useState(null);
  useEffect(() => { rapi('GET', `/artists/${artistId}/stats`).then(setData).catch(() => setData(null)); }, [artistId, refreshKey]);
  if (!data) return <div className="p-4 text-sm text-bone-dim">Loading totals…</div>;
  const bySection = {};
  for (const s of Object.values(data.stats)) (bySection[s.section] ||= []).push(s);
  return (
    <div className="space-y-4 p-3">
      <p className="text-[11px] leading-relaxed text-bone-dim">
        Calculated from the records. Lead and featured are counted separately; producer-only credits never count as performing.
        Unknown is never shown as zero.
      </p>
      {Object.entries(bySection).map(([sec, list]) => (
        <div key={sec}>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-[.14em] text-bone-dim">{sectionLabels[sec] || sec}</div>
          <div className="divide-y divide-ink-line border border-ink-line">
            {list.map((s) => (
              <div key={s.key} className="flex items-center gap-2 bg-ink px-2.5 py-1.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] text-bone">{s.label}</div>
                  <div className="truncate text-[10px] text-bone-dim">
                    {s.lead !== undefined && s.featured !== undefined && s.detail_total ? `${s.lead} lead · ${s.featured} featured` : null}
                    {s.other_roles ? ` · +${s.other_roles} in other roles` : ''}
                    {s.including_groups !== undefined ? ` · ${s.including_groups} incl. groups` : ''}
                    {s.basis === 'aggregate' && s.aggregate ? `aggregate as of ${s.aggregate.as_of} · ${s.detail_total} detailed` : ''}
                    {s.unverified_rows ? ` · ${s.unverified_rows} unverified` : ''}
                    {s.incomplete_rows ? ` · ${s.incomplete_rows} missing values` : ''}
                  </div>
                </div>
                <div className="text-right text-[15px] font-semibold tabular-nums text-bone">{s.display}</div>
                <BasisTag basis={s.basis} />
              </div>
            ))}
          </div>
        </div>
      ))}
      {data.sales.best_first_week && (
        <div className="border border-ink-line bg-ink px-2.5 py-2 text-[12px] text-bone">
          Best first week: <b>{Number(data.sales.best_first_week.equivalent_units).toLocaleString()}</b> units — {data.sales.best_first_week.title}
        </div>
      )}
      {data.streaming.latest.length > 0 && (
        <div className="border border-ink-line bg-ink px-2.5 py-2 text-[12px] text-bone">
          {data.streaming.latest.map((x) => (
            <div key={`${x.platform}${x.metric}${x.territory}`}>{x.platform} {x.metric.replace(/_/g, ' ')}: <b>{Number(x.value).toLocaleString()}</b> <span className="text-bone-dim">({x.measured_on})</span></div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Sources ──────────────────────────────────────────────────────────────────
const KINDS = ['chart_archive', 'certification_db', 'award_db', 'press', 'label', 'platform', 'interview', 'database', 'other'];
const blankSource = () => ({ url: '', title: '', publisher: '', source_kind: 'other', accessed_on: new Date().toISOString().slice(0, 10) });

export function SourcesPanel({ artistId, selected, refreshKey, onCited }) {
  const [sources, setSources] = useState([]);
  const [form, setForm] = useState(blankSource);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => rapi('GET', `/artists/${artistId}/sources`).then((d) => setSources(d.sources)).catch(() => {}), [artistId]);
  useEffect(() => { load(); }, [load, refreshKey]);
  const targets = selected.filter((r) => r._entity_type).map((r) => ({ entity_type: r._entity_type, entity_id: r._entity_id }));
  const cite = async (source, extraTargets = []) => {
    const all = [...targets, ...extraTargets];
    if (!all.length) { setMsg({ err: true, text: 'Select rows in the grid first (checkboxes), or cite the artist profile.' }); return; }
    setBusy(true);
    try {
      const d = await rapi('POST', '/citations/bulk', { artist_id: artistId, source, targets: all });
      setMsg({ text: `Cited on ${d.added} record(s)${d.already_cited ? ` (${d.already_cited} already cited)` : ''}.` });
      setForm(blankSource()); load(); onCited?.();
    } catch (e) { setMsg({ err: true, text: e.message }); }
    setBusy(false);
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const input = 'w-full border border-ink-line bg-ink px-2 py-1 text-[12px] text-bone outline-none focus:border-brand/60';
  return (
    <div className="space-y-3 p-3">
      <div className="space-y-1.5 border border-ink-line bg-ink p-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-bone-dim">Assign a source</div>
        <input value={form.url} onChange={set('url')} placeholder="https://… (source URL)" className={input} />
        <input value={form.title} onChange={set('title')} placeholder="Title (optional)" className={input} />
        <div className="flex gap-1.5">
          <input value={form.publisher} onChange={set('publisher')} placeholder="Publisher" className={input} />
          <select value={form.source_kind} onChange={set('source_kind')} className={input}>
            {KINDS.map((k) => <option key={k} value={k}>{k.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 text-[11px] text-bone-dim">Accessed <input type="date" value={form.accessed_on} onChange={set('accessed_on')} className={input} /></label>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button disabled={busy || !form.url} onClick={() => cite(form)} className="border border-brand/50 bg-brand/10 px-2 py-1 text-[12px] font-medium text-brand hover:bg-brand/20 disabled:opacity-40">
            Cite on {targets.length} selected row{targets.length === 1 ? '' : 's'}
          </button>
          <button disabled={busy || !form.url} onClick={() => cite(form, [{ entity_type: 'artists', entity_id: artistId }])} className="border border-ink-line px-2 py-1 text-[12px] text-bone-dim hover:text-bone disabled:opacity-40">
            + artist profile
          </button>
        </div>
        {msg && <div className={`text-[11px] ${msg.err ? 'text-down' : 'text-up'}`}>{msg.text}</div>}
      </div>
      <div>
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-bone-dim">Sources in this research ({sources.length})</div>
        <div className="space-y-1.5">
          {sources.map((s) => (
            <div key={s.id} className="border border-ink-line bg-ink p-2">
              <a href={s.url} target="_blank" rel="noreferrer noopener" className="block truncate text-[12px] text-bone hover:text-brand">{s.title || s.url}</a>
              <div className="truncate text-[10px] text-bone-dim">{s.publisher ? `${s.publisher} · ` : ''}{s.source_kind.replace(/_/g, ' ')} · {s.citations} citation{s.citations === 1 ? '' : 's'} · accessed {s.accessed_on || '—'}</div>
              <button onClick={() => cite({ id: s.id })} disabled={busy} className="mt-1 text-[11px] text-brand/80 hover:text-brand disabled:opacity-40">Cite on selected ({targets.length})</button>
            </div>
          ))}
          {!sources.length && <div className="text-[12px] text-bone-dim">No sources yet.</div>}
        </div>
      </div>
    </div>
  );
}

export function CitationsDialog({ row, artistId, onClose, onChanged }) {
  const [list, setList] = useState(null);
  const load = useCallback(() => rapi('GET', `/citations?entity_type=${row._entity_type}&entity_id=${row._entity_id}`).then((d) => setList(d.citations)), [row]);
  useEffect(() => { load(); }, [load]);
  const remove = async (id) => { await rapi('DELETE', `/citations/${id}?artist_id=${artistId}`); load(); onChanged?.(); };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60" onMouseDown={onClose}>
      <div className="w-[560px] border border-ink-line bg-ink-soft" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ink-line px-4 py-2.5">
          <div className="font-display text-sm uppercase tracking-wide text-bone">Sources · {row.title || row.work || row.release || row.alias || row.label || `#${row.id}`}</div>
          <button onClick={onClose} className="text-bone-dim hover:text-bone">✕</button>
        </div>
        <div className="max-h-[60vh] space-y-2 overflow-y-auto p-4">
          {list === null ? <div className="text-sm text-bone-dim">Loading…</div> : list.length === 0 ? (
            <div className="text-sm text-down/80">No source yet. Select the row and assign one from the Sources panel.</div>
          ) : list.map((c) => (
            <div key={c.id} className="flex items-start gap-3 border border-ink-line bg-ink p-2">
              <div className="min-w-0 flex-1">
                <a href={c.url} target="_blank" rel="noreferrer noopener" className="block truncate text-[13px] text-bone hover:text-brand">{c.title || c.url}</a>
                <div className="text-[11px] text-bone-dim">{c.publisher || ''} {c.field ? `· supports: ${c.field}` : ''} · cited {c.cited_on}{c.note ? ` · ${c.note}` : ''}</div>
              </div>
              <button onClick={() => remove(c.id)} className="text-xs text-bone-dim hover:text-down">Remove</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Notes ────────────────────────────────────────────────────────────────────
export function NotesPanel({ artistId, notes, section, onChanged }) {
  const [body, setBody] = useState('');
  const [scoped, setScoped] = useState(true);
  const add = async () => {
    if (!body.trim()) return;
    await rapi('POST', `/artists/${artistId}/notes`, { body, section: scoped ? section : null });
    setBody(''); onChanged();
  };
  const pin = async (n) => { await rapi('PATCH', `/artists/${artistId}/notes/${n.id}`, { pinned: !n.pinned }); onChanged(); };
  const del = async (n) => { if (window.confirm('Delete this note?')) { await rapi('DELETE', `/artists/${artistId}/notes/${n.id}`); onChanged(); } };
  return (
    <div className="space-y-3 p-3">
      <div className="border border-ink-line bg-ink p-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) add(); }}
          rows={3}
          placeholder="Research note… (Ctrl+Enter to add)"
          className="w-full resize-y bg-transparent text-[12px] text-bone outline-none"
        />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-[11px] text-bone-dim"><input type="checkbox" checked={scoped} onChange={(e) => setScoped(e.target.checked)} className="accent-brand" /> only this section</label>
          <button onClick={add} className="border border-brand/50 px-2 py-0.5 text-[12px] text-brand hover:bg-brand/10">Add note</button>
        </div>
      </div>
      {notes.map((n) => (
        <div key={n.id} className={`border p-2 ${n.pinned ? 'border-brand/40 bg-brand/[.05]' : 'border-ink-line bg-ink'}`}>
          <div className="whitespace-pre-wrap text-[12px] text-bone">{n.body}</div>
          <div className="mt-1 flex items-center gap-2 text-[10px] text-bone-dim">
            {n.section ? <span className="uppercase tracking-wide">{n.section}</span> : <span>general</span>} · {ago(n.created_at)}
            <button onClick={() => pin(n)} className="ml-auto hover:text-brand">{n.pinned ? 'Unpin' : 'Pin'}</button>
            <button onClick={() => del(n)} className="hover:text-down">Delete</button>
          </div>
        </div>
      ))}
      {!notes.length && <div className="text-[12px] text-bone-dim">No notes yet.</div>}
    </div>
  );
}

// ── Activity ─────────────────────────────────────────────────────────────────
const ENTITY_LABEL = {
  artists: 'artist', artist_aliases: 'alias', artist_genres: 'genre', artist_images: 'image', artist_links: 'link', artist_external_ids: 'external id',
  group_memberships: 'membership', labels: 'label', artist_label_affiliations: 'label affiliation', releases: 'release', release_credits: 'release credit',
  songs: 'song', song_credits: 'song credit', release_tracks: 'track', release_labels: 'release label', chart_entries: 'chart run', chart_weeks: 'chart week',
  award_nominations: 'nomination', award_nomination_recipients: 'nominee', honor_recipients: 'honor', certifications: 'certification', release_sales_reports: 'sales report',
  streaming_snapshots: 'streaming snapshot', artist_aggregate_stats: 'aggregate', research_sections: 'section', research_notes: 'note',
  sources: 'source', source_citations: 'citation',
};
const HIDE = new Set(['id', 'created_at', 'updated_at', 'normalized', 'normalized_name', 'normalized_title', 'normalized_url', 'work_key', 'subject_key', 'dedupe_key', 'primary_artist_key', 'nominee_key', 'stint_key', 'report_key']);
const short = (v) => (v === null || v === undefined ? '∅' : typeof v === 'object' ? JSON.stringify(v) : String(v).length > 60 ? `${String(v).slice(0, 57)}…` : String(v));

export function ActivityList({ items, showArtist = false }) {
  return (
    <div className="divide-y divide-ink-line">
      {items.map((a) => {
        const label = ENTITY_LABEL[a.entity_type] || a.entity_type;
        const changes = a.action === 'update' ? Object.entries(a.changes || {}).filter(([k]) => !HIDE.has(k)) : [];
        const name = a.changes && (a.changes.title || a.changes.stage_name || a.changes.alias || a.changes.name || a.changes.url);
        return (
          <div key={a.id} className="px-3 py-2">
            <div className="flex items-baseline gap-2 text-[12px]">
              <span className={a.action === 'insert' ? 'text-up' : a.action === 'delete' ? 'text-down' : 'text-brand'}>{a.action === 'insert' ? 'Added' : a.action === 'delete' ? 'Deleted' : 'Changed'}</span>
              <span className="text-bone">{label}{name && a.action !== 'update' ? ` “${short(name)}”` : ''}</span>
              <span className="text-bone-dim">#{a.entity_id}</span>
              {showArtist && a.artist && <span className="truncate text-bone-dim">· {a.artist}</span>}
              <span className="ml-auto shrink-0 text-[10px] text-bone-dim">{a.admin || 'system'} · {ago(a.occurred_at)}</span>
            </div>
            {changes.length > 0 && (
              <div className="mt-0.5 space-y-0.5 text-[11px] text-bone-dim">
                {changes.slice(0, 6).map(([k, [o, n]]) => (
                  <div key={k} className="truncate"><span className="text-bone-dim/70">{k.replace(/_/g, ' ')}:</span> <span className="line-through decoration-down/60">{short(o)}</span> → <span className="text-bone">{short(n)}</span></div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {!items.length && <div className="px-3 py-3 text-[12px] text-bone-dim">No activity yet.</div>}
    </div>
  );
}

export function ActivityPanel({ artistId, refreshKey }) {
  const [items, setItems] = useState([]);
  const [more, setMore] = useState(true);
  const load = useCallback(async (before) => {
    const d = await rapi('GET', `/activity?artist_id=${artistId}&limit=50${before ? `&before=${before}` : ''}`);
    setItems((cur) => (before ? [...cur, ...d.activity] : d.activity));
    setMore(d.activity.length === 50);
  }, [artistId]);
  useEffect(() => { load(); }, [load, refreshKey]);
  return (
    <div>
      <ActivityList items={items} />
      {more && items.length > 0 && <button onClick={() => load(items[items.length - 1].id)} className="w-full py-2 text-[12px] text-bone-dim hover:text-bone">Load older</button>}
    </div>
  );
}
