/**
 * Rough Bursa province box. Kestel content is in Kestel, but a district trip or a concert in the
 * city centre may be entered too; the box only catches swapped or mistyped coordinates
 * (docs/KARARLAR.md K-083, K-084).
 */
export const BURSA_BOUNDS = { minLat: 39.5, maxLat: 40.8, minLng: 28.0, maxLng: 30.1 } as const;

/** Field names that are wrong: both coordinates or neither, inside the Bursa box. */
export function geoErrors(lat: number | null, lng: number | null): string[] {
  if (lat === null && lng === null) return [];
  if (lat === null || lng === null) return ['lat', 'lng'];
  const b = BURSA_BOUNDS;
  const errors: string[] = [];
  if (lat < b.minLat || lat > b.maxLat) errors.push('lat');
  if (lng < b.minLng || lng > b.maxLng) errors.push('lng');
  return errors;
}
