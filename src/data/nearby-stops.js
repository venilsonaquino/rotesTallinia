const EARTH_RADIUS_METERS = 6_371_000;
export const NEARBY_RADIUS_METERS = 1_000;
const MAX_NEARBY_STOPS = 8;

const radians = (degrees) => degrees * Math.PI / 180;

export function distanceMeters([longitude, latitude], [stopLongitude, stopLatitude]) {
  const latitudeGap = radians(stopLatitude - latitude);
  const longitudeGap = radians(stopLongitude - longitude);
  const haversine = Math.sin(latitudeGap / 2) ** 2 +
    Math.cos(radians(latitude)) * Math.cos(radians(stopLatitude)) * Math.sin(longitudeGap / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

export function stopsWithinRadius(stops, coordinates, radius) {
  const nearby = [];
  for (const stop of stops) {
    if (!stop.coordinates) continue;
    const distance = distanceMeters(coordinates, stop.coordinates);
    if (distance <= radius) nearby.push({ stop, distance });
  }
  return nearby.sort((a, b) => a.distance - b.distance);
}

export function findNearbyStops(stops, coordinates) {
  return stopsWithinRadius(stops, coordinates, NEARBY_RADIUS_METERS).slice(0, MAX_NEARBY_STOPS);
}
