import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import AttributeEditor, { DEFAULT_ATTRIBUTE_ROWS } from '../../components/admin/AttributeEditor';
import ArticleLinker from '../../components/admin/ArticleLinker';

const TIERS = [
  { value: '', label: 'None' },
  { value: 'mainstream', label: 'Mainstream' },
  { value: 'rising', label: 'Rising' },
  { value: 'underground', label: 'Underground' },
  { value: 'legend', label: 'Legend' },
];

const inputClass = 'w-full border border-ink-line bg-ink px-3 py-2.5 text-sm text-bone placeholder-bone-dim focus:border-brand focus:outline-none';
const labelClass = 'mb-2 block text-xs font-medium uppercase tracking-wide text-bone-dim';

function OverallCreate() {
  const [admin, setAdmin] = useState(null);
  const [title, setTitle] = useState('');
  const [overall, setOverall] = useState('');
  const [content, setContent] = useState('');
  const [instagramLink, setInstagramLink] = useState('');
  const [artistTier, setArtistTier] = useState('');
  const [location, setLocation] = useState('');
  const [attributeRows, setAttributeRows] = useState(DEFAULT_ATTRIBUTE_ROWS);
  const [linkedArticleIds, setLinkedArticleIds] = useState([]);
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Phase 2: a rating belongs to one artist identity; the API asks when the name is ambiguous.
  const [artistCandidates, setArtistCandidates] = useState([]);
  const navigate = useNavigate();
  const API_URL = import.meta.env.VITE_API_URL;

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    const adminInfo = localStorage.getItem('adminInfo');
    if (adminInfo) setAdmin(JSON.parse(adminInfo));
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminInfo');
    navigate('/admin/login');
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e, artistChoice = {}) => {
    e?.preventDefault?.();
    setError('');
    setLoading(true);

    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/admin/login');
      return;
    }

    if (!image) {
      setError('Please select an image');
      setLoading(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('content', content);
      formData.append('image', image);
      if (overall) {
        formData.append('overall', overall);
      }
      if (instagramLink) {
        formData.append('instagram_link', instagramLink);
      }
      if (artistTier) {
        formData.append('artist_tier', artistTier);
      }
      if (location) {
        formData.append('location', location);
      }
      const attributesObj = Object.fromEntries(
        attributeRows.filter(r => r.label.trim() && r.value !== '').map(r => [r.label.trim(), Number(r.value)])
      );
      if (Object.keys(attributesObj).length > 0) {
        formData.append('attributes', JSON.stringify(attributesObj));
      }
      formData.append('koveralls_article_ids', linkedArticleIds.join(','));
      if (artistChoice.artist_id) formData.append('artist_id', String(artistChoice.artist_id));
      if (artistChoice.confirm_new) formData.append('confirm_new_artist', 'true');

      const response = await fetch(`${API_URL}/api/overalls`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        setArtistCandidates(response.status === 409 && Array.isArray(data.candidates) ? data.candidates : []);
        throw new Error(data.error || 'Failed to create overall');
      }

      navigate('/admin/overalls');
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout
      admin={admin}
      onLogout={handleLogout}
      title="Create New Overall"
      actions={
        <button
          onClick={() => navigate('/admin/overalls')}
          className="border border-ink-line px-4 py-2 text-xs font-bold uppercase tracking-wider text-bone-dim transition-colors hover:border-bone hover:text-bone"
        >
          Back to List
        </button>
      }
    >
      <div className="mx-auto max-w-3xl">
        {error && (
          <div className="mb-4 border border-down/30 bg-down/10 px-4 py-3 text-sm text-down">
            {error}
          </div>
        )}
        {artistCandidates.length > 0 && (
          <div className="mb-4 border border-brand/30 bg-brand/[.05] p-3 text-sm">
            <div className="mb-2 text-bone">Which artist is this rating for?</div>
            <div className="flex flex-wrap gap-2">
              {artistCandidates.filter((c) => !c.has_overall).map((c) => (
                <button key={c.id} type="button" disabled={loading} onClick={() => { setArtistCandidates([]); handleSubmit(null, { artist_id: c.id }); }} className="border border-ink-line px-2.5 py-1 text-bone hover:border-brand/60">
                  {c.stage_name} #{c.id}{c.is_research_subject ? '' : ' (stub)'}
                </button>
              ))}
              {artistCandidates.filter((c) => c.has_overall).map((c) => (
                <span key={c.id} className="px-2.5 py-1 text-bone-dim">{c.stage_name} #{c.id} is already rated</span>
              ))}
              <button type="button" disabled={loading} onClick={() => { setArtistCandidates([]); handleSubmit(null, { confirm_new: true }); }} className="border border-brand/50 px-2.5 py-1 text-brand hover:bg-brand/10">
                A different artist: create a new identity
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 border border-ink-line bg-ink-soft p-6">
          <div>
            <label htmlFor="title" className={labelClass}>Title *</label>
            <input
              type="text"
              id="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
              placeholder="e.g., Kendrick Lamar"
            />
          </div>

          <div>
            <label htmlFor="overall" className={labelClass}>Overall Rating</label>
            <input
              type="number"
              id="overall"
              value={overall}
              onChange={(e) => setOverall(e.target.value)}
              min="0"
              max="99"
              className={inputClass}
              placeholder="e.g., 99"
            />
            <p className="mt-1 text-xs text-bone-dim">
              Enter the 2K overall rating (0-99)
            </p>
          </div>

          <div>
            <label htmlFor="image" className={labelClass}>Overall Image *</label>
            <input
              type="file"
              id="image"
              accept="image/*"
              required
              onChange={handleImageChange}
              className={`${inputClass} file:mr-3 file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-bold file:uppercase file:text-ink`}
            />
            {imagePreview && (
              <div className="mt-4">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="max-w-sm border border-ink-line"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="instagramLink" className={labelClass}>Instagram Link</label>
            <input
              type="url"
              id="instagramLink"
              value={instagramLink}
              onChange={(e) => setInstagramLink(e.target.value)}
              className={inputClass}
              placeholder="https://www.instagram.com/p/..."
            />
            <p className="mt-1 text-xs text-bone-dim">
              Link to the Instagram post for this overall
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="artistTier" className={labelClass}>Artist Tier</label>
              <select
                id="artistTier"
                value={artistTier}
                onChange={(e) => setArtistTier(e.target.value)}
                className={inputClass}
              >
                {TIERS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <p className="mt-1 text-xs text-bone-dim">
                Powers Board filters, Rookie Class, and Rankings views
              </p>
            </div>
            <div>
              <label htmlFor="location" className={labelClass}>Location</label>
              <input
                type="text"
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={inputClass}
                placeholder="e.g., Atlanta, GA"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Attributes</label>
            <AttributeEditor rows={attributeRows} onChange={setAttributeRows} />
            <p className="mt-1 text-xs text-bone-dim">
              Shown on the hero and Overall detail page. Leave value blank to skip that attribute.
            </p>
          </div>

          <div>
            <label className={labelClass}>Related Coverage</label>
            <ArticleLinker selectedIds={linkedArticleIds} onChange={setLinkedArticleIds} />
          </div>

          <div>
            <label htmlFor="content" className={labelClass}>Content/Explanation *</label>
            <textarea
              id="content"
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className={inputClass}
              placeholder="Explain the rating and why this artist deserves this overall..."
            />
            <p className="mt-2 text-xs text-bone-dim">
              Supports Markdown formatting
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/admin/overalls')}
              className="border border-ink-line px-4 py-2 text-xs font-bold uppercase tracking-wider text-bone-dim transition-colors hover:border-bone hover:text-bone"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="border border-brand bg-brand px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink transition-colors hover:bg-brand-dim disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Overall'}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

export default OverallCreate;
