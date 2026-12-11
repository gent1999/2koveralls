// Crawler HTML for /songs/:slug (see api/_reference.js).
import { renderDetail } from '../_reference.js';

export default function handler(req, res) {
  return renderDetail('songs', req, res);
}
