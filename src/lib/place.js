/** Region of an artist's hometown (else birthplace): "Canton, Ohio" -> "Ohio". Mirrors the API's facet. */
export function locationOf(a) {
  const place = a?.hometown || a?.birthplace;
  if (!place) return null;
  const parts = String(place).split('/')[0].split(',').map((s) => s.trim()).filter(Boolean);
  return parts.length >= 2 ? parts[1] : parts[0];
}
