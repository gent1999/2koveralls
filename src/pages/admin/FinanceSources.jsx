import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import { Icon } from '../../components/admin/ui';

const API_URL = import.meta.env.VITE_API_URL;
const SITE = 'lowkeygrid';
const fmt = n => `$${(+n || 0).toFixed(2)}`;

const TYPES     = ['article_sale', 'ad_network', 'manual', 'other'];
const FEE_TYPES = ['none', 'percentage', 'fixed'];
const STATUSES  = ['active', 'pending', 'inactive'];

const statusBadge = {
  active:   'bg-up/10 text-up',
  pending:  'bg-brand/10 text-brand',
  inactive: 'bg-ink text-bone-dim',
};

const BLANK = { name: '', type: 'article_sale', default_gross: '', fee_type: 'none', fee_value: '', payout_threshold: '', status: 'active', notes: '' };

export default function FinanceSources() {
  const navigate = useNavigate();
  const [admin,    setAdmin]    = useState(null);
  const [sources,  setSources]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(null);
  const [saving,   setSaving]   = useState(false);
  const [deleting, setDeleting] = useState(null);

  const token = () => localStorage.getItem('adminToken');
  const hdrs  = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`${API_URL}/api/finance/sources?site=${SITE}`, { headers: hdrs() });
      if (r.status === 401) { navigate('/admin/login'); return; }
      const d = await r.json();
      setSources(d.sources || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [navigate]);

  useEffect(() => {
    if (!token()) { navigate('/admin/login'); return; }
    const adminInfo = localStorage.getItem('adminInfo');
    if (adminInfo) setAdmin(JSON.parse(adminInfo));
    load();
  }, [load]);

  const openAdd  = () => setModal({ mode: 'add',  data: { ...BLANK } });
  const openEdit = s => setModal({ mode: 'edit', data: { ...s, default_gross: s.default_gross||'', fee_value: s.fee_value||'', payout_threshold: s.payout_threshold||'' } });

  const calcNet = (data) => {
    const gross = parseFloat(data.default_gross) || 0;
    if (data.fee_type === 'percentage') return gross - gross * ((parseFloat(data.fee_value) || 0) / 100);
    if (data.fee_type === 'fixed')      return gross - (parseFloat(data.fee_value) || 0);
    return gross;
  };

  const save = async () => {
    if (!modal.data.name) { alert('Name required'); return; }
    setSaving(true);
    try {
      const { mode, data } = modal;
      const base   = `${API_URL}/api/finance/sources`;
      const url    = mode === 'add' ? `${base}?site=${SITE}` : `${base}/${data.id}?site=${SITE}`;
      const method = mode === 'add' ? 'POST' : 'PUT';
      const r = await fetch(url, { method, headers: hdrs(), body: JSON.stringify({ ...data, site: SITE }) });
      if (!r.ok) { const d = await r.json(); alert(d.message); }
      setModal(null); load();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };

  const del = async (id) => {
    if (!confirm('Delete this source? Revenue entries referencing it will keep their data.')) return;
    setDeleting(id);
    await fetch(`${API_URL}/api/finance/sources/${id}?site=${SITE}`, { method: 'DELETE', headers: hdrs() });
    setDeleting(null); load();
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminInfo');
    navigate('/admin/login');
  };

  const inp = 'bg-ink border border-ink-line text-bone text-sm px-3 py-2 w-full focus:outline-none focus:border-brand/60';
  const sel = inp + ' cursor-pointer';

  return (
    <AdminLayout
      admin={admin}
      onLogout={handleLogout}
      title="Sources"
      subtitle="Where revenue for 2koveralls.com comes from"
      actions={
        <button onClick={openAdd} className="flex items-center gap-2 border border-brand bg-brand px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink transition-colors hover:bg-brand-dim">
          <Icon name="add" size={15} /> Add Source
        </button>
      }
    >
      {loading ? (
        <div className="border border-ink-line bg-ink-soft px-4 py-8 text-center text-sm text-bone-dim">Loading...</div>
      ) : sources.length === 0 ? (
        <div className="border border-ink-line bg-ink-soft px-4 py-12 text-center text-sm text-bone-dim">
          No revenue sources yet. Add your first one.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-px bg-ink-line md:grid-cols-2">
          {sources.map(s => {
            const lines = [];
            const isNew = s.status === 'pending' && +s.entry_count === 0;
            if (isNew) {
              lines.push({ text: s.notes || 'Waiting for approval', muted: true });
            } else {
              if (+s.lifetime_net > 0) lines.push({ text: `${fmt(s.lifetime_net)} earned` });
              if (s.fee_type === 'percentage') lines.push({ text: `${+s.fee_value}% fee`, dim: true });
              else if (s.fee_type === 'fixed' && +s.fee_value > 0) lines.push({ text: `${fmt(s.fee_value)} flat fee`, dim: true });
              if (+s.current_balance > 0) lines.push({ text: `${fmt(s.current_balance)} waiting for payout`, warn: true });
              if (lines.length === 0) lines.push({ text: 'No activity yet', muted: true });
            }
            return (
              <div key={s.id} className="bg-ink-soft px-4 py-4">
                <div className="mb-2 flex items-start justify-between">
                  <span className="text-sm font-semibold text-bone">{s.name}</span>
                  <span className={`px-2 py-0.5 text-xs font-medium uppercase tracking-wide ${statusBadge[s.status]}`}>{s.status}</span>
                </div>

                <div className="space-y-0.5">
                  {lines.map((l, i) => (
                    <div key={i} className={`text-sm ${l.muted ? 'text-bone-dim italic' : l.warn ? 'text-brand' : l.dim ? 'text-bone-dim' : 'text-bone font-medium'}`}>
                      {l.text}
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-bone-dim">{+s.entry_count > 0 ? `${s.entry_count} entries` : ''}</span>
                  <div className="flex gap-3">
                    <button onClick={() => openEdit(s)} className="text-xs text-brand hover:text-bone transition-colors">Edit</button>
                    <button onClick={() => del(s.id)} disabled={deleting === s.id} className="text-xs text-down hover:text-bone transition-colors disabled:opacity-50">
                      {deleting === s.id ? '...' : 'Del'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 px-4">
          <div className="bg-ink-soft border border-ink-line w-full max-w-md">
            <div className="px-5 py-3 border-b border-ink-line flex items-center justify-between">
              <h3 className="font-display uppercase tracking-wide text-bone">{modal.mode === 'add' ? 'Add Revenue Source' : 'Edit Source'}</h3>
              <button onClick={() => setModal(null)} className="text-bone-dim hover:text-bone text-lg">×</button>
            </div>
            <div className="px-5 py-4 space-y-3">
              <div>
                <label className="block text-xs text-bone-dim mb-1">Name</label>
                <input className={inp} placeholder="Fiverr, direct sponsor..." value={modal.data.name}
                  onChange={e => setModal(m => ({ ...m, data: { ...m.data, name: e.target.value } }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-bone-dim mb-1">Type</label>
                  <select className={sel} value={modal.data.type}
                    onChange={e => setModal(m => ({ ...m, data: { ...m.data, type: e.target.value } }))}>
                    {TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-bone-dim mb-1">Status</label>
                  <select className={sel} value={modal.data.status}
                    onChange={e => setModal(m => ({ ...m, data: { ...m.data, status: e.target.value } }))}>
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-bone-dim mb-1">Default Gross ($)</label>
                  <input type="number" step="0.01" min="0" className={inp} value={modal.data.default_gross}
                    onChange={e => setModal(m => ({ ...m, data: { ...m.data, default_gross: e.target.value } }))} />
                </div>
                <div>
                  <label className="block text-xs text-bone-dim mb-1">Fee Type</label>
                  <select className={sel} value={modal.data.fee_type}
                    onChange={e => setModal(m => ({ ...m, data: { ...m.data, fee_type: e.target.value } }))}>
                    {FEE_TYPES.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-bone-dim mb-1">Fee Value</label>
                  <input type="number" step="0.01" min="0" className={inp} placeholder="0" value={modal.data.fee_value}
                    onChange={e => setModal(m => ({ ...m, data: { ...m.data, fee_value: e.target.value } }))}
                    disabled={modal.data.fee_type === 'none'} />
                </div>
              </div>
              {parseFloat(modal.data.default_gross) > 0 && (
                <div className="bg-ink px-3 py-2 text-xs text-bone-dim border border-ink-line">
                  Net per entry: <span className="text-up font-medium">{fmt(calcNet(modal.data))}</span>
                </div>
              )}
              <div>
                <label className="block text-xs text-bone-dim mb-1">Payout Threshold ($) <span className="text-bone-dim/60">— 0 = no threshold</span></label>
                <input type="number" step="0.01" min="0" className={inp} placeholder="50.00" value={modal.data.payout_threshold}
                  onChange={e => setModal(m => ({ ...m, data: { ...m.data, payout_threshold: e.target.value } }))} />
              </div>
              <div>
                <label className="block text-xs text-bone-dim mb-1">Notes</label>
                <textarea className={inp + ' resize-none'} rows={2} value={modal.data.notes}
                  onChange={e => setModal(m => ({ ...m, data: { ...m.data, notes: e.target.value } }))} />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-ink-line flex gap-2 justify-end">
              <button onClick={() => setModal(null)} className="px-4 py-2 border border-ink-line text-bone-dim hover:text-bone hover:border-bone-dim text-sm transition-colors">Cancel</button>
              <button onClick={save} disabled={saving} className="px-4 py-2 border border-brand bg-brand text-ink text-sm font-bold uppercase tracking-wider transition-colors hover:bg-brand-dim disabled:opacity-50">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
