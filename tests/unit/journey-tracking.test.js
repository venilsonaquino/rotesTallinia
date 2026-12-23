import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createJourneyTracking, initialProgress, pauseProgress, suggestBoarding, updateJourneyProgress } from '../../src/data/journey-tracking.js';

const catalog = JSON.parse(readFileSync(new URL('../../public/data/routes.json', import.meta.url)));
const line = catalog.lines.find((entry) => entry.number === '13A');
const model = createJourneyTracking(line.journeys.find((journey) => journey.destination === 'San Giljan'), catalog.stops);
const now = Date.now();

function at(progress) {
  const segment = model.segments.find((candidate) => candidate.offset + candidate.length >= progress);
  const ratio = (progress - segment.offset) / segment.length;
  return segment.start.map((value, dimension) => value + (segment.end[dimension] - value) * ratio);
}

function reading(progress, step, accuracy = 8) {
  return { coordinates: at(progress), timestamp: now + step * 4000, accuracy };
}

function advance(state, progress, step, accuracy = 8) {
  const fix = reading(progress, step, accuracy);
  return updateJourneyProgress(model, state, fix, fix.timestamp);
}

test('13A identifica embarque e só avança após aproximação e passagem consistente', () => {
  assert.equal(suggestBoarding(model, { coordinates: model.occurrences[0].stop.coordinates, accuracy: 10, timestamp: now }), 0);
  let state = initialProgress(0);
  for (const [step, distance] of [119, 200, 300, 400, 510, 560, 588, 620].entries()) {
    state = advance(state, distance, step);
    assert.equal(state.index, 0);
  }
  assert.equal(state.status, 'approaching');
  state = advance(state, 660, 8);
  assert.equal(state.index, 1);
  assert.equal(model.occurrences[state.index + 1].stop.name, 'Bombi 4');
  for (const [step, distance] of [700, 780, 870, 960, 1030, 1100, 1116, 1150, 1190].entries()) {
    state = advance(state, distance, step + 9);
  }
  assert.equal(state.index, 2);
  assert.equal(model.occurrences[state.index + 1].stop.name, 'Pieta');
});

test('saltos, precisão insuficiente e perda de sinal preservam a última referência', () => {
  let state = advance(initialProgress(0), 119, 0);
  state = advance(state, 900, 1);
  assert.equal(state.index, 0);
  assert.equal(state.status, 'off-route');
  state = advance(state, 560, 2, 200);
  assert.equal(state.status, 'paused');
  state = pauseProgress(state);
  assert.equal(state.index, 0);
  state = advance(state, 660, 20);
  assert.equal(state.index, 0);
  assert.equal(state.near, false);
});

test('parada sem coordenadas exige correção em vez de um salto automático', () => {
  const journey = { coordinates: null, stopIds: ['a', 'b', 'c'] };
  const stops = [
    { id: 'a', name: 'A', coordinates: [14.5, 35.9] },
    { id: 'b', name: 'B', coordinates: null },
    { id: 'c', name: 'C', coordinates: [14.505, 35.9] },
  ];
  const incomplete = createJourneyTracking(journey, stops);
  const state = updateJourneyProgress(incomplete, initialProgress(0),
    { coordinates: stops[2].coordinates, timestamp: now, accuracy: 10 }, now);
  assert.equal(state.index, 0);
  assert.equal(state.status, 'off-route');
});

test('sentido inverso da 13A acompanha o corredor local quando a partida não projeta no traçado', () => {
  const reverse = createJourneyTracking(line.journeys.find((journey) => journey.destination === 'Valletta'), catalog.stops);
  assert.equal(reverse.occurrences[0].progress, null);
  const [origin, target, following] = reverse.occurrences.map(({ stop }) => stop.coordinates);
  const interpolate = (a, b, ratio) => a.map((value, dimension) => value + ratio * (b[dimension] - value));
  const movement = [
    ...[0, 0.35, 0.65, 0.95, 1].map((ratio) => interpolate(origin, target, ratio)),
    ...[0.25, 0.45].map((ratio) => interpolate(target, following, ratio)),
  ];
  let state = initialProgress(0);
  for (const [step, coordinates] of movement.entries()) {
    const fix = { coordinates, timestamp: now + step * 4000, accuracy: 10 };
    state = updateJourneyProgress(reverse, state, fix, fix.timestamp);
  }
  assert.equal(state.index, 1);
  assert.equal(reverse.occurrences[state.index + 1].stop.name, 'Spinola');
});
