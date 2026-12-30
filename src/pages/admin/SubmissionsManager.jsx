// Music submissions (2koveralls.com/submit-music, plus the PluggPress.com/submit-2koveralls form). Paid "Skip the Line" submissions (a $5
// published article) lead every list; editorial status and payment status are separate, and
// payment status only ever changes through Stripe's verified webhook.
import { Fragment, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import { Panel, Pill } from '../../components/admin/ui';

const API_URL = import.meta.env.VITE_API_URL;
const VIEWS = [['queue', 'Queue'], ['paid', 'Paid'], ['free', 'Free'], ['awaiting', 'Awaiting payment'], ['archived', 'Published / declined'], ['all', 'All']];
const STATUS = { new: 'New', in_review: 'In review', accepted: 'Accepted', published: 'Published', declined: 'Declined' };
const PAY = { paid: ['Paid', 'up'], not_required: ['Free', 'slate'], pending: ['Checkout started', 'brand'], abandoned: ['Checkout abandoned', 'down'], refunded: ['Refunded', 'down'] };
const LINKS = [['spotify_url', 'Spotify'], ['youtube_url', 'YouTube'], ['apple_music_url', 'Apple Music'], ['soundcloud_url', 'SoundCloud']];
const input = 'w-full border border-ink-line bg-ink px-3 py-2 text-sm text-bone placeholder-bone-dim focus:border-brand focus:outline-none';
const btn = 'border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-40';

function api(path, token, opts = {}) {
  return fetch(`${API_URL}${path}`, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } }).then(async (r) => {
    const b = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(b.message || `Request failed (${r.status})`); e.status = r.status; throw e; }
    return b;
  });
}

function Row({ s, token, onChanged }) {
  const [open, setOpen] = useState(false);
  const [article, setArticle] = useState(s.article_url || '');
  const [notes, setNotes] = useState(s.admin_notes || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const paid = s.package === 'skip_line' || s.package === 'bundle'; // bundle = PluggPress 3 in 1 ($13) or Double Feature ($9, d2_)
  const bundleLabel = /^d2_/.test(s.bundle_ref || '') ? `Double Feature ($9 total, $4.50 here)${s.bundle_ref ? ` · ${s.bundle_ref.slice(0, 11)}` : ''}` : '3 in 1 Bundle ($13 total, $4.33 here)';
  const [payLabel, payTone] = PAY[s.payment_status] || [s.payment_status, 'slate'];
  const save = async (body) => {
    setBusy(true); setErr('');
    try { await api(`/api/submissions/admin/${s.id}`, token, { method: 'PATCH', body: JSON.stringify(body) }); onChanged(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete submission #${s.id} (${s.artist_name})? Use this for spam or tests only.`)) return;
    setBusy(true); setErr('');
    try { await api(`/api/submissions/admin/${s.id}`, token, { method: 'DELETE' }); onChanged(); } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <div className={`border bg-ink ${paid && s.payment_status === 'paid' ? 'border-brand' : 'border-ink-line'}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-ink-soft" aria-expanded={open}>
        {s.cover_url ? <img src={s.cover_url} alt="" className="h-12 w-12 shrink-0 object-cover" /> : <span className="h-12 w-12 shrink-0 border border-ink-line bg-ink-soft" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-bone">{s.artist_name}</span><span className="truncate text-sm text-bone-dim">{s.title}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Pill tone={paid ? 'brand' : 'slate'}>{s.package === 'bundle' ? bundleLabel : paid ? 'Skip the Line $5' : 'Free'}</Pill>
            {paid && <Pill tone={payTone}>{payLabel}</Pill>}
            {s.origin_site === 'pluggpress' && <Pill tone="slate">via PluggPress.com</Pill>}
            <Pill tone={s.submission_status === 'published' ? 'up' : s.submission_status === 'declined' ? 'down' : 'slate'}>{STATUS[s.submission_status]}</Pill>
            <span className="text-xs text-bone-dim">#{s.id} · {new Date(s.created_at).toLocaleString()}{s.paid_at ? ` · paid ${new Date(s.paid_at).toLocaleString()}` : ''}</span>
          </div>
        </div>
        <span className="text-xs text-bone-dim">{open ? 'Hide' : 'Open'}</span>
      </button>
      {open && (
        <div className="grid gap-4 border-t border-ink-line p-4 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0 space-y-3 text-sm text-bone">
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1">
              <dt className="text-bone-dim">Email</dt><dd><a href={`mailto:${s.email}`} className="text-brand hover:underline">{s.email}</a></dd>
              {s.subgenre && <><dt className="text-bone-dim">Subgenre</dt><dd>{s.subgenre}</dd></>}
              {s.instagram_handle && <><dt className="text-bone-dim">Instagram</dt><dd><a href={`https://www.instagram.com/${s.instagram_handle}/`} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">@{s.instagram_handle}</a></dd></>}
              {LINKS.filter(([k]) => s[k]).map(([k, n]) => <Fragment key={k}><dt className="text-bone-dim">{n}</dt><dd className="truncate"><a href={s[k]} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">{s[k]}</a></dd></Fragment>)}
              {s.cover_url && <><dt className="text-bone-dim">Artwork</dt><dd><a href={s.cover_url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">Full size</a></dd></>}
              <dt className="text-bone-dim">Emails</dt><dd className="text-bone-dim">Team {s.owner_notified_at ? 'notified' : 'not sent'} · artist {s.artist_notified_at ? 'confirmation sent' : 'confirmation not sent'}</dd>
              {s.stripe_payment_intent && <><dt className="text-bone-dim">Stripe</dt><dd className="truncate text-bone-dim">{s.stripe_payment_intent}</dd></>}
            </dl>
            <p className="whitespace-pre-wrap border border-ink-line bg-ink-soft p-3 text-bone">{s.about}</p>
          </div>
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wide text-bone-dim">Editorial status
              <select value={s.submission_status} disabled={busy} onChange={(e) => save({ submission_status: e.target.value })} className={`${input} mt-1`}>
                {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="block text-xs font-bold uppercase tracking-wide text-bone-dim">Published article URL
              <input value={article} onChange={(e) => setArticle(e.target.value)} placeholder="https://2koveralls.com/..." className={`${input} mt-1`} />
            </label>
            <label className="block text-xs font-bold uppercase tracking-wide text-bone-dim">Notes (admin only)
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={`${input} mt-1`} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => save({ article_url: article, admin_notes: notes })} className={`${btn} border-brand bg-brand text-ink`}>Save</button>
              {s.payment_status !== 'paid' && s.payment_status !== 'refunded' && <button type="button" disabled={busy} onClick={remove} className={`${btn} border-down/30 text-down hover:bg-down/10`}>Delete</button>}
            </div>
            {err && <p className="text-xs text-down">{err}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SubmissionsManager() {
  const navigate = useNavigate();
  const token = localStorage.getItem('adminToken');
  const [admin] = useState(() => { try { return JSON.parse(localStorage.getItem('adminInfo') || 'null'); } catch { return null; } });
  const [view, setView] = useState('queue');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api(`/api/submissions/admin?view=${view}`, token).then((d) => { setData(d); setError(''); })
      .catch((e) => (e.status === 401 ? navigate('/admin/login') : setError(e.message)));
  }, [view, token, navigate]);
  useEffect(() => { if (!token) navigate('/admin/login'); else load(); }, [token, navigate, load]);

  const logout = () => { localStorage.removeItem('adminToken'); localStorage.removeItem('adminInfo'); navigate('/admin/login'); };
  return (
    <AdminLayout admin={admin} onLogout={logout} title="Music Submissions" subtitle="Submit Your Music: paid Skip the Line articles first">
      <div className="space-y-4 p-6">
        {data && (!data.checkout_enabled || !data.email_configured) && (
          <div className="border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-bone">
            {!data.checkout_enabled && <p><strong>Paid checkout is off.</strong> Skip the Line shows on the site but cannot be bought until Stripe is configured.</p>}
            {!data.email_configured && <p><strong>Email is not configured.</strong> Submissions are saved here, but no notification or confirmation emails are sent.</p>}
          </div>
        )}
        <div className="flex flex-wrap gap-1.5">
          {VIEWS.map(([k, n]) => (
            <button key={k} type="button" onClick={() => setView(k)} className={`${btn} ${view === k ? 'border-brand bg-brand text-ink' : 'border-ink-line text-bone hover:bg-ink-soft'}`}>
              {n}{data?.counts ? ` (${data.counts[k]})` : ''}
            </button>
          ))}
        </div>
        <Panel title={VIEWS.find(([k]) => k === view)[1]} subtitle={view === 'queue' ? 'Paid first, then free; oldest first' : undefined} icon="list">
          <div className="space-y-2 p-4">
            {error && <p className="text-sm text-down">{error}</p>}
            {!data ? <p className="text-sm text-bone-dim">Loading…</p>
              : !data.submissions.length ? <p className="text-sm text-bone-dim">Nothing here.</p>
                : data.submissions.map((s) => <Row key={s.id} s={s} token={token} onChanged={load} />)}
          </div>
        </Panel>
      </div>
    </AdminLayout>
  );
}
