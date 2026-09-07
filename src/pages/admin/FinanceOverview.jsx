import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import { Panel, MetricCard, Icon } from '../../components/admin/ui';
import FinanceTransactionModal from './FinanceTransactionModal';

const API_URL = import.meta.env.VITE_API_URL;
const SITE = 'lowkeygrid';

const fmt = n => `$${(+n || 0).toFixed(2)}`;
const fmtTs = ts => {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// ── Monthly Overview — grouped bar chart, same idiom as the dashboard's own
// TrafficChart (solid bars + overflow-x-auto for narrow screens, no external
// charting library) rather than importing Cry808's line-chart treatment.
function MonthlyChart({ data, range, availableYears, onRangeChange }) {
  const selector = (
    <select
      value={range}
      onChange={e => onRangeChange(e.target.value)}
      className="bg-ink border border-ink-line text-bone-dim text-[10px] font-mono uppercase tracking-wider px-2 py-1 cursor-pointer focus:outline-none focus:border-brand/60"
    >
      <option value="last12">Last 12 Months</option>
      {availableYears.map(y => <option key={y} value={y}>{y} · 12 Months</option>)}
    </select>
  );

  if (!data || data.length === 0) {
    return (
      <Panel title="Monthly Overview" icon="finance" right={selector}>
        <div className="p-6 text-center text-sm text-bone-dim">No data yet</div>
      </Panel>
    );
  }

  const width = 640, height = 180, padX = 8, padTop = 20, padBottom = 22;
  const max = Math.max(1, ...data.flatMap(m => [m.revenue, m.expenses]));
  const n = data.length;
  const slotWidth  = (width - padX * 2) / n;
  const innerGap   = 3;
  const outerPad   = 4;
  const barWidth   = Math.max(1, (slotWidth - outerPad * 2 - innerGap) / 2);
  const baseY      = height - padBottom;
  const plotHeight = height - padTop - padBottom;

  return (
    <Panel title="Monthly Overview" subtitle="Revenue vs. expenses" icon="finance" right={selector}>
      <div className="p-3">
        <div className="mb-2 flex items-center gap-3 text-[10px] font-mono uppercase tracking-wide text-bone-dim">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 inline-block bg-brand" />Revenue</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 inline-block bg-down/70" />Expenses</span>
        </div>
        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[480px]" preserveAspectRatio="xMidYMid meet">
            {data.map((m, i) => {
              const gx   = padX + i * slotWidth + outerPad;
              const revH = m.revenue  > 0 ? Math.max((m.revenue  / max) * plotHeight, 1) : 0;
              const expH = m.expenses > 0 ? Math.max((m.expenses / max) * plotHeight, 1) : 0;
              return (
                <g key={m.month}>
                  <rect x={gx} y={baseY - revH} width={barWidth} height={revH} fill="#f97316" />
                  <rect x={gx + barWidth + innerGap} y={baseY - expH} width={barWidth} height={expH} fill="#ef4444" fillOpacity="0.7" />
                  <text x={gx + barWidth + innerGap / 2} y={height - 6} textAnchor="middle" fontSize="9" fill="#a8a5a0">{m.label}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </Panel>
  );
}

// ── Revenue by Source — reuses the sources list already fetched for
// Balances/the sidebar, no extra request.
function RevenueBySource({ sources, onNavigate }) {
  const ranked = (sources || [])
    .filter(s => +s.lifetime_net > 0)
    .sort((a, b) => +b.lifetime_net - +a.lifetime_net);
  const total = ranked.reduce((sum, s) => sum + +s.lifetime_net, 0) || 1;
  const COLORS = ['#f97316', '#22c55e', '#ef4444', '#a8a5a0'];

  return (
    <Panel
      title="Revenue by Source"
      icon="stack"
      right={<button onClick={onNavigate} className="text-[10px] font-mono uppercase tracking-wider text-bone-dim hover:text-bone">Sources →</button>}
    >
      {ranked.length === 0 ? (
        <div className="p-5 text-center text-sm text-bone-dim">No revenue logged yet</div>
      ) : (
        <div className="divide-y divide-ink-line">
          {ranked.map((s, i) => {
            const pct = Math.round((+s.lifetime_net / total) * 100);
            return (
              <div key={s.id} className="px-4 py-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-sm font-medium text-bone">{s.name}</span>
                  <span className="text-xs text-bone-dim">{fmt(s.lifetime_net)} · {pct}%</span>
                </div>
                <div className="h-1 bg-ink overflow-hidden">
                  <div className="h-full" style={{ width: `${pct}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

// ── Balances (only sources that actually have money waiting) ─────────────────
function Balances({ balances, onNavigate }) {
  return (
    <Panel
      title="Balances"
      icon="finance"
      right={balances.length > 0 && <button onClick={onNavigate} className="text-[10px] font-mono uppercase tracking-wider text-bone-dim hover:text-bone">Sources →</button>}
    >
      {balances.length === 0 ? (
        <div className="p-5 text-center text-sm text-bone-dim">Nothing waiting for payout</div>
      ) : (
        <div className="divide-y divide-ink-line">
          {balances.map(p => (
            <div key={p.sourceId} className="px-4 py-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-sm font-medium text-bone">{p.sourceName}</span>
                <span className="text-xs text-bone-dim">{fmt(p.pendingBalance)} / {fmt(p.threshold)}</span>
              </div>
              <div className="h-1 bg-ink overflow-hidden">
                <div className={`h-full ${p.ready ? 'bg-up' : 'bg-brand'}`} style={{ width: `${p.progress}%` }} />
              </div>
              <div className="mt-1 text-[10px] text-bone-dim">
                {p.ready ? 'Ready to cash out' : `${fmt(p.remaining)} to payout`}
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ── Upcoming Costs — never shows a past-due/negative countdown ───────────────
function UpcomingCosts({ renewals }) {
  return (
    <Panel title="Upcoming Costs" icon="receipt">
      {!renewals || renewals.length === 0 ? (
        <div className="p-5 text-center text-sm text-bone-dim">No upcoming costs</div>
      ) : (
        <div className="divide-y divide-ink-line">
          {renewals.slice(0, 5).map(r => (
            <div key={r.id} className="px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {r.daysUntil <= 14 && <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand" />}
                <div>
                  <div className="text-sm text-bone">{r.name}</div>
                  <div className="text-[10px] text-bone-dim">
                    {new Date(r.renewalDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                </div>
              </div>
              <span className="text-sm text-bone">{fmt(r.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ── Recent Activity ───────────────────────────────────────────────────────────
function RecentActivity({ activity, onNavigate }) {
  const KIND = {
    income:  { sign: '+', color: 'text-up' },
    expense: { sign: '-', color: 'text-down' },
    payout:  { sign: '+', color: 'text-brand' },
  };

  return (
    <Panel
      title="Recent Activity"
      icon="receipt"
      right={<button onClick={onNavigate} className="text-[10px] font-mono uppercase tracking-wider text-bone-dim hover:text-bone">View All →</button>}
    >
      {!activity || activity.length === 0 ? (
        <div className="p-6 text-center text-sm text-bone-dim">No activity yet</div>
      ) : (
        <div className="divide-y divide-ink-line">
          {activity.map(a => {
            const k = KIND[a.kind];
            return (
              <div key={`${a.kind}-${a.id}`} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-12 flex-shrink-0 text-xs text-bone-dim">{fmtTs(a.date)}</span>
                <span className="w-28 flex-shrink-0 truncate text-sm text-bone-dim">{a.source_name}</span>
                <span className="flex-1 truncate text-sm text-bone">{a.description}</span>
                <span className={`flex-shrink-0 text-sm font-bold ${k.color}`}>{k.sign}{fmt(Math.abs(a.amount))}</span>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

// ── Main Overview Page ────────────────────────────────────────────────────────
export default function FinanceOverview() {
  const navigate = useNavigate();
  const [admin,    setAdmin]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [summary,  setSummary]  = useState(null);
  const [sources,  setSources]  = useState([]);
  const [activity, setActivity] = useState([]);
  const [error,    setError]    = useState('');
  const [addOpen,  setAddOpen]  = useState(false);

  const [trendRange, setTrendRange] = useState('last12');
  const [trend,      setTrend]      = useState([]);
  const [trendYears, setTrendYears] = useState([]);

  const token = () => localStorage.getItem('adminToken');

  const load = useCallback(async () => {
    const t = token();
    if (!t) { navigate('/admin/login'); return; }
    try {
      const hdrs = { Authorization: `Bearer ${t}` };
      const [sumRes, srcRes, txRes] = await Promise.all([
        fetch(`${API_URL}/api/finance/summary?site=${SITE}`, { headers: hdrs }),
        fetch(`${API_URL}/api/finance/sources?site=${SITE}`, { headers: hdrs }),
        fetch(`${API_URL}/api/finance/transactions?site=${SITE}&limit=5`, { headers: hdrs }),
      ]);
      if ([sumRes, srcRes, txRes].some(r => r.status === 401)) { navigate('/admin/login'); return; }
      const [sum, src, tx] = await Promise.all([sumRes.json(), srcRes.json(), txRes.json()]);
      setSummary(sum);
      setSources(src.sources || []);
      setActivity(tx.transactions || []);
    } catch (e) { setError(e.message); }
    finally    { setLoading(false); }
  }, [navigate]);

  useEffect(() => {
    const adminInfo = localStorage.getItem('adminInfo');
    if (adminInfo) setAdmin(JSON.parse(adminInfo));
    load();
  }, [load]);

  const loadTrend = useCallback(async (range) => {
    const t = token();
    if (!t) return;
    try {
      const r = await fetch(`${API_URL}/api/finance/monthly-trend?site=${SITE}&range=${range}`, { headers: { Authorization: `Bearer ${t}` } });
      if (!r.ok) return;
      const d = await r.json();
      setTrend(d.trend || []);
      setTrendYears(d.availableYears || []);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { loadTrend(trendRange); }, [trendRange, loadTrend]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminInfo');
    navigate('/admin/login');
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-ink text-bone-dim">Loading Finance...</div>;
  if (error)   return <div className="flex min-h-screen items-center justify-center bg-ink text-down">{error}</div>;

  const s = summary;
  const monthPositive = +s.currentMonthProfit >= 0;
  const balances = (s.payoutProgressBySource || []).filter(p => +p.pendingBalance > 0);

  return (
    <AdminLayout
      admin={admin}
      onLogout={handleLogout}
      title="Finance"
      subtitle="Revenue, expenses, and payouts for 2koveralls.com"
      actions={
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 border border-brand bg-brand px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink transition-colors hover:bg-brand-dim"
        >
          <Icon name="add" size={15} /> Add Transaction
        </button>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <MetricCard label="Lifetime Profit" value={fmt(s.lifetimeProfit)} tone="brand" />
          <MetricCard label="Gross Income"    value={fmt(s.totalGrossRevenue)} tone="slate" />
          <MetricCard label="Net Revenue"     value={fmt(s.totalNetRevenue)} tone="up" />
          <MetricCard label="Expenses"        value={fmt(s.totalExpenses)} tone="down" />
          <MetricCard
            label="This Month"
            value={`${monthPositive ? '+' : '-'}${fmt(Math.abs(s.currentMonthProfit))}`}
            tone={monthPositive ? 'up' : 'down'}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <MonthlyChart data={trend} range={trendRange} availableYears={trendYears} onRangeChange={setTrendRange} />
          <RevenueBySource sources={sources} onNavigate={() => navigate('/admin/finance/sources')} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Balances balances={balances} onNavigate={() => navigate('/admin/finance/sources')} />
          <UpcomingCosts renewals={s.upcomingRenewals} />
        </div>

        <RecentActivity activity={activity} onNavigate={() => navigate('/admin/finance/transactions')} />
      </div>

      {addOpen && (
        <FinanceTransactionModal
          mode="add"
          type="income"
          data={null}
          sources={sources}
          onClose={() => setAddOpen(false)}
          onSaved={() => { setAddOpen(false); load(); }}
        />
      )}
    </AdminLayout>
  );
}
