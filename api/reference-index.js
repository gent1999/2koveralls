// Crawler HTML for the directory pages /artists, /albums, /songs, /labels
// (?kind=..., set by the renderer route). See api/_reference.js.
import { renderIndex } from './_reference.js';

export default function handler(req, res) {
  return renderIndex(String(req.query.kind || ''), req, res);
}
