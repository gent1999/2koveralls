// Crawler HTML for /labels/:slug (see api/_reference.js).
import { renderDetail } from '../_reference.js';

export default function handler(req, res) {
  return renderDetail('labels', req, res);
}
