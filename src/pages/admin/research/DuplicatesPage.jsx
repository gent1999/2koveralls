import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import AdminLayout from '../../../components/admin/AdminLayout';
import { rapi } from './api';
import { useAdmin, Toasts } from './ArtistWorkspace';
import { ago } from './panels';

const KINDS = [['artists', 'Artists'], ['releases', 'Releases'], ['songs', 'Songs'], ['labels', 'Labels']];

function MergeBox({ kind, initialFrom = '', initialInto = '', onDone }) {
  const [from, setFrom] = useState(initialFrom);
  const [into, setInto] = useState(initialInto);
  const [plan, setPlan] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setFrom(initialFrom); setInto(initialInto); setPlan(null); setErr(null); }, [initialFrom, initialInto, kind]);
  const run = async (dry) => {
    setBusy(true); setErr(null);
    try {
      const r = await rapi('POST', `/merge/${kind}`, { from_id: Number(from), into_id: Number(into), dry_run: dry });
      setPlan(r);
      if (r.merged) { window.dispatchEvent(new CustomEvent('research-toast', { detail: `Merged #${from} into #${into}` })); onDone(); }
    } catch (e) {
      if (e.body?.conflicts) setPlan(e.body); else setErr(e.message);
    }
    setBusy(false);
  };
  const input = 'w-28 border border-ink-line bg-ink px-2 py-1 text-[13px] text-bone outline-none focus:border-brand/60';
  return (
    <div className="border border-ink-line bg-ink-soft p-3">
      <div className="mb-2 font-display text-sm uppercase tracking-wide text-bone">Merge duplicate {kind}</div>
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-bone-dim">
        Merge <input value={from} onChange={(e) => { setFrom(e.target.value); setPlan(null); }} placeholder="duplicate #" className={input} />
        into <input value={into} onChange={(e) => { setInto(e.target.value); setPlan(null); }} placeholder="keep #" className={input} />
        <button disabled={busy || !from || !into} onClick={() => run(true)} className="border border-ink-line px-2.5 py-1 text-bone hover:border-brand/50 disabled:opacity-40">Preview</button>
        <button disabled={busy || !plan || plan.conflicts?.length || plan.merged} onClick={() => { if (window.confirm(`Merge #${from} into #${into}? The duplicate is removed; every credit, record, source and history entry moves to #${into}.`)) run(false); }} className="border border-brand/50 bg-brand/10 px-2.5 py-1 font-medium text-brand hover:bg-brand/20 disabled:opacity-40">Merge</button>
      </div>
      <p className="mt-1.5 text-[11px] text-bone-dim">
        Preview first: it runs the whole merge and rolls it back. Duplicate relationships collapse (their sources move to the record you keep).
        Conflicting statistics, such as two chart runs or two ratings, block the merge until you resolve them.
      </p>
      {err && <div className="mt-2 text-[12px] text-down">{err}</div>}
      {plan && (
        <div className="mt-2 space-y-1 border border-ink-line bg-ink p-2 text-[12px]">
          <div className="text-bone">#{plan.from?.id} {plan.from?.name} → #{plan.into?.id} {plan.into?.name} {plan.merged ? <span className="text-up">· merged</span> : plan.dry_run ? <span className="text-bone-dim">· preview</span> : null}</div>
          {Object.entries(plan.moved || {}).filter(([, n]) => n).map(([k, n]) => <div key={k} className="text-bone-dim">moves {n} × {k}</div>)}
          {Object.entries(plan.deduplicated || {}).map(([k, n]) => <div key={k} className="text-bone-dim">collapses {n} duplicate {k}</div>)}
          {plan.conflicts?.map((c, i) => <div key={i} className="text-down">Conflict in {c.table}: {c.message || `${c.rows?.length} row(s) collide`}{c.rows ? ` (${c.rows.map((r) => `#${r.from_row}↔#${r.into_row}`).join(', ')})` : ''}</div>)}
        </div>
      )}
    </div>
  );
}

export default function DuplicatesPage() {
  const [admin, logout] = useAdmin();
  const [params] = useSearchParams();
  const [kind, setKind] = useState('artists');
  const [pairs, setPairs] = useState(null);
  const [pick, setPick] = useState({ from: params.get('artist') || '', into: '' });
  const [merges, setMerges] = useState([]);
  const load = () => {
    setPairs(null);
    rapi('GET', `/duplicates/${kind}`).then((d) => setPairs(d.pairs)).catch(() => setPairs([]));
    rapi('GET', '/merges').then((d) => setMerges(d.merges)).catch(() => {});
  };
  useEffect(load, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AdminLayout admin={admin} onLogout={logout} title="Duplicates & merges" subtitle="Consolidate duplicate records without losing credits, sources or history">
      <Toasts />
      <div className="mb-3 flex border border-ink-line text-[12px]" style={{ width: 'fit-content' }}>
        {KINDS.map(([k, l]) => <button key={k} onClick={() => { setKind(k); setPick({ from: '', into: '' }); }} className={`px-3 py-1.5 ${kind === k ? 'bg-brand/15 text-brand' : 'text-bone-dim hover:text-bone'}`}>{l}</button>)}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_420px] gap-3">
        <div className="border border-ink-line bg-ink-soft">
          <div className="border-b border-ink-line px-3 py-2 text-[12px] text-bone-dim">Possible duplicates (same normalised name, or very similar)</div>
          <table className="w-full text-[13px]">
            <tbody>
              {pairs === null && <tr><td className="px-3 py-4 text-bone-dim">Scanning…</td></tr>}
              {pairs?.map((p) => (
                <tr key={`${p.a_id}-${p.b_id}`} className="border-t border-ink-line">
                  <td className="px-3 py-1.5 text-bone">{kind === 'artists' ? <Link to={`/admin/research/artists/${p.a_id}`} className="hover:text-brand">{p.a_name}</Link> : p.a_name} <span className="text-bone-dim">#{p.a_id}</span></td>
                  <td className="px-3 py-1.5 text-bone">{kind === 'artists' ? <Link to={`/admin/research/artists/${p.b_id}`} className="hover:text-brand">{p.b_name}</Link> : p.b_name} <span className="text-bone-dim">#{p.b_id}</span></td>
                  <td className="px-2 py-1.5 text-[11px] text-bone-dim">{p.same_name ? 'same name' : `similarity ${p.score}`}</td>
                  <td className="px-3 py-1.5 text-right text-[12px]">
                    <button onClick={() => setPick({ from: String(p.b_id), into: String(p.a_id) })} className="text-brand/80 hover:text-brand">merge #{p.b_id} → #{p.a_id}</button>
                  </td>
                </tr>
              ))}
              {pairs && !pairs.length && <tr><td className="px-3 py-4 text-bone-dim">No likely duplicates found.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="space-y-3">
          <MergeBox kind={kind} initialFrom={pick.from} initialInto={pick.into} onDone={load} />
          <div className="border border-ink-line bg-ink-soft">
            <div className="border-b border-ink-line px-3 py-2 font-display text-sm uppercase tracking-wide text-bone">Merge history</div>
            {merges.map((m) => (
              <div key={m.id} className="border-b border-ink-line px-3 py-1.5 text-[12px]">
                <span className="text-bone">{m.entity_type}: “{m.from_name}” #{m.from_id} → #{m.into_id}</span>
                <span className="ml-2 text-bone-dim">{m.admin || 'system'} · {ago(m.merged_at)}</span>
              </div>
            ))}
            {!merges.length && <div className="px-3 py-2 text-[12px] text-bone-dim">No merges yet.</div>}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
