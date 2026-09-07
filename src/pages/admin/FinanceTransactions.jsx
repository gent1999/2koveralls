import { useState, useEffect, useCallback, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import { Icon } from '../../components/admin/ui';
import FinanceTransactionModal, { editDataFromTransaction } from './FinanceTransactionModal';

const API_URL = import.meta.env.VITE_API_URL;
const SITE = 'lowkeygrid';
const fmt = n => `$${Math.abs(+n || 0).toFixed(2)}`;

const TABS = [
  { key: '',        label: 'All' },
  { key: 'income',  label: 'Income' },
  { key: 'expense', label: 'Expenses' },
  { key: 'payout',  label: 'Payouts' },
];

const KIND_META = {
  income:  { badge: 'bg-up/10 text-up',     amount: 'text-up',    sign: '+' },
  expense: { badge: 'bg-down/10 text-down', amount: 'text-down',  sign: '-' },
  payout:  { badge: 'bg-brand/10 text-brand', amount: 'text-brand', sign: '+' },
};

const STATUS_LABEL = (row) => {
  if (row.kind === 'payout') return 'Complete';
  if (row.kind === 'income' && row.payment_status === 'paid' && row.payout_status === 'not_ready') return 'Pending payout';
  return row.payment_status;
};

export default function FinanceTransactions() {
  const navigate = useNavigate();
  const [admin,   setAdmin]   = useState(null);
  const [rows,    setRows]    = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState('');
  const [filters, setFilters] = useState({ source_id: '', from: '', to: '', payment_status: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const token = () => localStorage.getItem('adminToken');
  const hdrs  = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(Object.entries({ ...filters, type: tab, site: SITE }).filter(([, v]) => v));
      const [tRes, sRes] = await Promise.all([
        fetch(`${API_URL}/api/finance/transactions?${params}`, { headers: hdrs() }),
        fetch(`${API_URL}/api/finance/sources?site=${SITE}`, { headers: hdrs() }),
      ]);
      if (tRes.status === 401 || sRes.status === 401) { navigate('/admin/login'); return; }
      const td = await tRes.json();
      const sd = await sRes.json();
      setRows(td.transactions || []);
      setSources(sd.sources || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [filters, tab, navigate]);

  useEffect(() => {
    if (!token()) { navigate('/admin/login'); return; }
    const adminInfo = localStorage.getItem('adminInfo');
    if (adminInfo) setAdmin(JSON.parse(adminInfo));
    load();
  }, [load]);

  const totals = rows.reduce((acc, r) => {
    if (r.kind === 'income') acc.income += +r.amount;
    if (r.kind === 'expense') acc.expense += Math.abs(+r.amount);
    if (r.kind === 'payout') acc.payout += +r.amount;
    return acc;
  }, { income: 0, expense: 0, payout: 0 });

  const openAdd = (type = 'income') => setModal({ mode: 'add', type, data: null });
  const openEdit = (row) => {
    if (row.kind === 'payout') return; // payouts have never supported editing — delete + re-log instead
    setModal({ mode: 'edit', type: row.kind, data: editDataFromTransaction(row) });
  };

  const del = async (row) => {
    const endpoint = { income: 'entries', expense: 'expenses', payout: 'payouts' }[row.kind];
    if (!confirm('Delete this transaction?')) return;
    const key = `${row.kind}-${row.id}`;
    setDeleting(key);
    await fetch(`${API_URL}/api/finance/${endpoint}/${row.id}?site=${SITE}`, { method: 'DELETE', headers: hdrs() });
    setDeleting(null);
    load();
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminInfo');
    navigate('/admin/login');
  };

  const inp = 'bg-ink border border-ink-line text-sm text-bone-dim px-3 py-2';

  return (
    <AdminLayout
      admin={admin}
      onLogout={handleLogout}
      title="Transactions"
      subtitle="Unified income, expense, and payout ledger"
      actions={
        <button
          onClick={() => openAdd(tab || 'income')}
          className="flex items-center gap-2 border border-brand bg-brand px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink transition-colors hover:bg-brand-dim"
        >
          <Icon name="add" size={15} /> Add Transaction
        </button>
      }
    >
      <div className="space-y-4">

        {/* Totals for current filter/tab */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="border border-ink-line bg-ink-soft px-4 py-3">
            <div className="text-xs uppercase tracking-wider text-bone-dim mb-1">Income</div>
            <div className="text-2xl font-semibold text-up">{fmt(totals.income)}</div>
          </div>
          <div className="border border-ink-line bg-ink-soft px-4 py-3">
            <div className="text-xs uppercase tracking-wider text-bone-dim mb-1">Expenses</div>
            <div className="text-2xl font-semibold text-down">{fmt(totals.expense)}</div>
          </div>
          <div className="border border-ink-line bg-ink-soft px-4 py-3">
            <div className="text-xs uppercase tracking-wider text-bone-dim mb-1">Payouts</div>
            <div className="text-2xl font-semibold text-brand">{fmt(totals.payout)}</div>
          </div>
        </div>

        {/* Type tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1 border border-ink-line bg-ink-soft p-1">
            {TABS.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  tab === t.key ? 'bg-ink text-bone' : 'text-bone-dim hover:text-bone'
                }`}>
                {t.label}
              </button>
            ))}
          </div>
          <button onClick={() => setShowFilters(v => !v)}
            className="text-xs text-bone-dim hover:text-bone px-2 py-1.5 border border-ink-line">
            {showFilters ? 'Hide Filters' : 'Filters'}
          </button>
        </div>

        {/* Filter bar */}
        {showFilters && (
          <div className="flex flex-wrap gap-2 items-end">
            <select value={filters.source_id} onChange={e => setFilters(f => ({ ...f, source_id: e.target.value }))} className={inp}>
              <option value="">All Sources</option>
              {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={filters.payment_status} onChange={e => setFilters(f => ({ ...f, payment_status: e.target.value }))} className={inp}>
              <option value="">Status: All</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <input type="date" value={filters.from} onChange={e => setFilters(f => ({ ...f, from: e.target.value }))} className={inp} />
            <input type="date" value={filters.to} onChange={e => setFilters(f => ({ ...f, to: e.target.value }))} className={inp} />
            {Object.values(filters).some(Boolean) &&
              <button onClick={() => setFilters({ source_id: '', from: '', to: '', payment_status: '' })}
                className="text-xs text-bone-dim hover:text-bone px-2">Clear</button>}
          </div>
        )}

        {/* Ledger */}
        {loading ? (
          <div className="border border-ink-line bg-ink-soft px-4 py-8 text-center text-sm text-bone-dim">Loading...</div>
        ) : rows.length === 0 ? (
          <div className="border border-ink-line bg-ink-soft px-4 py-12 text-center">
            <div className="text-sm text-bone-dim mb-2">No transactions yet.</div>
            <button onClick={() => openAdd('income')} className="text-brand text-sm hover:underline">Add your first transaction →</button>
          </div>
        ) : (
          <div className="overflow-x-auto border border-ink-line bg-ink-soft">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-ink-line text-bone-dim">
                  {['Date', 'Type', 'Source', 'Description', 'Amount', 'Status', ''].map(h => (
                    <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-line">
                {rows.map(r => {
                  const key = `${r.kind}-${r.id}`;
                  const m = KIND_META[r.kind];
                  const isOpen = expanded === key;
                  const hasDetails = r.kind === 'income';
                  return (
                    <Fragment key={key}>
                      <tr className="hover:bg-ink cursor-pointer transition-colors" onClick={() => hasDetails && setExpanded(isOpen ? null : key)}>
                        <td className="px-3 py-2 text-bone-dim whitespace-nowrap">{r.date?.slice(0, 10)}</td>
                        <td className="px-3 py-2"><span className={`px-2 py-0.5 text-xs font-medium capitalize ${m.badge}`}>{r.kind}</span></td>
                        <td className="px-3 py-2 text-bone whitespace-nowrap">{r.source_name || '—'}</td>
                        <td className="px-3 py-2 max-w-[220px] truncate text-bone-dim">{r.description}</td>
                        <td className={`px-3 py-2 font-medium whitespace-nowrap ${m.amount}`}>{m.sign}{fmt(r.amount)}</td>
                        <td className="px-3 py-2 text-bone-dim capitalize whitespace-nowrap">{STATUS_LABEL(r)}</td>
                        <td className="px-3 py-2 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          {r.kind !== 'payout' && (
                            <button onClick={() => openEdit(r)} className="text-brand hover:text-bone mr-2 transition-colors">Edit</button>
                          )}
                          <button onClick={() => del(r)} disabled={deleting === key}
                            className="text-down hover:text-bone transition-colors disabled:opacity-50">
                            {deleting === key ? '...' : 'Del'}
                          </button>
                        </td>
                      </tr>
                      {isOpen && hasDetails && (
                        <tr className="bg-ink">
                          <td colSpan={7} className="px-3 py-3">
                            <div className="flex flex-wrap gap-6 text-xs">
                              <span className="text-bone-dim">Gross: <span className="text-bone">{fmt(r.gross_amount)}</span></span>
                              <span className="text-bone-dim">Fee: <span className="text-down">{fmt(r.fee_amount)}</span></span>
                              <span className="text-bone-dim">Net: <span className="text-up">{fmt(r.net_amount)}</span></span>
                              <span className="text-bone-dim">Payout status: <span className="text-bone capitalize">{r.payout_status?.replace(/_/g, ' ')}</span></span>
                              {r.article_url && (
                                <a href={r.article_url} target="_blank" rel="noreferrer" className="text-bone-dim hover:text-brand">
                                  {r.article_url.replace('https://2koveralls.com', '')}
                                </a>
                              )}
                              {r.notes && <span className="text-bone-dim italic">{r.notes}</span>}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <FinanceTransactionModal
          mode={modal.mode}
          type={modal.type}
          data={modal.data}
          sources={sources}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); }}
        />
      )}
    </AdminLayout>
  );
}
