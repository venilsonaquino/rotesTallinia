import { distanceMeters } from './nearby-stops.js';

export const MAX_TRACKING_ACCURACY = 50;
export const MAX_FIX_AGE = 30_000;

function makeSegments(coordinates) {
  if (!coordinates) return [];
  let distance = 0;
  return coordinates.slice(1).map((end, index) => {
    const start = coordinates[index];
    const length = distanceMeters(start, end);
    const segment = { start, end, length, offset: distance };
    distance += length;
    return segment;
  });
}

function project(point, { start, end, length, offset }) {
  const longitudeScale = Math.cos(point[1] * Math.PI / 180);
  const x = (end[0] - start[0]) * longitudeScale;
  const y = end[1] - start[1];
  const ratio = length ? Math.max(0, Math.min(1,
    (((point[0] - start[0]) * longitudeScale * x) + ((point[1] - start[1]) * y)) / (x * x + y * y),
  )) : 0;
  const location = [start[0] + (end[0] - start[0]) * ratio, start[1] + y * ratio];
  return { distance: distanceMeters(point, location), progress: offset + length * ratio };
}

// Match each occurrence in the official stop sequence to the directed geometry.
// Refuse a match that is far from the shape or behind the previous stop.
export function createJourneyTracking(journey, stops) {
  const byId = new Map(stops.map((stop) => [stop.id, stop]));
  const segments = makeSegments(journey.coordinates);
  let previous = -Infinity;
  const occurrences = journey.stopIds.map((id) => {
    const stop = byId.get(id);
    let match = null;
    if (stop.coordinates && segments.length) {
      const candidates = segments.map((segment) => project(stop.coordinates, segment))
        .filter((point) => point.progress >= previous && point.distance <= 75);
      const bestDistance = Math.min(...candidates.map((point) => point.distance));
      // On overlapping portions prefer the first plausible occurrence in travel order.
      match = candidates.find((point) => point.distance <= bestDistance + 8) ?? null;
      if (match) previous = match.progress;
    }
    return { stop, progress: match?.progress ?? null };
  });
  return { segments, occurrences };
}

export function isTrackingFix(fix, now = Date.now()) {
  return Boolean(fix && fix.accuracy <= MAX_TRACKING_ACCURACY && now - fix.timestamp <= MAX_FIX_AGE);
}

export function suggestBoarding(model, fix) {
  if (!isTrackingFix(fix)) return null;
  const candidates = model.occurrences.slice(0, -1).flatMap(({ stop }, index) => stop.coordinates
    ? [{ index, distance: distanceMeters(stop.coordinates, fix.coordinates) }] : []);
  candidates.sort((a, b) => a.distance - b.distance);
  const [first, second] = candidates;
  if (!first || first.distance > Math.max(60, fix.accuracy + 30)) return null;
  if (second && second.distance - first.distance < Math.max(12, fix.accuracy)) return null;
  return first.index;
}

export function inferJourneyPosition(model, fix) {
  if (!isTrackingFix(fix)) return null;
  const boarding = suggestBoarding(model, fix);
  if (boarding !== null) return boarding;
  const candidates = model.segments.map((segment) => project(fix.coordinates, segment))
    .sort((a, b) => a.distance - b.distance);
  const [best] = candidates;
  if (!best || best.distance > Math.max(25, fix.accuracy + 12) || candidates.some((point) =>
    point.distance <= best.distance + Math.max(8, fix.accuracy / 2) && Math.abs(point.progress - best.progress) > 100)) return null;
  const index = model.occurrences.findLastIndex(({ progress }) => progress !== null && progress <= best.progress);
  const next = model.occurrences[index + 1];
  return index >= 0 && next?.progress != null && next.progress > best.progress ? index : null;
}

export function nearestDestinationStop(model, point, afterIndex = -1) {
  if (!point?.coordinates) return null;
  let closest = null;
  for (let index = afterIndex + 1; index < model.occurrences.length; index += 1) {
    const { stop } = model.occurrences[index];
    if (!stop.coordinates) continue;
    const distance = distanceMeters(stop.coordinates, point.coordinates);
    if (!closest || distance < closest.distance) closest = { index, stop, distance };
  }
  return closest;
}

export function initialProgress(index) {
  return { index, status: 'waiting', previous: null, near: false, beyond: 0, terminal: 0 };
}

export function pauseProgress(progress) {
  const next = initialProgress(progress.index);
  return { ...next, status: 'paused', previous: progress.previous };
}

function currentMatch(model, index, coordinates, accuracy) {
  const { occurrences, segments } = model;
  const last = occurrences[index];
  const next = occurrences[index + 1];
  const following = occurrences[index + 2];
  if (!last?.stop.coordinates || !next?.stop.coordinates) return null;
  if (!segments.length || last.progress === null || next.progress === null || next.progress <= last.progress + 10) {
    // With no shape, use only a local corridor between the adjacent known stops.
    const local = makeSegments([last.stop.coordinates, next.stop.coordinates,
      ...(following?.stop.coordinates ? [following.stop.coordinates] : [])]);
    const candidates = local.map((segment) => project(coordinates, segment))
      .sort((a, b) => a.distance - b.distance);
    const [projected] = candidates;
    if (candidates.some((point) => point.distance <= projected.distance + Math.max(8, accuracy / 2) &&
      Math.abs(point.progress - projected.progress) > 100)) return null;
    const target = distanceMeters(last.stop.coordinates, next.stop.coordinates);
    return target > 10 && projected.distance <= Math.max(25, accuracy + 12)
      ? { progress: projected.progress, target } : null;
  }
  const end = following?.progress ?? next.progress + 130;
  const candidates = segments.filter((segment) => segment.offset + segment.length >= last.progress - 40 &&
      segment.offset <= Math.max(end, next.progress + 50))
    .map((segment) => project(coordinates, segment))
    .filter((point) => point.progress >= last.progress - 40 && point.progress <= Math.max(end, next.progress + 50))
    .sort((a, b) => a.distance - b.distance);
  const [best] = candidates;
  if (!best || best.distance > Math.max(25, accuracy + 12)) return null;
  if (candidates.some((point) => point.distance <= best.distance + Math.max(8, accuracy / 2) &&
      Math.abs(point.progress - best.progress) > 100)) return null;
  return { progress: best.progress, target: next.progress };
}

// A stop must be approached in sequence and then passed on at least two
// consistent subsequent fixes. At the final stop two close fixes suffice.
// A gap, poor precision or ambiguous shape clears partial passage evidence.
export function updateJourneyProgress(model, state, fix, now = Date.now(), destinationIndex = model.occurrences.length - 1) {
  const { index } = state;
  if (index >= destinationIndex) return state;
  const next = model.occurrences[index + 1];
  if (!next) return state;
  if (!isTrackingFix(fix, now)) return pauseProgress(state);
  if (state.previous?.timestamp >= fix.timestamp) return state;
  const match = currentMatch(model, index, fix.coordinates, fix.accuracy);
  if (!match) return { ...initialProgress(index), status: 'off-route', previous: fix };
  const previous = state.previous;
  const seconds = previous ? (fix.timestamp - previous.timestamp) / 1000 : 0;
  const gap = previous && seconds > MAX_FIX_AGE / 1000;
  const jump = previous && !gap && distanceMeters(previous.coordinates, fix.coordinates) > 70 + 42 * seconds;
  const reversal = previous?.progress !== undefined && !gap && match.progress < previous.progress - Math.max(20, fix.accuracy);
  const reading = { ...fix, progress: match.progress };
  if (jump || reversal) return { ...initialProgress(index), status: 'off-route', previous: reading };

  const distance = distanceMeters(next.stop.coordinates, fix.coordinates);
  const delta = match.progress - match.target;
  const radius = Math.max(32, fix.accuracy + 14);
  const close = distance <= radius && Math.abs(delta) <= radius + 15;
  const near = (!gap && state.near) || close;
  const movedForward = previous?.progress !== undefined && match.progress >= previous.progress - 8;
  const passed = near && delta > Math.max(22, fix.accuracy) && distance > radius && movedForward;
  const beyond = passed ? (gap ? 0 : state.beyond) + 1 : 0;
  const lastStop = index + 1 === destinationIndex;
  const terminal = lastStop && close ? (gap ? 0 : state.terminal) + 1 : 0;
  if (beyond >= 2 || terminal >= 2) return { ...initialProgress(index + 1), status: 'tracking' };
  return { index, status: near ? 'approaching' : 'tracking', previous: reading, near, beyond, terminal };
}
