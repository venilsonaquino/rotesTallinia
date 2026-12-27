// Photon expects west, south, east, north in longitude/latitude order.
const maltaBounds = [14.17, 35.78, 14.59, 36.1];

export async function findPlaces(term, signal) {
  const params = new URLSearchParams({ q: term, bbox: maltaBounds.join(','), limit: '6' });
  const response = await fetch('https://photon.komoot.io/api/?' + params, {
    signal, credentials: 'omit', referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error('Busca indisponível');
  const data = await response.json();
  const [west, south, east, north] = maltaBounds;
  return data.features.flatMap(({ geometry, properties }) => {
    if (geometry?.type !== 'Point' || !properties || !Array.isArray(geometry.coordinates)) return [];
    const [lng, lat] = geometry.coordinates;
    if (!(Number.isFinite(lng) && Number.isFinite(lat) &&
        lng >= west && lng <= east && lat >= south && lat <= north)) return [];
    const street = [properties.street, properties.housenumber].filter(Boolean).join(' ');
    const name = properties.name || street || properties.city;
    if (!name) return [];
    const detail = [...new Set([street, properties.district, properties.city, properties.state]
      .filter((value) => value && value !== name))].join(' · ');
    return [{ name, detail: detail || 'Malta', coordinates: [lng, lat] }];
  });
}
