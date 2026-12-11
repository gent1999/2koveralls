// Crawler HTML for /albums/:slug (see api/_reference.js).
import { renderDetail } from '../_reference.js';

export default function handler(req, res) {
  return renderDetail('albums', req, res);
}
