// Submit Your Music: 1) choose a package, 2) submission details.
//   Free Submission ($0): considered for an article, standard queue.
//   Skip the Line ($5): buys a dedicated, published article on 2KOveralls.com (priority).
// Server2K /api/submissions saves the submission; the paid package continues to Stripe
// Checkout and is only marked paid by Stripe's verified webhook. Cover artwork goes straight
// to Cloud808 with a short-lived upload policy. The draft is kept in sessionStorage so a
// package switch or a canceled checkout never loses what the artist typed.
// Article coverage is editorial and separate from the database, statistics and 2K ratings.
import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, ImagePlus, Loader2, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL;
const DRAFT_KEY = '2k.submit.draft.v1';
const ABOUT_MIN = 50;
const COVER_MAX = 5 * 1024 * 1024;
const COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SUBGENRES = ['Trap', 'Drill', 'Boom Bap', 'Underground', 'Melodic Rap', 'Rage', 'Plugg', 'Conscious', 'West Coast', 'Southern', 'Jersey Club', 'R&B / Hip-Hop', 'Other'];

const PACKAGES = {
  free: {
    key: 'free', name: 'Free Submission', price: '$0', cta: 'Submit Free', eta: '5–7 day estimated review',
    points: ['Consideration for a dedicated article on 2KOveralls.com', 'Editorial coverage written by our team', 'Streaming links embedded in the article', 'Standard review queue', '5–7 day estimated review turnaround'],
  },
  skip_line: {
    key: 'skip_line', name: 'Skip the Line', price: '$5', cta: 'Get Featured — $5', eta: '1–2 day estimated turnaround',
    points: ['Dedicated article published on 2KOveralls.com', 'Editorial coverage written by our team', 'Streaming links and cover artwork included', 'Priority processing', '1–2 day estimated turnaround'],
  },
};
const LINK_FIELDS = [
  ['spotify_url', 'Spotify Link', 'https://open.spotify.com/...'],
  ['youtube_url', 'YouTube Link', 'https://youtube.com/watch?v=...'],
  ['apple_music_url', 'Apple Music Link', 'https://music.apple.com/...'],
  ['soundcloud_url', 'SoundCloud Link', 'https://soundcloud.com/...'],
];
const EMPTY = { artist_name: '', email: '', title: '', subgenre: '', instagram_handle: '', about: '', spotify_url: '', youtube_url: '', apple_music_url: '', soundcloud_url: '' };

const loadDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null'); } catch { return null; } };
const input = 'w-full border border-ink-line bg-white px-3 py-2 text-[14px] text-bone placeholder-bone-dim/60 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand';
const label = 'mb-1 block text-[12px] font-bold uppercase tracking-wide text-bone';

async function post(path, body) {
  const r = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(data.message || `Request failed (${r.status})`); e.status = r.status; e.data = data; throw e; }
  return data;
}

function uploadCover(file, onProgress) {
  return post('/api/submissions/cover-upload', { contentType: file.type, size: file.size }).then((sig) => new Promise((resolve, reject) => {
    const fd = new FormData();
    Object.entries(sig.fields).forEach(([k, v]) => fd.append(k, v));
    fd.append('file', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', sig.url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(sig.publicUrl) : reject(new Error('The artwork upload failed. Try another image.')));
    xhr.onerror = () => reject(new Error('The artwork upload failed. Check your connection.'));
    xhr.send(fd);
  }));
}

function PackageCard({ pkg, onPick }) {
  const paid = pkg.key === 'skip_line';
  return (
    <article className={`flex flex-col border p-5 sm:p-6 ${paid ? 'theme-dark border-2 border-brand bg-[#111111] text-white' : 'border-ink-line bg-white'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${paid ? 'text-brand' : 'text-bone-dim'}`}>{paid ? 'Paid article' : 'Standard'}</p>
          <h2 className="mt-1 font-head text-[22px] font-extrabold uppercase leading-none">{pkg.name}</h2>
        </div>
        <p className="font-head text-[34px] font-black leading-none">{pkg.price}</p>
      </div>
      <p className={`mt-3 text-[13.5px] leading-snug ${paid ? 'text-white/80' : 'text-bone-dim'}`}>
        {paid ? <>You are buying a <strong className="text-white">published article on 2KOveralls.com</strong>, written by our editorial team. Not a review or feedback.</>
          : 'Send your music to our editors. Selected records get a dedicated article.'}
      </p>
      <ul className={`mt-4 flex-1 space-y-2 border-t pt-4 text-[14px] ${paid ? 'border-white/15' : 'border-ink-line'}`}>
        {pkg.points.map((p) => (
          <li key={p} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" strokeWidth={3} aria-hidden /><span>{p}</span></li>
        ))}
      </ul>
      <button type="button" onClick={() => onPick(pkg.key)}
        className={`mt-5 w-full px-4 py-3 text-[13px] font-extrabold uppercase tracking-wider transition-colors ${paid ? 'bg-brand text-black hover:bg-[#ff8a2a]' : 'border-2 border-bone text-bone hover:bg-bone hover:text-ink'}`}>
        {pkg.cta}
      </button>
    </article>
  );
}

function Field({ id, title, error, hint, children, required }) {
  return (
    <div>
      <label htmlFor={id} className={label}>{title}{required && <span className="text-brand"> *</span>}</label>
      {children}
      {error ? <p id={`${id}-err`} className="mt-1 text-[12.5px] font-semibold text-[#c0262d]">{error}</p> : hint ? <p className="mt-1 text-[12px] text-bone-dim">{hint}</p> : null}
    </div>
  );
}

function Done({ kind, status }) {
  const paid = kind === 'skip_line';
  return (
    <div className="border border-ink-line bg-white p-6 text-center sm:p-10">
      <span className="mx-auto flex h-12 w-12 items-center justify-center bg-brand text-black"><Check className="h-6 w-6" strokeWidth={3} aria-hidden /></span>
      <h2 className="mt-4 font-head text-[26px] font-extrabold uppercase leading-none">{paid ? (status === 'paid' ? 'Payment confirmed' : 'Payment received') : 'Submission received'}</h2>
      <p className="mx-auto mt-3 max-w-md text-[14.5px] text-bone-dim">
        {paid
          ? (status === 'paid'
            ? 'Your Skip the Line article is in the priority queue. Our team will write and publish it on 2KOveralls.com, usually within 1–2 days. A confirmation email is on its way.'
            : status === 'unknown' ? 'Thanks. If your payment went through, your article is in the priority queue and a confirmation email will follow. Questions: contact@pluggpress.com.'
              : <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Confirming your payment with Stripe…</span>)
          : 'Thanks for sending your music. Our editors review free submissions in the standard queue, about 5–7 days. Check your inbox for a confirmation.'}
      </p>
    </div>
  );
}

export default function SubmitMusic() {
  const [params, setParams] = useSearchParams();
  const draft = loadDraft();
  const [pkg, setPkg] = useState(draft?.pkg || null);
  const [data, setData] = useState({ ...EMPTY, ...(draft?.data || {}) });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [cover, setCover] = useState(null); // { file, preview }
  const [progress, setProgress] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(true);
  const [done, setDone] = useState(null); // { kind, status }
  const honeypot = useRef(null);
  const formTop = useRef(null);

  useEffect(() => {
    fetch(`${API}/api/submissions/config`).then((r) => r.json()).then((c) => setCheckoutOpen(!!c.checkout_enabled)).catch(() => {});
  }, []);
  useEffect(() => { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ pkg, data })); }, [pkg, data]);
  useEffect(() => () => cover?.preview && URL.revokeObjectURL(cover.preview), [cover]);

  // back from Stripe Checkout
  const checkout = params.get('checkout');
  const sessionId = params.get('session_id');
  useEffect(() => {
    if (checkout === 'success' && sessionId) {
      sessionStorage.removeItem(DRAFT_KEY);
      let tries = 0; let stop = false;
      const poll = () => fetch(`${API}/api/submissions/checkout-status?session_id=${encodeURIComponent(sessionId)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((s) => {
        if (stop) return;
        if (s?.payment_status === 'paid') return setDone({ kind: 'skip_line', status: 'paid' });
        tries += 1;
        if (tries > 15) return setDone({ kind: 'skip_line', status: 'unknown' });
        setDone({ kind: 'skip_line', status: 'pending' });
        setTimeout(poll, 2000);
      });
      poll();
      return () => { stop = true; };
    }
    return undefined;
  }, [checkout, sessionId]);
  const canceled = checkout === 'canceled';

  const set = (k) => (e) => { setData((d) => ({ ...d, [k]: e.target.value })); setMessage(""); if (errors[k] || (errors.links && k.endsWith('_url'))) setErrors((x) => ({ ...x, [k]: undefined, links: k.endsWith('_url') ? undefined : x.links })); };
  const pick = (key) => {
    setPkg(key); setMessage('');
    if (canceled) setParams({}, { replace: true });
    requestAnimationFrame(() => formTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const pickCover = (file) => {
    setErrors((x) => ({ ...x, cover_url: undefined }));
    if (!file) return;
    if (!COVER_TYPES.includes(file.type)) { setErrors((x) => ({ ...x, cover_url: 'Use a JPG, PNG or WebP image.' })); return; }
    if (file.size > COVER_MAX) { setErrors((x) => ({ ...x, cover_url: 'Artwork can be up to 5 MB.' })); return; }
    setCover({ file, preview: URL.createObjectURL(file) });
  };

  const check = () => {
    const e = {};
    if (!data.artist_name.trim()) e.artist_name = 'Artist or group name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email.trim())) e.email = 'Enter a valid email address.';
    if (!data.title.trim()) e.title = 'Song or project title is required.';
    if (data.about.trim().length < ABOUT_MIN) e.about = `Tell us about your music in at least ${ABOUT_MIN} characters.`;
    if (!LINK_FIELDS.some(([k]) => data[k].trim())) e.links = 'Add at least one streaming link.';
    LINK_FIELDS.forEach(([k, name]) => { if (data[k].trim() && !/^https:\/\//i.test(data[k].trim())) e[k] = `Use the full ${name.replace(' Link', '')} link (https://...).`; });
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setMessage('');
    const e = check();
    setErrors(e);
    if (Object.keys(e).length) { setMessage('Check the highlighted fields.'); return; }
    try {
      let coverUrl = null;
      if (cover) { setBusy('Uploading artwork…'); setProgress(0); coverUrl = await uploadCover(cover.file, setProgress); setProgress(null); }
      setBusy(pkg === 'skip_line' ? 'Opening secure checkout…' : 'Sending…');
      const res = await post('/api/submissions', { ...data, package: pkg, cover_url: coverUrl, website: honeypot.current?.value || '' });
      if (pkg === 'skip_line' && res.url) { window.location.assign(res.url); return; }
      sessionStorage.removeItem(DRAFT_KEY);
      setDone({ kind: 'free' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setProgress(null);
      if (err.data?.errors) setErrors(err.data.errors);
      if (err.data?.code === 'checkout_disabled') setCheckoutOpen(false);
      setMessage(err.message);
    } finally {
      setBusy('');
    }
  };

  const selected = pkg && PACKAGES[pkg];
  const aboutLen = data.about.trim().length;
  const paidClosed = pkg === 'skip_line' && !checkoutOpen;

  return (
    <div className="mx-auto w-full max-w-[880px] px-4 py-6 sm:px-6 sm:py-8">
      <Helmet>
        <title>Submit Your Music | 2K Overalls</title>
        <meta name="description" content="Submit your music to 2K Overalls. Free submissions are considered for an article; Skip the Line ($5) gets a dedicated article published on 2KOveralls.com." />
      </Helmet>

      <header className="border-t-[3px] border-bone pt-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">Get featured</p>
        <h1 className="mt-1 font-head text-[30px] font-black uppercase leading-none sm:text-[38px]">Submit your music</h1>
        <p className="mt-2 max-w-2xl text-[14.5px] text-bone-dim">
          Pitch your record to the 2K Overalls editorial team. Every published article is written by us and lives on 2KOveralls.com.
        </p>
      </header>

      {done ? <div className="mt-6"><Done kind={done.kind} status={done.status} /></div> : (
        <>
          {/* step 1 */}
          {!selected && (
            <section className="mt-6" aria-labelledby="step1">
              <h2 id="step1" className="mb-3 text-[12px] font-bold uppercase tracking-[0.14em] text-bone-dim">Step 1 of 2 · Choose a package</h2>
              {canceled && <p className="mb-3 border-l-4 border-brand bg-white px-3 py-2 text-[13.5px]">Checkout was canceled and you were not charged. Your details are saved.</p>}
              <div className="grid gap-4 md:grid-cols-2">
                <PackageCard pkg={PACKAGES.free} onPick={pick} />
                <PackageCard pkg={PACKAGES.skip_line} onPick={pick} />
              </div>
            </section>
          )}

          {/* step 2 */}
          {selected && (
            <section className="mt-6 scroll-mt-24" ref={formTop} aria-labelledby="step2">
              <h2 id="step2" className="mb-3 text-[12px] font-bold uppercase tracking-[0.14em] text-bone-dim">Step 2 of 2 · Submission details</h2>
              <div className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3 ${pkg === 'skip_line' ? 'theme-dark border-2 border-brand bg-[#111111] text-white' : 'border-ink-line bg-white'}`}>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">Selected package</p>
                  <p className="font-head text-[18px] font-extrabold uppercase leading-tight">{selected.name} · {selected.price}</p>
                  <p className={`text-[12.5px] ${pkg === 'skip_line' ? 'text-white/75' : 'text-bone-dim'}`}>{pkg === 'skip_line' ? 'A dedicated article published on 2KOveralls.com · ' : 'Considered for an article · '}{selected.eta}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => pick(pkg === 'free' ? 'skip_line' : 'free')}
                    className={`px-3 py-2 text-[12px] font-bold uppercase tracking-wider ${pkg === 'skip_line' ? 'border border-white/30 hover:border-white' : 'border border-bone hover:bg-bone hover:text-ink'}`}>
                    Switch to {pkg === 'free' ? 'Skip the Line' : 'Free'}
                  </button>
                  <button type="button" onClick={() => { setPkg(null); setMessage(''); }} className={`inline-flex items-center gap-1 px-2 py-2 text-[12px] font-bold uppercase tracking-wider ${pkg === 'skip_line' ? 'text-white/80 hover:text-white' : 'text-bone-dim hover:text-bone'}`}>
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden />Change
                  </button>
                </div>
              </div>
              {canceled && <p className="mt-3 border-l-4 border-brand bg-white px-3 py-2 text-[13.5px]">Checkout was canceled and you were not charged. Your details are saved.</p>}

              <form onSubmit={submit} noValidate className="mt-4 border border-ink-line bg-white p-4 sm:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="artist_name" title="Artist/Group Name" required error={errors.artist_name}>
                    <input id="artist_name" value={data.artist_name} onChange={set('artist_name')} maxLength={200} autoComplete="organization" className={input} aria-invalid={!!errors.artist_name} />
                  </Field>
                  <Field id="email" title="Email" required error={errors.email}>
                    <input id="email" type="email" value={data.email} onChange={set('email')} maxLength={254} autoComplete="email" className={input} aria-invalid={!!errors.email} />
                  </Field>
                  <Field id="title" title="Song/Project Title" required error={errors.title}>
                    <input id="title" value={data.title} onChange={set('title')} maxLength={200} className={input} aria-invalid={!!errors.title} />
                  </Field>
                  <Field id="subgenre" title="Hip-Hop Subgenre">
                    <select id="subgenre" value={data.subgenre} onChange={set('subgenre')} className={input}>
                      <option value="">Select (optional)</option>
                      {SUBGENRES.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </Field>
                  <Field id="instagram_handle" title="Instagram Handle" error={errors.instagram_handle}>
                    <input id="instagram_handle" value={data.instagram_handle} onChange={set('instagram_handle')} maxLength={60} placeholder="@yourname" className={input} />
                  </Field>
                </div>

                <div className="mt-4">
                  <Field id="about" title="About Your Music" required error={errors.about}
                    hint={`${aboutLen < ABOUT_MIN ? `${ABOUT_MIN - aboutLen} more characters needed` : `${aboutLen} characters`}. The sound, the story, who you are.`}>
                    <textarea id="about" value={data.about} onChange={set('about')} rows={5} maxLength={5000} className={`${input} resize-y`} aria-invalid={!!errors.about} />
                  </Field>
                </div>

                <fieldset className="mt-5">
                  <legend className={label}>Streaming Links <span className="font-semibold normal-case tracking-normal text-bone-dim">(at least one)</span></legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {LINK_FIELDS.map(([k, name, ph]) => (
                      <div key={k}>
                        <label htmlFor={k} className="mb-1 block text-[12px] font-semibold text-bone-dim">{name}</label>
                        <input id={k} type="url" inputMode="url" value={data[k]} onChange={set(k)} placeholder={ph} maxLength={500} className={input} aria-invalid={!!errors[k]} />
                        {errors[k] && <p className="mt-1 text-[12.5px] font-semibold text-[#c0262d]">{errors[k]}</p>}
                      </div>
                    ))}
                  </div>
                  {errors.links && <p className="mt-2 text-[12.5px] font-semibold text-[#c0262d]">{errors.links}</p>}
                </fieldset>

                <div className="mt-5">
                  <span className={label}>Cover Artwork <span className="font-semibold normal-case tracking-normal text-bone-dim">(optional, JPG/PNG/WebP, max 5 MB)</span></span>
                  {cover ? (
                    <div className="flex items-center gap-3 border border-ink-line bg-ink-soft p-2">
                      <img src={cover.preview} alt="Cover artwork preview" className="h-16 w-16 object-cover" />
                      <div className="min-w-0 flex-1 text-[13px]"><p className="truncate font-semibold">{cover.file.name}</p><p className="text-bone-dim">{(cover.file.size / 1048576).toFixed(1)} MB</p></div>
                      <button type="button" onClick={() => setCover(null)} className="p-2 text-bone-dim hover:text-bone" aria-label="Remove artwork"><X className="h-4 w-4" /></button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center gap-3 border border-dashed border-ink-line bg-ink-soft px-3 py-3 text-[13.5px] text-bone-dim hover:border-brand hover:text-bone">
                      <ImagePlus className="h-5 w-5 text-brand" aria-hidden />Choose an image
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pickCover(e.target.files?.[0])} />
                    </label>
                  )}
                  {errors.cover_url && <p className="mt-1 text-[12.5px] font-semibold text-[#c0262d]">{errors.cover_url}</p>}
                </div>

                {/* bots fill this; people never see it */}
                <div className="hidden" aria-hidden="true"><label>Website<input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" /></label></div>

                <p className="mt-5 text-[12px] leading-snug text-bone-dim">
                  Article coverage is editorial and completely separate from inclusion in the 2K Overalls artist database, statistics and 2K Overall ratings, which are never paid.
                </p>

                {message && <p role="alert" className="mt-3 border-l-4 border-[#c0262d] bg-[#fbeeee] px-3 py-2 text-[13.5px] text-[#8a1c21]">{message}</p>}
                {paidClosed && <p className="mt-3 border-l-4 border-brand bg-ink-soft px-3 py-2 text-[13.5px]">Online payment for Skip the Line opens soon. You can send a free submission now; your details stay filled in.</p>}

                <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[12px] text-bone-dim">{pkg === 'skip_line' ? 'Secure payment by Stripe. You will be redirected to checkout.' : 'No payment needed.'}</p>
                  <button type="submit" disabled={!!busy || paidClosed}
                    className={`inline-flex items-center justify-center gap-2 px-6 py-3 text-[13px] font-extrabold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${pkg === 'skip_line' ? 'bg-brand text-black hover:bg-[#ff8a2a]' : 'bg-bone text-ink hover:bg-black'}`}>
                    {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{progress !== null ? `Uploading ${Math.round(progress * 100)}%` : busy}</>
                      : pkg === 'skip_line' ? 'Continue to Payment — $5' : 'Submit Free'}
                  </button>
                </div>
              </form>
            </section>
          )}
        </>
      )}
    </div>
  );
}
