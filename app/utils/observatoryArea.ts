import type { MultiPolygon, Polygon, Position } from "geojson";

const radians = Math.PI / 180;
const earthRadiusKm = 6371.0088;

function ringArea(ring: Position[]): number | null {
  const first = ring[0];
  const last = ring.at(-1);
  if (!first || !last || ring.length < 4 || first[0] !== last[0] || first[1] !== last[1]) return null;

  let sum = 0;
  for (let index = 1; index < ring.length; index++) {
    const [startLongitude, startLatitude] = ring[index - 1] ?? [];
    const [endLongitude, endLatitude] = ring[index] ?? [];
    if (startLongitude === undefined || startLatitude === undefined || endLongitude === undefined || endLatitude === undefined) return null;
    const delta = ((endLongitude - startLongitude + 540) % 360 - 180) * radians;
    sum += delta * (Math.sin(startLatitude * radians) + Math.sin(endLatitude * radians));
  }
  return Math.abs(sum * earthRadiusKm ** 2 / 2);
}

export function observatoryAreaKm2(geometry: Polygon | MultiPolygon): number | null {
  const parts = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  let area = 0;
  for (const [outline, ...holes] of parts) {
    const exterior = outline ? ringArea(outline) : null;
    if (exterior === null) return null;
    let part = exterior;
    for (const hole of holes) {
      const interior = ringArea(hole);
      if (interior === null) return null;
      part -= interior;
    }
    if (part <= 0) return null;
    area += part;
  }
  return Number.isFinite(area) && area > 0 ? area : null;
}
