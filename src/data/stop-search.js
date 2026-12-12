const stopOrder = new Intl.Collator('pt', { numeric: true, sensitivity: 'base' });

function normalizeName(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/ħ/g, 'h').replace(/[’']/g, '').trim();
}

function normalizeCode(code) {
  return code.trim().replace(/^0+(?=\d)/, '');
}

export function findStops(stops, query) {
  const search = normalizeName(query);
  if (!search) return [];
  const byCode = /^\d+$/.test(search);
  const key = byCode ? normalizeCode(search) : search;
  const matches = [];
  for (const stop of stops) {
    const value = byCode ? normalizeCode(stop.id) : normalizeName(stop.name);
    if (byCode ? !value.startsWith(key) : !value.includes(key)) continue;
    const rank = value === key ? 0 : value.startsWith(key) ? 1 : 2;
    matches.push({ stop, rank });
  }
  return matches.sort((a, b) => a.rank - b.rank ||
    stopOrder.compare(a.stop.name, b.stop.name) || stopOrder.compare(a.stop.id, b.stop.id))
    .map(({ stop }) => stop);
}

export function exactStopMatch(stop, query) {
  return /^\d+$/.test(query.trim())
    ? normalizeCode(stop.id) === normalizeCode(query)
    : normalizeName(stop.name) === normalizeName(query);
}

export function findStopServices(lines, stopId) {
  const services = [];
  for (const line of lines) {
    const destinations = new Map();
    for (const journey of line.journeys) {
      if (!journey.stopIds.includes(stopId)) continue;
      const current = destinations.get(journey.destination);
      if (!current || (!current.coordinates && journey.coordinates)) destinations.set(journey.destination, journey);
    }
    for (const journey of destinations.values()) {
      services.push({
        lineId: line.id, number: line.number, journeyId: journey.id, destination: journey.destination,
      });
    }
  }
  return services.sort((a, b) => stopOrder.compare(a.number, b.number));
}
