import L from 'leaflet';
import { createJourneyTracking } from '../data/journey-tracking.js';
import { COMPARISON_COLOR, ROUTE_COLOR } from './route-colors.js';

const toLatLng = ([longitude, latitude]) => L.latLng(latitude, longitude);
const POINTS = {
  origin: { symbol: 'A', label: 'Partida' },
  destination: { symbol: 'B', label: 'Destino' },
  boarding: { symbol: '↑', label: 'Embarque' },
  transfer: { symbol: '⇄', label: 'Troca' },
  arrival: { symbol: '↓', label: 'Desembarque' },
  nearby: { symbol: '•', label: 'Parada próxima' },
};

export function drawTripPlan(plan, { paths, markers, addNearbyStop }) {
  const { destination, origin, radius, nearby, service, option } = plan;
  const bounds = L.latLngBounds([]);
  const points = new Map();

  function addPoint(kind, point) {
    const position = toLatLng(point.coordinates);
    const key = position.toString(7);
    const current = points.get(key);
    const name = point.name ? ` · ${point.name}` : '';
    const label = `${POINTS[kind].label}${name}`;
    bounds.extend(position);
    if (current) {
      current.kinds.push(kind);
      current.labels.push(label);
    } else {
      points.set(key, { position, kinds: [kind], labels: [label] });
    }
  }

  function drawTrace(journey, secondary, focused, leg) {
    if (!journey.coordinates) return;
    let geometry = journey.coordinates.map(toLatLng);
    if (leg) {
      // Match repeated stops in travel order, including routes that loop back.
      const { occurrences, segments } = createJourneyTracking(journey, plan.stops);
      const start = occurrences[leg.fromIndex].progress;
      const end = occurrences[leg.toIndex].progress;
      if (start == null || end == null || end <= start) return;
      geometry = [
        toLatLng(leg.from.coordinates),
        ...segments.filter(({ offset }) => offset > start && offset < end).map(({ start }) => toLatLng(start)),
        toLatLng(leg.to.coordinates),
      ];
    }
    L.polyline(geometry, {
      color: secondary ? COMPARISON_COLOR : ROUTE_COLOR,
      opacity: focused ? 0.9 : 0.5,
      weight: focused ? 4 : 2.8,
      dashArray: secondary ? '6 7' : undefined,
      interactive: false,
    }).addTo(paths);
    if (service || leg) {
      for (const point of geometry) bounds.extend(point);
    }
  }

  addPoint('destination', destination);
  if (origin) {
    addPoint('origin', origin);
    if (option) {
      const connections = [[origin, option.legs[0].from], [option.legs.at(-1).to, destination]];
      for (const [a, b] of connections) {
        L.polyline([toLatLng(a.coordinates), toLatLng(b.coordinates)], {
          color: '#245ac4', weight: 3, dashArray: '2 7', interactive: false,
        }).addTo(paths);
      }
      option.legs.forEach((leg, index) => {
        const { journey, from, to } = leg;
        drawTrace(journey, index > 0, true, leg);
        addPoint(index === 0 ? 'boarding' : 'transfer', from);
        if (index === option.legs.length - 1) addPoint('arrival', to);
      });
    }
  } else if (plan.explore) {
    const circle = L.circle(toLatLng(destination.coordinates), {
      radius, weight: 2, color: ROUTE_COLOR, opacity: 0.7,
      fillOpacity: 0.06, interactive: false, dashArray: '4 5',
    }).addTo(paths);
    bounds.extend(circle.getBounds());
    if (service) {
      drawTrace(service.journey, false, true);
      addPoint('nearby', service.stop);
    } else {
      for (const { services } of nearby.groups) {
        for (const { journey } of services) drawTrace(journey, false, false);
      }
      for (const { stop } of nearby.stops) {
        if (!points.has(toLatLng(stop.coordinates).toString(7))) addNearbyStop(stop);
      }
    }
  }

  for (const { position, kinds, labels } of points.values()) {
    const [kind] = kinds;
    const label = labels.join(' · ');
    const pin = document.createElement('span');
    pin.className = `trip-map-pin trip-map-pin-${kind}`;
    pin.dataset.tripPoints = kinds.join(' ');
    pin.textContent = POINTS[kind].symbol;
    pin.setAttribute('role', 'img');
    pin.setAttribute('aria-label', label);
    pin.title = label;
    L.marker(position, {
      icon: L.divIcon({ className: 'trip-map-marker', html: pin, iconSize: [30, 30] }),
      interactive: false,
      keyboard: false,
      zIndexOffset: 500,
    }).addTo(markers);
  }
  return bounds;
}
