import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { rapi, ApiError } from './api';

// ── Spreadsheet grid for one research view ──────────────────────────────────
// * Click / arrows / Tab / Enter navigate; typing starts editing; Esc cancels.
// * Every committed cell autosaves its row (optimistic concurrency).
// * The bottom row is a draft: it saves as soon as the required cells are filled;
//   unsaved drafts survive reloads (localStorage) until saved or discarded.
// * Paste (Ctrl+V) multi-row TSV from a spreadsheet: a header row is matched to
//   columns by label; otherwise columns are filled from the selected cell.
//   Existing rows are updated, extra rows are created in one bulk request;
//   rows that fail stay as drafts with their error.

const NUMERIC = new Set(['int', 'count', 'decimal']);
const VSTYLE = {
  verified: 'text-up',
  unverified: 'text-bone-dim',
  disputed: 'text-down',
};
const fmtNum = (v) => (v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('en-US'));
const isoDay = (v) => (v ? String(v).slice(0, 10) : '');
const draftKeyOf = (artistId, view, parent) => `research-drafts:${artistId}:${view}:${parent || ''}`;
let draftSeq = 0;
const newDraft = (values = {}) => ({ key: `d${Date.now()}-${(draftSeq += 1)}`, values, error: null });

function display(col, row) {
  if (col.type === 'ref' && row[`${col.key}__label`]) return row[`${col.key}__label`];
  const v = row[col.key];
  if (v === null || v === undefined) return '';
  if (col.type === 'bool') return v ? '✓' : '';
  if (NUMERIC.has(col.type)) return col.key === 'year' ? String(v) : fmtNum(v); // years: 2018, not 2,018
  if (col.key === 'verified_at') return isoDay(v);
  if (col.type === 'enum') return String(v).replace(/_/g, ' ');
  return String(v);
}

// Focus a new editor. Started by typing a character: caret after it (selecting
// it would make the next keystroke replace it). Opened with Enter/F2/double
// click: select the existing value so typing replaces it.
const focusEditor = (el, typed) => {
  if (!el) return;
  el.focus();
  if (typed && el.setSelectionRange) { const n = el.value.length; el.setSelectionRange(n, n); } else el.select?.();
};
// Same rules as the server's research_normalize(), for exact-match checks.
const normName = (t) => String(t ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/['.]/g, '').replace(/&/g, ' and ')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Same rules as research_title_key() (song/release identity): symbols such as
// # $ + ! ? are kept as their own tokens, so "#NDA" never matches "NDA".
const titleKey = (t) => String(t ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/['.]/g, '').replace(/&/g, ' and ')
  .replace(/([^\p{L}\p{N}\s,:;()[\]{}/\\|"_-])/gu, ' $1 ').replace(/[\s,:;()[\]{}/\\|"_-]+/g, ' ').trim();
const TYPED = Number.MAX_SAFE_INTEGER; // highlight = "use as typed"

// ── Reference picker (search as you type) ───────────────────────────────────
// Enter/Tab never silently swaps what was typed for a similar record (e.g.
// "A Love Letter To You 3" → "…4"): the default is an exact name match, else
// (names only, not songs/releases) a suggestion that starts with the typed
// text, else the text as typed. Arrow keys still pick any suggestion.
function RefEditor({ col, initial, typed, row, artistId, workType, onCommit, onCancel }) {
  const [text, setText] = useState(initial ?? '');
  const [results, setResults] = useState({ q: '', list: [] });
  const [hi, setHi] = useState(TYPED);
  const inputRef = useRef(null);
  useEffect(() => { focusEditor(inputRef.current, typed); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const isWork = col.ref === 'work' || col.ref === 'song' || col.ref === 'release';
  const defaultHi = (list, q) => {
    const norm = isWork ? titleKey : normName;
    const k = norm(q);
    // Songs/releases: only one already credited to this artist (r.mine). Another
    // artist's work with the same title is never picked by default.
    const exact = list.findIndex((r) => (!isWork || r.mine) && (norm(r.label) === k || norm(String(r.label).replace(/\s*[([][^)\]]*[)\]]$/, '')) === k));
    if (exact >= 0) return exact;
    if (!isWork && k && list.length && normName(list[0].label).startsWith(k)) return 0;
    return TYPED;
  };
  useEffect(() => {
    const qs = text.trim();
    if (!qs) { setResults({ q: '', list: [] }); return undefined; }
    const ref = col.ref === 'work' ? 'work' : col.ref;
    const params = new URLSearchParams({ q: qs, artist_id: String(artistId) });
    if (ref === 'work') params.set('work_type', workType || row.work_type || row.subject_type || 'song');
    // Categories and programs belong to an organization: search within the
    // row's organization, whether it was picked (id) or typed (name). A typed
    // organization that does not exist yet matches nothing, so the name is
    // used as typed and the program is created under that organization.
    if (col.ref === 'award_category' || col.ref === 'honor_program') {
      const org = row.organization;
      if (typeof org === 'number') params.set('org_id', String(org));
      else if (col.ref === 'honor_program' && typeof org === 'string' && org.trim()) params.set('org', org.trim());
      else if (row.organization_id && org !== null && org !== '') params.set('org_id', row.organization_id);
    }
    const t = setTimeout(() => {
      rapi('GET', `/lookup/${ref}?${params}`).then((d) => { const list = d.results || []; setResults({ q: qs, list }); setHi(defaultHi(list, qs)); }).catch(() => setResults({ q: qs, list: [] }));
    }, 180);
    return () => clearTimeout(t);
  }, [text, col.ref, artistId, workType, row.work_type, row.subject_type, row.organization_id, row.organization]);
  // suggestions for older text (search still running) are shown, never auto-picked
  const list = results.list;
  const fresh = results.q === text.trim();
  const pick = (r) => onCommit(r ? r.id : text.trim() || null, r ? r.label : text);
  return (
    <div className="relative">
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => { setText(e.target.value); setHi(TYPED); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => (h >= list.length ? 0 : h + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(Math.min(h, list.length) - 1, 0)); }
          else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(fresh && hi < list.length ? list[hi] : null); }
          else if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
          e.stopPropagation();
        }}
        onBlur={() => setTimeout(() => onCancel(), 150)}
        className="h-full w-full bg-ink px-2 py-1 text-[13px] text-bone outline-none ring-1 ring-brand"
      />
      {text.trim() && (
        <div className="absolute left-0 top-full z-40 mt-0.5 max-h-72 w-[340px] overflow-y-auto border border-ink-line bg-ink-raised shadow-2xl">
          {list.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); pick(r); }}
              className={`flex w-full items-baseline justify-between gap-3 px-2.5 py-1.5 text-left text-[13px] ${i === hi ? 'bg-brand/15 text-bone' : 'text-bone-dim hover:bg-ink-soft'}`}
            >
              <span className="truncate">{r.label}{r.mine ? <span className="ml-1.5 text-[10px] text-brand">credited</span> : null}</span>
              <span className="shrink-0 truncate text-[11px] text-bone-dim/70">{r.hint} · #{r.id}</span>
            </button>
          ))}
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); pick(null); }}
            className={`block w-full px-2.5 py-1.5 text-left text-[12px] ${hi >= list.length ? 'bg-brand/15 text-bone' : 'text-bone-dim hover:bg-ink-soft'}`}
          >
            Use “{text.trim()}” as typed {['artist', 'label', 'genre', 'award_org', 'award_category', 'honor_org', 'honor_program'].includes(col.ref) ? '(matched or created by name)' : '(matched by title)'}
          </button>
        </div>
      )}
    </div>
  );
}

function CellEditor({ col, initial, typed, row, artistId, workType, onCommit: commit, onCancel: cancel }) {
  const ref = useRef(null);
  const done = useRef(false);
  const onCommit = (...a) => { if (done.current) return; done.current = true; commit(...a); };
  const onCancel = () => { if (done.current) return; done.current = true; cancel(); };
  const [val, setVal] = useState(initial ?? '');
  useEffect(() => { if (col.type !== 'ref') focusEditor(ref.current, typed); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (col.type === 'ref') return <RefEditor col={col} initial={initial} typed={typed} row={row} artistId={artistId} workType={workType} onCommit={onCommit} onCancel={onCancel} />;
  const keys = (e) => {
    if (e.key === 'Enter' && !(col.type === 'longtext' && e.shiftKey)) { e.preventDefault(); onCommit(val, val, e.key); }
    else if (e.key === 'Tab') { e.preventDefault(); onCommit(val, val, e.shiftKey ? 'ShiftTab' : 'Tab'); }
    else if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
    e.stopPropagation();
  };
  if (col.type === 'enum') {
    return (
      <select
        ref={ref}
        value={val}
        onChange={(e) => onCommit(e.target.value || null, e.target.value)}
        onKeyDown={keys}
        onBlur={onCancel}
        className="h-full w-full bg-ink px-1.5 text-[13px] text-bone outline-none ring-1 ring-brand"
      >
        <option value="">—</option>
        {col.options.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
      </select>
    );
  }
  return (
    <input
      ref={ref}
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onKeyDown={keys}
      onBlur={() => onCommit(val, val, 'blur')}
      placeholder={col.type === 'pdate' ? `YYYY / YYYY-MM / YYYY-MM-DD${col.present ? ' / present' : ''}` : col.type === 'date' ? 'YYYY-MM-DD' : ''}
      className={`h-full w-full bg-ink px-2 py-1 text-[13px] text-bone outline-none ring-1 ring-brand ${NUMERIC.has(col.type) ? 'text-right tabular-nums' : ''}`}
    />
  );
}

// ── Row status dot ───────────────────────────────────────────────────────────
function StatusDot({ state }) {
  if (!state) return null;
  const map = {
    saving: ['bg-brand animate-pulse', 'Saving…'],
    saved: ['bg-up', 'Saved'],
    error: ['bg-down', state.message || 'Error'],
    draft: ['bg-bone-dim', state.message || 'Draft — not saved yet'],
  };
  const [cls, title] = map[state.status] || map.draft;
  return <span title={title} className={`inline-block h-2 w-2 rounded-full ${cls}`} />;
}

export default function DataGrid({
  meta, view, artistId, parent = null, staleDays = 365, options = {}, rowActions, onChanged, onSelection, onShowCitations, emptyHint, height = 'max-h-[62vh]',
}) {
  const columns = meta.columns;
  const workType = view === 'hot100' ? 'song' : view === 'billboard200' ? 'release' : null;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [drafts, setDrafts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(draftKeyOf(artistId, view, parent)) || '[]'); } catch { return []; }
  });
  const [blank, setBlank] = useState(() => newDraft());
  const [sel, setSel] = useState({ r: 0, c: 0 });
  const [editing, setEditing] = useState(null);
  const [rowState, setRowState] = useState({});
  const [checked, setChecked] = useState(() => new Set());
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState(0);
  const wrapRef = useRef(null);
  const draftStore = draftKeyOf(artistId, view, parent);

  useEffect(() => { localStorage.setItem(draftStore, JSON.stringify(drafts.filter((d) => Object.keys(d.values).length))); }, [drafts, draftStore]);
  useEffect(() => { onSelection?.(rows.filter((r) => checked.has(r.id))); }, [checked, rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await rapi('GET', `/artists/${artistId}/views/${view}${parent ? `?parent=${parent}` : ''}`);
      setRows(d.rows); setLoadError(null);
    } catch (e) { setLoadError(e.message); }
    setLoading(false);
  }, [artistId, view, parent]);
  useEffect(() => { load(); }, [load]);
  // Keep the selected cell visible; the scroll padding keeps it clear of the
  // frozen columns and the sticky header.
  useEffect(() => {
    wrapRef.current?.querySelector(`[data-cell="${sel.r}:${sel.c}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [sel.r, sel.c]);

  const visibleRows = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return rows;
    return rows.filter((r) => columns.some((c) => String(r[c.key] ?? '').toLowerCase().includes(f)));
  }, [rows, filter, columns]);
  // all display rows: saved rows, then drafts, then the blank entry row
  const allRows = useMemo(() => [
    ...visibleRows.map((r) => ({ kind: 'row', key: `r${r.id}`, row: r })),
    ...drafts.map((d) => ({ kind: 'draft', key: d.key, draft: d, row: d.values })),
    { kind: 'blank', key: blank.key, draft: blank, row: blank.values },
  ], [visibleRows, drafts, blank]);
  const editable = (c) => !c.readOnly;
  // A column the server limits to some rows (onlyWhen), e.g. "Primary artist"
  // only where Credit is featured. Paste mapping stays column-level (the server
  // checks those rows); typing, Delete and single-cell paste check the row.
  const allowedAt = (c, row) => {
    const w = c.onlyWhen;
    if (!w) return true;
    const v = row?.[w.key] ?? w.default;
    return w.values ? w.values.includes(v) : !(w.not || []).includes(v);
  };
  const editableAt = (c, row) => editable(c) && allowedAt(c, row);
  const required = columns.filter((c) => c.required).map((c) => c.key);
  const missingRequired = (values) => required.filter((k) => values[k] === undefined || values[k] === null || values[k] === '');

  const track = (key, state) => setRowState((s) => ({ ...s, [key]: state }));
  const run = async (fn) => { setBusy((b) => b + 1); try { return await fn(); } finally { setBusy((b) => b - 1); } };

  // ── saving ────────────────────────────────────────────────────────────────
  const describe = (e) => {
    const b = e instanceof ApiError ? e.body : {};
    if (b.code === 'possible_duplicate' || b.code === 'ambiguous') return { message: e.message, candidates: b.candidates, code: b.code, field: b.field };
    if (b.fields) return { message: e.message, fields: b.fields };
    return { message: e.message, code: b.code, existingId: b.id };
  };

  const saveExisting = (row, patch) => run(async () => {
    const key = `r${row.id}`;
    track(key, { status: 'saving' });
    try {
      const d = await rapi('PATCH', `/artists/${artistId}/views/${view}/${row.id}${parent ? `?parent=${parent}` : ''}`,
        { row: patch, options: { ...options, expected_updated_at: row.updated_at } });
      setRows((rs) => rs.map((r) => (r.id === row.id ? d.row : r)));
      track(key, { status: 'saved' });
      onChanged?.();
    } catch (e) {
      const info = describe(e);
      if (e.body?.code === 'stale' && e.body.row) setRows((rs) => rs.map((r) => (r.id === row.id ? e.body.row : r)));
      track(key, { status: 'error', ...info });
    }
  });

  const saveDraft = (draft, extraOptions = {}) => run(async () => {
    const missing = missingRequired(draft.values);
    if (missing.length) {
      track(draft.key, { status: 'draft', message: `Needs ${missing.map((k) => columns.find((c) => c.key === k)?.label || k).join(', ')}` });
      return;
    }
    track(draft.key, { status: 'saving' });
    try {
      const d = await rapi('POST', `/artists/${artistId}/views/${view}${parent ? `?parent=${parent}` : ''}`, { row: draft.values, options: { ...options, ...extraOptions } });
      setRows((rs) => [...rs, d.row]);
      setDrafts((ds) => ds.filter((x) => x.key !== draft.key));
      setRowState((s) => { const n = { ...s }; delete n[draft.key]; n[`r${d.row.id}`] = { status: 'saved' }; return n; });
      onChanged?.();
    } catch (e) {
      track(draft.key, { status: 'error', ...describe(e) });
    }
  });

  const commitCell = (entry, col, value, label) => {
    const v = typeof value === 'string' ? value.trim() : value;
    if (entry.kind === 'row') {
      const cur = entry.row[col.type === 'ref' ? `${col.key}_id` : col.key];
      if (String(cur ?? '') === String(v ?? '') || (col.type !== 'ref' && display(col, entry.row) === String(v ?? ''))) return;
      setRows((rs) => rs.map((r) => (r.id === entry.row.id ? { ...r, [col.key]: v } : r)));
      saveExisting(entry.row, { [col.key]: v === '' ? null : v });
      return;
    }
    const values = { ...entry.draft.values };
    if (v === '' || v === null) { delete values[col.key]; delete values[`${col.key}__label`]; } else values[col.key] = v;
    if (col.type === 'ref' && typeof v === 'number' && label) values[`${col.key}__label`] = label;
    const updated = { ...entry.draft, values };
    if (entry.kind === 'blank') {
      if (!Object.keys(values).length) return;
      setDrafts((ds) => [...ds, updated]);
      setBlank(newDraft());
    } else {
      setDrafts((ds) => ds.map((d) => (d.key === updated.key ? updated : d)));
    }
    saveDraft(updated);
  };

  // ── paste ─────────────────────────────────────────────────────────────────
  const onPaste = async (e) => {
    if (editing) return;
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;
    e.preventDefault();
    const lines = text.replace(/\r/g, '').split('\n');
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const grid = lines.map((l) => l.split('\t'));
    const edCols = columns.filter(editable);
    let mapping;
    const norm = (s) => String(s).trim().toLowerCase().replace(/[^a-z0-9#×]+/g, ' ').trim();
    const head = grid[0].map((h) => edCols.find((c) => norm(c.label) === norm(h) || norm(c.key) === norm(h)));
    if (grid.length > 1 && head.filter(Boolean).length >= Math.max(1, Math.ceil(grid[0].length / 2))) {
      mapping = head; grid.shift();
    } else {
      const start = Math.max(0, edCols.indexOf(columns[sel.c]));
      mapping = grid[0].map((_, i) => edCols[start + i]);
    }
    const toValues = (cells) => Object.fromEntries(cells.map((v, i) => [mapping[i]?.key, v.trim()]).filter(([k, v]) => k && v !== ''));
    if (grid.length === 1 && grid[0].length === 1 && allRows[sel.r]) { // a single value: edit the selected cell
      const col = columns[sel.c];
      if (editableAt(col, allRows[sel.r].row)) commitCell(allRows[sel.r], col, grid[0][0]);
      return;
    }
    const startRow = allRows[sel.r]?.kind === 'row' ? sel.r : allRows.length;
    const updates = []; const creates = [];
    grid.forEach((cells, i) => {
      const target = allRows[startRow + i];
      if (target?.kind === 'row') updates.push([target.row, toValues(cells)]);
      else creates.push(toValues(cells));
    });
    if (updates.length && !window.confirm(`Paste will overwrite cells in ${updates.length} existing row(s)${creates.length ? ` and add ${creates.length} new row(s)` : ''}. Continue?`)) return;
    for (const [row, values] of updates) await saveExisting(row, values); // eslint-disable-line no-await-in-loop
    if (creates.length) {
      await run(async () => {
        try {
          const d = await rapi('POST', `/artists/${artistId}/views/${view}/bulk${parent ? `?parent=${parent}` : ''}`, { rows: creates, options });
          setRows(d.rows);
          const failed = d.results.filter((r) => !r.ok).map((r) => {
            const dr = newDraft(creates[r.index]);
            track(dr.key, { status: 'error', message: r.message, candidates: r.candidates, code: r.code, field: r.field, fields: r.fields });
            return dr;
          });
          if (failed.length) setDrafts((ds) => [...ds, ...failed]);
          onChanged?.();
          window.dispatchEvent(new CustomEvent('research-toast', { detail: `${d.saved} row(s) saved${d.failed ? ` · ${d.failed} need attention (kept as drafts)` : ''}` }));
        } catch (err) {
          window.dispatchEvent(new CustomEvent('research-toast', { detail: `Paste failed: ${err.message}` }));
        }
      });
    }
  };

  // ── keyboard ──────────────────────────────────────────────────────────────
  const move = (dr, dc) => setSel((s) => ({
    r: Math.min(Math.max(s.r + dr, 0), allRows.length - 1),
    c: Math.min(Math.max(s.c + dc, 0), columns.length - 1),
  }));
  const startEdit = (initial) => {
    const entry = allRows[sel.r]; const col = columns[sel.c];
    if (!entry || !col || !editableAt(col, entry.row)) return;
    if (col.type === 'bool') { commitCell(entry, col, !entry.row[col.key]); return; }
    const cur = col.type === 'ref' ? (entry.row[col.key] ?? '') : (entry.kind === 'row' ? display(col, entry.row) : entry.row[col.key] ?? '');
    setEditing({ r: sel.r, c: sel.c, typed: initial !== undefined, initial: initial ?? (col.type === 'enum' ? (entry.row[col.key] ?? '') : String(cur).replace(/,/g, NUMERIC.has(col.type) ? '' : ',')) });
  };
  const onKeyDown = (e) => {
    if (editing) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1, 0); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1, 0); }
    else if (e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); move(0, 1); }
    else if (e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) { e.preventDefault(); move(0, -1); }
    else if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); startEdit(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace')) {
      const col = columns[sel.c]; const entry = allRows[sel.r];
      if (entry && editableAt(col, entry.row) && !col.required) { e.preventDefault(); commitCell(entry, col, null); }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      const entry = allRows[sel.r];
      if (entry) navigator.clipboard?.writeText(display(columns[sel.c], entry.row));
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const col = columns[sel.c];
      if (col && editableAt(col, allRows[sel.r]?.row) && col.type !== 'enum' && col.type !== 'bool') { e.preventDefault(); startEdit(e.key); }
      else if (col?.type === 'enum' || col?.type === 'bool') { e.preventDefault(); startEdit(); }
    }
  };
  const finishEdit = (value, label, key) => {
    if (!editing) return;
    const entry = allRows[editing.r]; const col = columns[editing.c];
    setEditing(null);
    if (value !== undefined && entry) commitCell(entry, col, value, label);
    if (key === 'Enter') move(1, 0);
    else if (key === 'Tab') move(0, 1);
    else if (key === 'ShiftTab') move(0, -1);
    requestAnimationFrame(() => wrapRef.current?.focus());
  };

  // ── row actions ───────────────────────────────────────────────────────────
  const removeRow = (row) => run(async () => {
    const extra = view === 'discography' ? '\n\nThis removes the artist’s credit; the release itself is deleted only if nobody else is credited and nothing else uses it.'
      : view === 'songs' ? '\n\nThis removes the artist’s credit on the song (the song stays while others are credited).' : '';
    if (!window.confirm(`Delete this row?${extra}`)) return;
    try {
      await rapi('DELETE', `/artists/${artistId}/views/${view}/${row.id}${parent ? `?parent=${parent}` : ''}`);
      setRows((rs) => rs.filter((r) => r.id !== row.id));
      setChecked((c) => { const n = new Set(c); n.delete(row.id); return n; });
      onChanged?.();
    } catch (e) { track(`r${row.id}`, { status: 'error', message: e.message }); }
  });
  const discardDraft = (d) => { setDrafts((ds) => ds.filter((x) => x.key !== d.key)); setRowState((s) => { const n = { ...s }; delete n[d.key]; return n; }); };
  const useCandidate = (d, st, cand) => {
    if (st.code === 'ambiguous' && st.field) {
      const updated = { ...d, values: { ...d.values, [st.field]: cand.id } };
      setDrafts((ds) => ds.map((x) => (x.key === d.key ? updated : x)));
      saveDraft(updated);
    } else {
      const opt = view === 'discography' ? { release_id: cand.id } : view === 'songs' ? { song_id: cand.id } : {};
      saveDraft(d, opt);
    }
  };

  const bulkVerify = (status) => run(async () => {
    const ids = [...checked];
    if (!ids.length) return;
    const d = await rapi('POST', `/artists/${artistId}/views/${view}/verify${parent ? `?parent=${parent}` : ''}`, { ids, status });
    window.dispatchEvent(new CustomEvent('research-toast', { detail: `${d.updated} record(s) marked ${status}` }));
    await load(); onChanged?.();
  });

  const pendingDrafts = drafts.length;
  const errors = Object.values(rowState).filter((s) => s.status === 'error').length;
  const now = Date.now();

  return (
    <div className="border border-ink-line bg-ink-soft">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-ink-line px-3 py-2 text-xs">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter rows…"
          className="w-48 border border-ink-line bg-ink px-2 py-1 text-xs text-bone outline-none focus:border-brand/60"
        />
        <span className="text-bone-dim">{rows.length} row{rows.length === 1 ? '' : 's'}</span>
        {checked.size > 0 && (
          <>
            <span className="ml-2 text-bone">{checked.size} selected</span>
            <button onClick={() => bulkVerify('verified')} className="border border-up/40 px-2 py-0.5 text-up hover:bg-up/10">Mark verified</button>
            <button onClick={() => bulkVerify('unverified')} className="border border-ink-line px-2 py-0.5 text-bone-dim hover:text-bone">Mark unverified</button>
            <button onClick={() => bulkVerify('disputed')} className="border border-down/40 px-2 py-0.5 text-down hover:bg-down/10">Mark disputed</button>
            <button onClick={() => setChecked(new Set())} className="px-1 text-bone-dim hover:text-bone">Clear</button>
          </>
        )}
        <span className="ml-auto flex items-center gap-3 text-bone-dim">
          {busy > 0 ? <span className="text-brand">Saving…</span> : errors ? <span className="text-down">{errors} row(s) need attention</span> : <span className="text-up/80">All changes saved</span>}
          {pendingDrafts > 0 && <span title="Kept in this browser until saved">{pendingDrafts} draft{pendingDrafts === 1 ? '' : 's'}</span>}
          <span className="hidden text-bone-dim/60 xl:inline">Enter edit · Tab next · paste rows from a spreadsheet</span>
        </span>
      </div>

      {loadError && <div className="px-3 py-2 text-sm text-down">Could not load: {loadError}</div>}
      <div
        ref={wrapRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        className={`${height} overflow-auto outline-none focus-visible:ring-1 focus-visible:ring-brand/40`}
        style={{ scrollPaddingLeft: 52 + (parseInt(columns[0]?.width, 10) || 160), scrollPaddingTop: 34 }}
      >
        <table className="border-collapse text-[13px]" style={{ minWidth: '100%' }}>
          <thead className="sticky top-0 z-10 bg-ink">
            <tr>
              <th className="sticky left-0 z-20 w-8 min-w-8 border-b border-r border-ink-line bg-ink px-1.5 py-1.5">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={rows.length > 0 && checked.size === rows.length}
                  onChange={(e) => setChecked(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())}
                  className="accent-brand"
                />
              </th>
              <th className="sticky left-8 z-20 w-5 min-w-5 border-b border-r border-ink-line bg-ink" />
              {columns.map((c, ci) => (
                <th
                  key={c.key}
                  style={{ width: c.width, minWidth: c.width }}
                  className={`${ci === 0 ? 'sticky left-[52px] z-20 bg-ink shadow-[1px_0_0_rgba(255,255,255,.08)]' : ''} border-b border-r border-ink-line px-2 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wide ${sel.c === ci ? 'text-brand' : 'text-bone-dim'} ${NUMERIC.has(c.type) ? 'text-right' : ''}`}
                  title={c.readOnly ? 'Calculated / read-only' : c.required ? 'Required' : ''}
                >
                  {c.label}{c.required ? <span className="text-brand">*</span> : null}
                </th>
              ))}
              <th className="border-b border-ink-line px-2" />
            </tr>
          </thead>
          <tbody>
            {loading && !rows.length ? (
              <tr><td colSpan={columns.length + 3} className="px-3 py-6 text-center text-bone-dim">Loading…</td></tr>
            ) : null}
            {allRows.map((entry, ri) => {
              const st = rowState[entry.key] || (entry.kind === 'draft' ? { status: 'draft' } : null);
              const isRow = entry.kind === 'row';
              const row = entry.row;
              const stale = isRow && row.verification_status === 'verified' && row.verified_at && (now - new Date(row.verified_at).getTime()) / 864e5 > staleDays;
              return [
                <tr key={entry.key} className={`${entry.kind === 'blank' ? 'bg-ink/40' : entry.kind === 'draft' ? 'bg-brand/[.04]' : ''} ${st?.status === 'error' ? 'bg-down/[.06]' : ''}`}>
                  <td className="sticky left-0 z-[5] w-8 min-w-8 border-b border-r border-ink-line bg-ink-soft px-1.5 text-center">
                    {isRow && (
                      <input
                        type="checkbox"
                        aria-label="Select row"
                        checked={checked.has(row.id)}
                        onChange={(e) => setChecked((c) => { const n = new Set(c); if (e.target.checked) n.add(row.id); else n.delete(row.id); return n; })}
                        className="accent-brand"
                      />
                    )}
                    {entry.kind === 'blank' && <span className="text-bone-dim/50">+</span>}
                  </td>
                  <td className="sticky left-8 z-[5] w-5 min-w-5 border-b border-r border-ink-line bg-ink-soft px-1 text-center"><StatusDot state={st} /></td>
                  {columns.map((c, ci) => {
                    const selected = sel.r === ri && sel.c === ci;
                    const isEditing = editing && editing.r === ri && editing.c === ci;
                    const fieldErr = st?.fields?.[c.key];
                    const locked = !c.readOnly && !allowedAt(c, row);
                    let content = display(c, row);
                    if (c.key === 'verification_status' && row.verification_status) {
                      content = <span className={VSTYLE[row.verification_status]}>{row.verification_status}</span>;
                    } else if (c.key === 'verified_at' && row.verified_at) {
                      content = <span className={stale ? 'text-brand' : 'text-up/80'} title={stale ? `Verified more than ${staleDays} days ago — consider re-checking` : 'Last verified'}>{isoDay(row.verified_at)}{stale ? ' ⚠' : ''}</span>;
                    } else if (c.key === 'source_count' && isRow) {
                      content = (
                        <button type="button" onClick={() => onShowCitations?.(row)} className={`w-full text-right tabular-nums ${row.source_count ? 'text-bone hover:text-brand' : 'text-down/70 hover:text-down'}`} title="Sources for this record">
                          {row.source_count || '0'}
                        </button>
                      );
                    }
                    return (
                      <td
                        key={c.key}
                        data-cell={`${ri}:${ci}`}
                        onMouseDown={() => { if (!isEditing) setSel({ r: ri, c: ci }); }}
                        onDoubleClick={() => { setSel({ r: ri, c: ci }); setTimeout(() => startEdit(), 0); }}
                        title={fieldErr || (locked ? c.onlyWhen.hint : undefined) || (typeof content === 'string' && content.length > 30 ? content : undefined)}
                        className={`${ci === 0 ? 'sticky left-[52px] z-[5] bg-ink-soft shadow-[1px_0_0_rgba(255,255,255,.08)]' : 'relative'} h-8 border-b border-r border-ink-line p-0 align-middle ${locked ? 'cursor-not-allowed bg-ink/70 text-bone-dim' : c.readOnly ? 'bg-ink/30 text-bone-dim' : 'text-bone'} ${fieldErr ? 'bg-down/10' : ''} ${selected ? 'outline outline-1 -outline-offset-1 outline-brand' : ''}`}
                      >
                        {isEditing ? (
                          <CellEditor
                            col={c}
                            row={row}
                            artistId={artistId}
                            workType={workType}
                            initial={editing.initial}
                            typed={editing.typed}
                            onCommit={(v, label, key) => finishEdit(v, label, key)}
                            onCancel={() => { setEditing(null); requestAnimationFrame(() => wrapRef.current?.focus()); }}
                          />
                        ) : (
                          <div className={`truncate px-2 py-1 ${NUMERIC.has(c.type) || c.key === 'source_count' ? 'text-right tabular-nums' : ''}`} style={{ maxWidth: c.width }}>
                            {content || (locked ? <span className="text-bone-dim/30">—</span> : entry.kind === 'blank' && ci === 0 ? <span className="text-bone-dim/40">Type or paste to add…</span> : '')}
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="whitespace-nowrap border-b border-ink-line px-2 text-xs">
                    {isRow && rowActions?.(row)}
                    {isRow && <button type="button" onClick={() => removeRow(row)} className="ml-2 text-bone-dim/60 hover:text-down" title="Delete row">✕</button>}
                    {entry.kind === 'draft' && <button type="button" onClick={() => discardDraft(entry.draft)} className="text-bone-dim hover:text-down">Discard</button>}
                  </td>
                </tr>,
                st && (st.status === 'error' || (st.status === 'draft' && st.message)) ? (
                  <tr key={`${entry.key}-msg`}>
                    <td colSpan={columns.length + 3} className={`border-b border-ink-line px-3 py-1.5 text-xs ${st.status === 'error' ? 'text-down' : 'text-bone-dim'}`}>
                      {st.message}
                      {st.candidates?.length > 0 && entry.kind === 'draft' && (
                        <span className="ml-2 inline-flex flex-wrap items-center gap-1.5">
                          {st.candidates.slice(0, 6).map((cand) => (
                            <button key={cand.id} type="button" onClick={() => useCandidate(entry.draft, st, cand)} className="border border-ink-line px-1.5 py-0.5 text-bone hover:border-brand/60">
                              Use {cand.stage_name || cand.title || cand.label} #{cand.id}{cand.release_type ? ` · ${cand.release_type.replace(/_/g, ' ')}` : ''}{cand.release_date ? ` · ${String(cand.release_date).slice(0, 10)}` : ''}
                            </button>
                          ))}
                          {st.code === 'possible_duplicate' && (
                            <button type="button" onClick={() => saveDraft(entry.draft, { confirm_new: true })} className="border border-brand/40 px-1.5 py-0.5 text-brand hover:bg-brand/10">
                              It’s different — save anyway
                            </button>
                          )}
                        </span>
                      )}
                      {st.code === 'not_performing' && entry.kind === 'draft' && (
                        <span className="ml-2 inline-flex gap-1.5">
                          <button type="button" onClick={() => saveDraft(entry.draft, { credit_role: 'primary' })} className="border border-ink-line px-1.5 py-0.5 text-bone hover:border-brand/60">Add as lead credit & save</button>
                          <button type="button" onClick={() => saveDraft(entry.draft, { credit_role: 'featured' })} className="border border-ink-line px-1.5 py-0.5 text-bone hover:border-brand/60">Add as featured credit & save</button>
                        </span>
                      )}
                      {/not among this artist/.test(st.message || '') && entry.kind === 'draft' && (
                        <span className="ml-2 inline-flex gap-1.5">
                          <button type="button" onClick={() => saveDraft(entry.draft, { create_missing: true, credit_role: 'primary' })} className="border border-ink-line px-1.5 py-0.5 text-bone hover:border-brand/60">Create it (lead) & save</button>
                          <button type="button" onClick={() => saveDraft(entry.draft, { create_missing: true, credit_role: 'featured' })} className="border border-ink-line px-1.5 py-0.5 text-bone hover:border-brand/60">Create it (featured) & save</button>
                        </span>
                      )}
                      {entry.kind === 'draft' && st.status === 'error' && !st.candidates?.length && (
                        <button type="button" onClick={() => saveDraft(entry.draft)} className="ml-2 underline hover:text-bone">Retry</button>
                      )}
                      {isRow && st.code === 'stale' && <span className="ml-2 text-bone-dim">The latest values are shown.</span>}
                    </td>
                  </tr>
                ) : null,
              ];
            })}
          </tbody>
        </table>
        {!loading && !rows.length && !drafts.length && emptyHint && (
          <div className="px-3 py-3 text-xs text-bone-dim">{emptyHint}</div>
        )}
      </div>
    </div>
  );
}
