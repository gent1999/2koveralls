// 2K Overalls TV: upload, edit, publish, reorder and delete homepage videos.
// The MP4 goes straight from the browser to Cloud808 with a short-lived upload
// policy from the API (POST /api/tv/upload); the API's tv-worker then re-encodes it
// for the web and generates the thumbnail, so a new video shows "Processing" first.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import { Panel, Pill } from '../../components/admin/ui';

const API_URL = import.meta.env.VITE_API_URL;
const MAX_BYTES = 100 * 1000 * 1000; // Cloudflare's request limit in front of Cloud808
const inputClass = 'w-full border border-ink-line bg-ink px-3 py-2.5 text-sm text-bone placeholder-bone-dim focus:border-brand focus:outline-none';
const labelClass = 'mb-1.5 block text-xs font-medium uppercase tracking-wide text-bone-dim';
const btn = 'border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40';
const STATUS = { pending: ['Waiting', 'slate'], processing: ['Processing', 'brand'], ready: ['Ready', 'up'], failed: ['Failed', 'down'] };

const mb = (n) => `${(Number(n) / 1048576).toFixed(1)} MB`;
const localInput = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };

function api(path, token, opts = {}) {
  return fetch(`${API_URL}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers || {}) },
  }).then(async (r) => {
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body.message || `Request failed (${r.status})`);
    return body;
  });
}

/** POSTs the file to Cloud808 with the signed policy, reporting progress (0..1). */
function uploadToStorage(sig, file, onProgress) {
  return new Promise((resolve, reject) => {
    const fd = new FormData();
    Object.entries(sig.fields).forEach(([k, v]) => fd.append(k, v));
    fd.append('file', file); // after the policy fields
    const xhr = new XMLHttpRequest();
    xhr.open('POST', sig.url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Storage refused the upload (${xhr.status}).`)));
    xhr.onerror = () => reject(new Error('Upload failed. Check the connection and try again.'));
    xhr.send(fd);
  });
}

function ArtistPicker({ value, onChange }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) return undefined;
    const timer = setTimeout(() => {
      fetch(`${API_URL}/api/reference/search?q=${encodeURIComponent(t)}`).then((r) => r.json())
        .then((d) => setHits((d.artists || []).slice(0, 6))).catch(() => setHits([]));
    }, 200);
    return () => clearTimeout(timer);
  }, [q]);
  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 border border-ink-line bg-ink px-3 py-2 text-sm text-bone">
        <span>{value.name}</span>
        <button type="button" onClick={() => onChange(null)} className="text-xs text-bone-dim hover:text-down">Remove</button>
      </div>
    );
  }
  return (
    <div className="relative">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search artists (optional)" className={inputClass} />
      {q.trim().length >= 2 && hits.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-10 border border-ink-line bg-ink-soft shadow-xl">
          {hits.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => { onChange({ id: a.id, name: a.name, slug: a.slug }); setQ(''); setHits([]); }}
                className="block w-full px-3 py-2 text-left text-sm text-bone hover:bg-brand/10">{a.name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function UploadForm({ token, onCreated }) {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [title, setTitle] = useState('');
  const [instagram, setInstagram] = useState('');
  const [artist, setArtist] = useState(null);
  const [date, setDate] = useState(() => localInput(Date.now()));
  const [publish, setPublish] = useState(true);
  const [rights, setRights] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const pick = (f) => {
    setError('');
    if (!f) return;
    if (!['video/mp4', 'video/quicktime'].includes(f.type)) { setError('Choose an MP4 (or MOV) video.'); return; }
    if (f.size > MAX_BYTES) { setError(`This file is ${mb(f.size)}. Videos can be up to 100 MB.`); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
  };

  const reset = () => {
    setFile(null); setPreview(''); setTitle(''); setInstagram(''); setArtist(null);
    setDate(localInput(Date.now())); setRights(false); setProgress(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!file) { setError('Choose a video first.'); return; }
    if (!rights) { setError('Confirm that we have permission to publish this video and its audio.'); return; }
    try {
      setProgress(0);
      const sig = await api('/api/tv/upload', token, { method: 'POST', body: JSON.stringify({ contentType: file.type, size: file.size }) });
      await uploadToStorage(sig, file, setProgress);
      setProgress(1);
      await api('/api/tv', token, {
        method: 'POST',
        body: JSON.stringify({
          title, instagram_url: instagram.trim(), artist_id: artist?.id ?? null,
          published_at: new Date(date).toISOString(), is_published: publish, original_url: sig.publicUrl, rights_confirmed: true,
        }),
      });
      reset();
      onCreated();
    } catch (err) {
      setError(err.message);
      setProgress(null);
    }
  };

  const busy = progress !== null;
  return (
    <Panel title="Add a video" subtitle="MP4, 9:16, up to 100 MB. It is optimized for the web and gets a thumbnail automatically." icon="add">
      <form onSubmit={submit} className="grid gap-5 p-5 lg:grid-cols-[220px_1fr]">
        <div>
          <div className="relative aspect-[9/16] w-full overflow-hidden border border-ink-line bg-ink">
            {preview ? <video src={preview} className="h-full w-full object-cover" controls muted playsInline />
              : <button type="button" onClick={() => fileRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-bone-dim hover:text-brand">
                  <span className="text-3xl leading-none">+</span>Choose video
                </button>}
          </div>
          <input ref={fileRef} type="file" accept="video/mp4,video/quicktime" className="mt-2 w-full text-xs text-bone-dim file:mr-2 file:border-0 file:bg-brand file:px-2.5 file:py-1 file:text-xs file:font-bold file:uppercase file:text-ink" onChange={(e) => pick(e.target.files?.[0])} disabled={busy} />
          {file && <p className="mt-1 text-xs text-bone-dim">{mb(file.size)}</p>}
        </div>
        <div className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="tv-title">Title</label>
            <input id="tv-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required className={inputClass} disabled={busy} />
          </div>
          <div>
            <label className={labelClass} htmlFor="tv-ig">Instagram post URL</label>
            <input id="tv-ig" value={instagram} onChange={(e) => setInstagram(e.target.value)} required placeholder="https://www.instagram.com/reel/..." className={inputClass} disabled={busy} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className={labelClass}>Artist</span>
              <ArtistPicker value={artist} onChange={setArtist} />
            </div>
            <div>
              <label className={labelClass} htmlFor="tv-date">Publication date</label>
              <input id="tv-date" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} required className={inputClass} disabled={busy} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-bone">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="accent-brand" disabled={busy} />
            Publish when processing finishes (from the publication date)
          </label>
          <label className="flex items-start gap-2 text-sm text-bone">
            <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-0.5 accent-brand" disabled={busy} />
            I confirm we have permission to publish this video and its audio on 2K Overalls.
          </label>
          {busy && (
            <div>
              <div className="h-2 w-full overflow-hidden bg-ink"><div className="h-full bg-brand transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
              <p className="mt-1 text-xs text-bone-dim">{progress < 1 ? `Uploading… ${Math.round(progress * 100)}%` : 'Saving…'}</p>
            </div>
          )}
          {error && <p className="text-sm text-down">{error}</p>}
          <button type="submit" disabled={busy || !file} className={`${btn} border-brand bg-brand px-6 py-2.5 text-ink hover:bg-brand-dim`}>Upload video</button>
        </div>
      </form>
    </Panel>
  );
}

function VideoRow({ v, i, count, token, onChanged, onMove, onHome }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(v.title);
  const [instagram, setInstagram] = useState(v.instagram_url);
  const [artist, setArtist] = useState(v.artist);
  const [date, setDate] = useState(localInput(v.published_at));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [label, tone] = STATUS[v.status] || [v.status, 'slate'];

  const act = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); onChanged(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const save = () => act(async () => {
    await api(`/api/tv/${v.id}`, token, { method: 'PATCH', body: JSON.stringify({ title, instagram_url: instagram.trim(), artist_id: artist?.id ?? null, published_at: new Date(date).toISOString() }) });
    setEditing(false);
  });
  const scheduled = new Date(v.published_at) > new Date();

  return (
    <div className="flex gap-4 border border-ink-line bg-ink p-3">
      <div className="relative aspect-[9/16] w-[108px] shrink-0 overflow-hidden border border-ink-line bg-ink-soft">
        {v.video_url ? <video src={v.video_url} poster={v.poster_url || undefined} className="h-full w-full object-cover" controls muted playsInline preload="none" />
          : <div className="flex h-full items-center justify-center p-2 text-center text-[11px] text-bone-dim">{v.status === 'failed' ? 'No video' : 'Processing…'}</div>}
      </div>
      <div className="min-w-0 flex-1">
        {editing ? (
          <div className="space-y-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={inputClass} aria-label="Title" />
            <input value={instagram} onChange={(e) => setInstagram(e.target.value)} className={inputClass} aria-label="Instagram post URL" />
            <div className="grid gap-3 sm:grid-cols-2">
              <ArtistPicker value={artist} onChange={setArtist} />
              <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} aria-label="Publication date" />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={save} disabled={busy} className={`${btn} border-brand bg-brand text-ink`}>Save</button>
              <button type="button" onClick={() => setEditing(false)} className={`${btn} border-ink-line text-bone-dim`}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-bone">{v.title}</h3>
              <Pill tone={tone} pulse={v.status === 'processing'}>{label}</Pill>
              <Pill tone={v.is_published ? 'up' : 'slate'}>{v.is_published ? (scheduled ? 'Scheduled' : 'Published') : 'Draft'}</Pill>
              {onHome && <Pill tone="brand">On homepage</Pill>}
            </div>
            <p className="mt-1 truncate text-xs text-bone-dim">
              <a href={v.instagram_url} target="_blank" rel="noopener noreferrer" className="hover:text-brand">{v.instagram_url}</a>
            </p>
            <p className="mt-1 text-xs text-bone-dim">
              {new Date(v.published_at).toLocaleString()}{v.artist ? ` · ${v.artist.name}` : ''}
              {v.width ? ` · ${v.width}×${v.height}` : ''}{v.duration_ms ? ` · ${(v.duration_ms / 1000).toFixed(0)} s` : ''}
              {v.video_bytes ? ` · ${mb(v.video_bytes)} (from ${mb(v.original_bytes)})` : ''}
            </p>
            {v.status === 'failed' && v.error && <p className="mt-1 text-xs text-down">{v.error}</p>}
          </>
        )}
        {error && <p className="mt-2 text-xs text-down">{error}</p>}
        {!editing && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => act(() => api(`/api/tv/${v.id}`, token, { method: 'PATCH', body: JSON.stringify({ is_published: !v.is_published }) }))}
              className={`${btn} ${v.is_published ? 'border-ink-line text-bone' : 'border-brand text-brand'} hover:bg-brand/10`}>{v.is_published ? 'Unpublish' : 'Publish'}</button>
            <button type="button" onClick={() => setEditing(true)} className={`${btn} border-ink-line text-bone hover:bg-ink-soft`}>Edit</button>
            <button type="button" disabled={busy || i === 0} onClick={() => onMove(i, -1)} className={`${btn} border-ink-line text-bone hover:bg-ink-soft`} aria-label="Move up">↑</button>
            <button type="button" disabled={busy || i === count - 1} onClick={() => onMove(i, 1)} className={`${btn} border-ink-line text-bone hover:bg-ink-soft`} aria-label="Move down">↓</button>
            {v.status === 'failed' && <button type="button" disabled={busy} onClick={() => act(() => api(`/api/tv/${v.id}/retry`, token, { method: 'POST' }))} className={`${btn} border-ink-line text-bone hover:bg-ink-soft`}>Retry</button>}
            <button type="button" disabled={busy} onClick={() => window.confirm(`Delete "${v.title}"? This removes the video files too.`) && act(() => api(`/api/tv/${v.id}`, token, { method: 'DELETE' }))}
              className={`${btn} border-down/30 text-down hover:bg-down/10`}>Delete</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TvManager() {
  const navigate = useNavigate();
  const token = localStorage.getItem('adminToken');
  const [admin] = useState(() => { try { return JSON.parse(localStorage.getItem('adminInfo') || 'null'); } catch { return null; } });
  const [videos, setVideos] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api('/api/tv/admin', token).then((d) => { setVideos(d.videos); setError(''); }).catch((err) => {
      if (/token|authoriz/i.test(err.message)) navigate('/admin/login'); else setError(err.message);
    });
  }, [token, navigate]);

  useEffect(() => { if (!token) navigate('/admin/login'); else load(); }, [token, navigate, load]);
  // refresh while something is still being processed
  const busy = videos?.some((v) => v.status === 'pending' || v.status === 'processing');
  useEffect(() => {
    if (!busy) return undefined;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [busy, load]);

  const move = async (i, d) => {
    const ids = videos.map((v) => v.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    setVideos(ids.map((id) => videos.find((v) => v.id === id)));
    try { await api('/api/tv/reorder', token, { method: 'POST', body: JSON.stringify({ ids }) }); } catch (err) { setError(err.message); }
    load();
  };

  // the three the homepage shows: published, processed, publication date reached, in list order
  const live = (v) => v.is_published && v.status === 'ready' && new Date(v.published_at) <= new Date();
  const onHome = new Set((videos || []).filter(live).slice(0, 3).map((v) => v.id));

  const logout = () => { localStorage.removeItem('adminToken'); localStorage.removeItem('adminInfo'); navigate('/admin/login'); };

  return (
    <AdminLayout admin={admin} onLogout={logout} title="2K Overalls TV" subtitle="Homepage videos: the top three published videos play on the homepage">
      <div className="space-y-6 p-6">
        <UploadForm token={token} onCreated={load} />
        <Panel title="Videos" subtitle="Order here = order on the homepage" icon="list">
          <div className="space-y-3 p-5">
            {error && <p className="text-sm text-down">{error}</p>}
            {!videos ? <p className="text-sm text-bone-dim">Loading…</p>
              : !videos.length ? <p className="text-sm text-bone-dim">No videos yet. Upload the first one above.</p>
                : videos.map((v, i) => <VideoRow key={v.id} v={v} i={i} count={videos.length} token={token} onChanged={load} onMove={move} onHome={onHome.has(v.id)} />)}
          </div>
        </Panel>
      </div>
    </AdminLayout>
  );
}
