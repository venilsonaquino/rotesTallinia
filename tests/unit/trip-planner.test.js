import assert from 'node:assert/strict';
import test from 'node:test';
import { createTripPlanner } from '../../src/data/trip-planner.js';

function fixture(lines) {
  const names = { A: 'Partida', B: 'Destino', X: 'Terminal', Y: 'Terminal' };
  const stops = Object.entries(names).map(([id, name], index) => ({
    id, name, coordinates: [14.5, 35.9 + index * 0.0002],
  }));
  const catalog = {
    stops,
    lines: lines.map((stopIds, index) => ({
      id: String(index),
      number: String(index),
      journeys: [{ id: String(index), destination: stopIds.at(-1), stopIds, coordinates: null }],
    })),
  };
  const point = (stop) => ({ stopId: stop.id, coordinates: stop.coordinates });
  return { planner: createTripPlanner(catalog), a: point(stops[0]), b: point(stops[1]) };
}

test('usa a ocorrência válida de paradas repetidas em um percurso circular', () => {
  const { planner, a, b } = fixture([['B', 'X', 'A', 'X', 'B']]);
  const { direct } = planner.itineraries(a, b, 500);
  assert.equal(direct.length, 1);
  assert.equal(direct[0].legs[0].fromIndex, 2);
  assert.equal(direct[0].legs[0].toIndex, 4);
});

test('paradas homônimas com códigos distintos não formam conexão', () => {
  const { planner, a, b } = fixture([['A', 'X'], ['Y', 'B']]);
  assert.deepEqual(planner.itineraries(a, b, 500), { direct: [], transfers: [] });
});

test('troca se dá na ordem de cada sentido e no mesmo código de parada', () => {
  const { planner, a, b } = fixture([['A', 'X'], ['X', 'B']]);
  const { direct, transfers } = planner.itineraries(a, b, 500);
  assert.equal(direct.length, 0);
  assert.equal(transfers.length, 1);
  const [first, second] = transfers[0].legs;
  assert.equal(first.to.id, second.from.id);
  assert.deepEqual(planner.itineraries(b, a, 500), { direct: [], transfers: [] });
});

test('priorizar o desembarque compara apenas as paradas alcançáveis e mantém a parada exata', () => {
  const { planner, a, b } = fixture([['A', 'X'], ['Y', 'B']]);
  const start = { coordinates: a.coordinates };
  const end = { coordinates: b.coordinates };
  const normal = planner.itineraries(start, end, 100);
  const nearest = planner.itineraries(start, end, 100, true);
  assert.equal(normal.direct[0].legs[0].to.id, 'X');
  assert.equal(nearest.direct[0].legs[0].to.id, 'B');
  assert.equal(nearest.direct[0].exitDistance, 0);
  assert.equal(planner.itineraries(a, b, 100, true).direct.length, 0);
});
