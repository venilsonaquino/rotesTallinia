import { stopsWithinRadius } from './nearby-stops.js';

export const DEFAULT_PLAN_RADIUS = 500;
export const PLAN_RADII = [300, DEFAULT_PLAN_RADIUS, 800];
const OPTIONS_PER_GROUP = 3;
const numberOrder = new Intl.Collator('pt', { numeric: true });

export function createTripPlanner(catalog) {
  const stopsById = new Map(catalog.stops.filter((stop) => stop.coordinates).map((stop) => [stop.id, stop]));
  const services = catalog.lines.flatMap((line) => line.journeys.map((journey) => ({
    lineId: line.id, number: line.number, journey,
  })));

  function nearDestination(destination, radius) {
    const stops = stopsWithinRadius(stopsById.values(), destination.coordinates, radius);
    const stopsByDistance = new Map(stops.map((entry) => [entry.stop.id, entry]));
    const results = services.flatMap((service) => {
      const nearest = service.journey.stopIds.reduce((closest, id) => {
        const entry = stopsByDistance.get(id);
        return entry && (!closest || entry.distance < closest.distance) ? entry : closest;
      }, null);
      return nearest ? [{ ...service, ...nearest }] : [];
    });
    results.sort((a, b) => a.distance - b.distance || numberOrder.compare(a.number, b.number));
    const groups = new Map();
    for (const service of results) {
      const group = groups.get(service.lineId) ?? { lineId: service.lineId, services: [] };
      group.services.push(service);
      groups.set(service.lineId, group);
    }
    return { stops, groups: [...groups.values()] };
  }

  function accessStops(point, radius) {
    if (point.stopId) {
      const stop = stopsById.get(point.stopId);
      return stop ? new Map([[stop.id, { stop, distance: 0 }]]) : new Map();
    }
    return new Map(stopsWithinRadius(stopsById.values(), point.coordinates, radius)
      .map((entry) => [entry.stop.id, entry]));
  }

  function itineraries(origin, destination, radius, closestExit = false) {
    // Rank before grouping so a closer alighting variant can replace the default.
    const compare = closestExit
      ? (a, b) => a.exitDistance - b.exitDistance || compareOptions(a, b)
      : compareOptions;
    if (origin.stopId && origin.stopId === destination.stopId) return { direct: [], transfers: [] };
    const board = accessStops(origin, radius);
    const alight = accessStops(destination, radius);
    if (!board.size || !alight.size) return { direct: [], transfers: [] };

    const onward = new Map();
    const direct = new Map();
    const transfers = new Map();

    for (const service of services) {
      // Scan backwards so a drop-off candidate always follows the possible connection.
      const stopIds = service.journey.stopIds;
      const exits = new Map();
      const bestByTransfer = new Map();
      for (let index = stopIds.length - 1; index >= 0; index -= 1) {
        const id = stopIds[index];
        const transferStop = stopsById.get(id);
        if (transferStop) {
          for (const exit of exits.values()) {
            if (exit.stop.id === id) continue;
            const leg = makeLeg(service, transferStop, index, exit.stop, exit.index);
            const byExit = bestByTransfer.get(id) ?? new Map();
            const current = byExit.get(exit.stop.id);
            if (!current || leg.stopCount < current.leg.stopCount) {
              byExit.set(exit.stop.id, { leg, distance: exit.distance });
              bestByTransfer.set(id, byExit);
            }
          }
        }
        if (alight.has(id)) exits.set(id, { ...alight.get(id), index });
      }
      for (const [id, exitsAtStop] of bestByTransfer) {
        const options = onward.get(id) ?? [];
        options.push(...exitsAtStop.values());
        onward.set(id, options);
      }
    }

    for (const service of services) {
      const entries = new Map();
      const stopIds = service.journey.stopIds;
      stopIds.forEach((id, index) => {
        const dropOff = alight.get(id);
        const connections = onward.get(id);
        if (dropOff || connections) {
          for (const entry of entries.values()) {
            if (entry.stop.id === id) continue;
            if (dropOff) {
              keepBest(compare, direct, [makeLeg(service, entry.stop, entry.index, dropOff.stop, index)],
                entry.distance, dropOff.distance);
            }
            for (const next of connections ?? []) {
              if (next.leg.lineId === service.lineId || next.leg.to.id === entry.stop.id) continue;
              const firstLeg = makeLeg(service, entry.stop, entry.index, next.leg.from, index);
              keepBest(compare, transfers, [firstLeg, next.leg], entry.distance, next.distance);
            }
          }
        }
        if (board.has(id)) entries.set(id, { ...board.get(id), index });
      });
    }

    const ranked = (options) => [...options.values()].sort(compare).slice(0, OPTIONS_PER_GROUP);
    return { direct: ranked(direct), transfers: ranked(transfers) };
  }

  return { nearDestination, itineraries };
}

function makeLeg(service, from, fromIndex, to, toIndex) {
  return { ...service, from, fromIndex, to, toIndex, stopCount: toIndex - fromIndex };
}

function keepBest(compare, options, legs, accessDistance, exitDistance) {
  const key = JSON.stringify(legs.map(({ lineId, journey }) => [lineId, journey.destination]));
  const option = {
    id: key, legs, accessDistance, exitDistance,
    stopCount: legs.reduce((total, leg) => total + leg.stopCount, 0),
    missingTraces: legs.filter(({ journey }) => !journey.coordinates).length,
  };
  const current = options.get(key);
  if (!current || compare(option, current) < 0) options.set(key, option);
}

function compareOptions(a, b) {
  return a.accessDistance + a.exitDistance - b.accessDistance - b.exitDistance ||
    a.stopCount - b.stopCount || a.missingTraces - b.missingTraces ||
    numberOrder.compare(a.legs[0].number, b.legs[0].number);
}
