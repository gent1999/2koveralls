// Research Center API client (admin token from localStorage, like the other
// admin pages). Errors throw an ApiError carrying the server's JSON body.
const API_URL = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || `Request failed (${status})`);
    this.status = status;
    this.body = body || {};
  }
}

export const token = () => localStorage.getItem('adminToken');

export async function rapi(method, path, body, { raw = false } = {}) {
  const res = await fetch(`${API_URL}/api/research${path}`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), Authorization: `Bearer ${token()}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) {
    window.location.assign('/admin/login');
    throw new ApiError(401, { message: 'Session expired' });
  }
  if (raw) {
    if (!res.ok) throw new ApiError(res.status, {});
    return res;
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

/** Downloads a file from an authenticated endpoint. */
export async function download(path, filename) {
  const res = await rapi('GET', path, null, { raw: true });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function uploadArtistImage(artistId, file) {
  const fd = new FormData();
  fd.append('image', file);
  const res = await fetch(`${API_URL}/api/research/artists/${artistId}/images/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token()}` }, body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

let metaPromise = null;
/** Grid / section / statistic definitions (cached for the session). */
export const loadMeta = () => (metaPromise ||= rapi('GET', '/meta').catch((e) => { metaPromise = null; throw e; }));
