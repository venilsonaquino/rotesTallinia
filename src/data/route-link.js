import { defaultJourney } from './route-journey.js';

function findLinkedJourney(lines, lineId, journeyId) {
  const line = lines.find((entry) => entry.id === lineId);
  if (!line) return null;
  const journey = line.journeys.find((entry) => entry.id === journeyId) ?? defaultJourney(line);
  return { lineId: line.id, journeyId: journey.id };
}

export function readRouteLink(search, lines) {
  const params = new URLSearchParams(search);
  const primary = findLinkedJourney(lines, params.get('linha'), params.get('sentido'));
  if (!primary) return null;

  const secondId = params.get('comparar');
  const comparison = secondId === primary.lineId
    ? null
    : findLinkedJourney(lines, secondId, params.get('sentidoComparado'));
  return { ...primary, comparison };
}

export function buildRouteLink(currentUrl, { lineId, journeyId, comparison }) {
  const url = new URL(currentUrl);
  const params = new URLSearchParams({ linha: lineId, sentido: journeyId });
  if (comparison) {
    params.set('comparar', comparison.lineId);
    params.set('sentidoComparado', comparison.journeyId);
  }
  url.search = params.toString();
  url.hash = '';
  return url.href;
}

