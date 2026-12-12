import L from 'leaflet';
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

  function drawTrace(journey, secondary, focused) {
    if (!journey.coordinates) return;
    const geometry = journey.coordinates.map(toLatLng);
    L.polyline(geometry, {
      color: secondary ? COMPARISON_COLOR : ROUTE_COLOR,
      opacity: focused ? 0.9 : 0.5,
      weight: focused ? 4 : 2.8,
      dashArray: secondary ? '6 7' : undefined,
      interactive: false,
    }).addTo(paths);
    if (service) {
      for (const point of geometry) bounds.extend(point);
    }
  }

  addPoint('destination', destination);
  if (origin) {
    addPoint('origin', origin);
    if (option) {
      option.legs.forEach(({ journey, from, to }, index) => {
        drawTrace(journey, index > 0, true);
        addPoint(index === 0 ? 'boarding' : 'transfer', from);
        if (index === option.legs.length - 1) addPoint('arrival', to);
      });
    }
  } else {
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
