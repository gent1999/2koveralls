// Crawler HTML for /artists/:slug (see api/_reference.js).
import { renderDetail } from '../_reference.js';

export default function handler(req, res) {
  return renderDetail('artists', req, res);
}
