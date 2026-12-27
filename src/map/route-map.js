import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { COMPARISON_COLOR, ROUTE_COLOR } from './route-colors.js';
import { drawTripPlan } from './trip-plan-layer.js';

const ISLANDS_BOUNDS = [[35.80, 14.17], [36.09, 14.59]];
const NETWORK_COLOR = '#38867d';
const ROUTE_TOUCH_RADIUS = 12;
const STOP_OVERVIEW_ZOOM = 15;
const BADGE_POSITIONS = [0.5, 0.3, 0.7, 0.15, 0.85, 0.05, 0.95];

function toLatLng([longitude, latitude]) {
  return L.latLng(latitude, longitude);
}

function createMapButtonMarker(position, options) {
  const { label, text, className, size, onClick } = options;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.textContent = text;
  button.addEventListener('click', onClick);
  L.DomEvent.disableClickPropagation(button);

  return L.marker(position, {
    interactive: false,
    keyboard: false,
    icon: L.divIcon({
      className: 'route-map-marker',
      html: button,
      iconSize: size,
    }),
  });
}

function getBadgeCandidates(points) {
  const distances = [0];
  for (let index = 1; index < points.length; index += 1) {
    distances.push(distances[index - 1] + points[index - 1].distanceTo(points[index]));
  }

  const totalDistance = distances.at(-1);
  if (!totalDistance) return [points[0]];

  return BADGE_POSITIONS.map((fraction) => {
    const distance = totalDistance * fraction;
    const end = distances.findIndex((value) => value >= distance);
    const start = end - 1;
    const progress = (distance - distances[start]) / (distances[end] - distances[start]);

    return L.latLng(
      points[start].lat + (points[end].lat - points[start].lat) * progress,
      points[start].lng + (points[end].lng - points[start].lng) * progress,
    );
  });
}

function drawStop(layer, stop, isTerminal, onActivate) {
  const popupContent = document.createElement('span');
  popupContent.textContent = stop.name;

  const marker = createMapButtonMarker(toLatLng(stop.coordinates), {
    label: `Parada ${stop.name}`,
    text: '',
    className: isTerminal ? 'route-map-stop route-map-stop-terminal' : 'route-map-stop',
    size: [24, 24],
    onClick: onActivate ?? (() => marker.openPopup()),
  });
  marker.bindPopup(popupContent, { offset: [0, -8] }).addTo(layer);
  return marker;
}

export function createRouteMap(container, { onSelectLine, onSelectStop, onBaseMapError }) {
  const map = L.map(container, {
    preferCanvas: true,
    zoomControl: false,
    minZoom: 8,
    maxZoom: 19,
    zoomSnap: 0.5,
  });
  container.setAttribute('role', 'region');
  container.setAttribute('aria-label', 'Mapa de rotas de Malta e Gozo');

  L.control.zoom({
    position: 'topright',
    zoomInTitle: 'Aproximar mapa',
    zoomOutTitle: 'Afastar mapa',
  }).addTo(map);
  map.attributionControl.setPrefix(false);
  const baseLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  });
  let baseMapFailed = false;
  baseLayer.on('loading', () => { baseMapFailed = false; });
  baseLayer.on('tileerror', () => {
    baseMapFailed = true;
    onBaseMapError(true);
  });
  baseLayer.on('load', () => onBaseMapError(baseMapFailed));
  baseLayer.addTo(map);

  const networkPane = map.createPane('network');
  networkPane.classList.add('route-map-network');
  const networkRenderer = L.canvas({ pane: 'network' });
  const accuracyRenderer = L.svg();
  const targetPane = map.createPane('trackingTarget');
  targetPane.classList.add('route-map-tracking-pane');
  const targetRenderer = L.svg({ pane: 'trackingTarget' });
  const positionPane = map.createPane('userPosition');
  positionPane.classList.add('route-map-position-pane');
  const positionRenderer = L.svg({ pane: 'userPosition' });
  const networkLayer = L.featureGroup().addTo(map);
  const selectedLayer = L.featureGroup().addTo(map);
  const badgeLayer = L.layerGroup().addTo(map);
  const overviewStopLayer = L.layerGroup().addTo(map);
  const stopLayer = L.layerGroup().addTo(map);
  const trackingLayer = L.layerGroup().addTo(map);
  const positionLayer = L.layerGroup().addTo(map);
  let latestLocation = null;
  let trackingTarget = null;
  let following = false;
  let followEnabled = false;
  let positionMarker;
  let positionAccuracy;
  let trackingMarker;
  let currentDataset;
  let networkRoutes = [];
  let badges = [];
  let activeLineId = null;
  let activeStopId = null;
  let nearbyMode = false;
  let plannerMode = false;
  let pickingPoint = false;
  let viewBeforePicking;
  let visibleOverviewStops = [];
  const journeyStopMarkers = new Map();
  let focusedStopMarker;
  let resizeFit;
  let framing = false;

  function selectFromMap(lineId) {
    map.closePopup();
    onSelectLine(lineId);
  }

  function activateStop(stop, event, candidates) {
    // At dense terminals, a neighboring marker can receive the actual tap.
    if (event.detail > 0) {
      const click = map.mouseEventToLayerPoint(event);
      let closestDistance = click.distanceTo(map.latLngToLayerPoint(toLatLng(stop.coordinates)));
      for (const candidate of candidates) {
        const distance = click.distanceTo(map.latLngToLayerPoint(toLatLng(candidate.coordinates)));
        if (distance < closestDistance) {
          stop = candidate;
          closestDistance = distance;
        }
      }
    }
    onSelectStop(stop.id);
  }

  function refreshOverviewStops() {
    overviewStopLayer.clearLayers();
    visibleOverviewStops = [];
    if (!currentDataset || activeLineId || activeStopId || nearbyMode || plannerMode ||
        pickingPoint || map.getZoom() < STOP_OVERVIEW_ZOOM) return;

    const bounds = map.getBounds();
    visibleOverviewStops = currentDataset.stops.filter((stop) =>
      stop.coordinates && bounds.contains(toLatLng(stop.coordinates)),
    );
    for (const stop of visibleOverviewStops) {
      drawStop(overviewStopLayer, stop, false, (event) => activateStop(stop, event, visibleOverviewStops));
    }
  }

  function handleMapClick(event) {
    if (pickingPoint) {
      map.panTo(event.latlng, { animate: false });
      return;
    }
    if (activeLineId || activeStopId || nearbyMode || plannerMode) return;
    const nearby = networkRoutes.flatMap(({ line, traces }) => {
      const distances = traces.map((trace) => trace.closestLayerPoint(event.layerPoint)?.distance ?? Infinity);
      return Math.min(...distances) <= ROUTE_TOUCH_RADIUS ? [line] : [];
    });
    if (!nearby.length) return;

    const content = document.createElement('div');
    const heading = document.createElement('p');
    heading.textContent = 'Linhas neste trecho';
    const list = document.createElement('div');
    list.className = 'route-map-line-list';
    for (const line of nearby) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = line.number;
      button.setAttribute('aria-label', `Selecionar linha ${line.number}`);
      button.addEventListener('click', () => selectFromMap(line.id));
      list.append(button);
    }
    content.append(heading, list);
    L.popup({ maxWidth: 250, autoPanPaddingTopLeft: [16, 60], autoPanPaddingBottomRight: [16, 75] })
      .setLatLng(event.latlng).setContent(content).openOn(map);
  }

  function positionBadges() {
    const { x: width, y: height } = map.getSize();
    const displayedBadges = [];
    const overviewSpacing = map.getZoom() <= 11.5 ? 66 : 0;

    for (const badge of badges) {
      const position = badge.candidates.find((candidate) => {
        const { x, y } = map.latLngToContainerPoint(candidate);
        const margin = badge.width / 2 + 8;
        return x >= margin && x <= width - margin && y >= 54 && y <= height - 32
          && displayedBadges.every((placed) => (
            Math.abs(placed.y - y) >= Math.max(37, overviewSpacing) ||
            Math.abs(placed.x - x) >= Math.max((placed.width + badge.width) / 2 + 6, overviewSpacing)
          ));
      });

      if (position) {
        const { x, y } = map.latLngToContainerPoint(position);
        displayedBadges.push({ x, y, width: badge.width });
        badge.marker.setLatLng(position).addTo(badgeLayer);
      } else {
        badgeLayer.removeLayer(badge.marker);
      }
    }
  }

  function fit(bounds, maxZoom, reserveControls = false) {
    resizeFit = { bounds, maxZoom, reserveControls };
    const size = map.getSize();
    framing = true;
    try {
      map.fitBounds(bounds, {
        maxZoom,
        paddingTopLeft: [24, reserveControls ? Math.min(114, size.y / 3) : Math.min(64, size.y / 5)],
        paddingBottomRight: [24, reserveControls ? Math.min(92, size.y / 3) : 24],
        animate: false,
      });
    } finally {
      framing = false;
    }
  }

  fit(ISLANDS_BOUNDS, 13);
  map.on('moveend', positionBadges);
  map.on('moveend', refreshOverviewStops);
  map.on('moveend', arrangeTrackingLabels);
  map.on('click', handleMapClick);
  map.on('dragstart zoomstart', () => {
    if (!framing) {
      resizeFit = undefined;
      following = false;
    }
  });
  const resizeObserver = new ResizeObserver(() => {
    map.invalidateSize();
    if (resizeFit) fit(resizeFit.bounds, resizeFit.maxZoom, resizeFit.reserveControls);
  });
  resizeObserver.observe(container);

  function loadNetwork(dataset) {
    if (dataset === currentDataset) return;
    currentDataset = dataset;
    networkLayer.clearLayers();
    networkRoutes = [];
    for (const line of dataset.lines) {
      const seenShapes = new Set();
      const traces = [];
      const candidates = [];
      for (const journey of line.journeys) {
        if (!journey.coordinates) continue;
        const shape = JSON.stringify(journey.coordinates);
        if (seenShapes.has(shape)) continue;
        seenShapes.add(shape);
        const points = journey.coordinates.map(toLatLng);
        traces.push(L.polyline(points, {
          renderer: networkRenderer, color: NETWORK_COLOR, opacity: 1, weight: 1.8, interactive: false,
        }).addTo(networkLayer));
        candidates.push(...getBadgeCandidates(points));
      }
      if (candidates.length) networkRoutes.push({ line, traces, candidates });
    }
  }

  function refreshBadges() {
    badgeLayer.clearLayers();
    badges = [];
    if (activeLineId || activeStopId || nearbyMode || plannerMode || pickingPoint) return;
    for (const { line, candidates } of networkRoutes) {
      const width = Math.max(36, 14 + line.number.length * 8);
      const marker = createMapButtonMarker(candidates[0], {
        label: `Selecionar linha ${line.number}`,
        text: line.number,
        className: 'route-map-badge',
        size: [width, 34],
        onClick: () => selectFromMap(line.id),
      });
      badges.push({ marker, candidates, width });
    }
    positionBadges();
  }

  function render(dataset, selection, savedView, plan) {
    const markerHadFocus = container.contains(document.activeElement)
      && document.activeElement.closest('.route-map-marker');
    selectedLayer.clearLayers();
    resizeFit = undefined;
    stopLayer.clearLayers();
    journeyStopMarkers.clear();
    focusedStopMarker = undefined;
    map.invalidateSize();
    loadNetwork(dataset);

    const line = dataset.lines.find((item) => item.id === selection.lineId);
    const journey = line?.journeys.find((item) => item.id === selection.journeyId) ?? line?.journeys[0];
    const comparisonLine = dataset.lines.find((item) => item.id === selection.comparison?.lineId);
    const comparisonJourney = comparisonLine?.journeys.find((item) => item.id === selection.comparison?.journeyId);
    activeLineId = line?.id ?? null;
    const selectedStop = dataset.stops.find((stop) => stop.id === selection.stopId);
    activeStopId = selectedStop?.id ?? null;
    const nearby = selection.nearby;
    nearbyMode = Boolean(nearby);
    plannerMode = Boolean(plan);
    refreshOverviewStops();
    networkPane.classList.toggle('route-map-network-muted', Boolean(journey || selectedStop || nearby));
    networkPane.classList.toggle('route-map-network-planner', plannerMode && !pickingPoint);
    refreshBadges();

    if (plan) {
      const bounds = drawTripPlan(plan, {
        paths: selectedLayer,
        markers: stopLayer,
        addNearbyStop: (stop) => drawStop(stopLayer, stop, false, () => onSelectStop(stop.id)),
      });
      fit(bounds, 16, true);
    } else if (journey) {
      const bounds = L.latLngBounds([]);
      if (journey.coordinates) {
        const points = journey.coordinates.map(toLatLng);
        L.polyline(points, { color: '#ffffff', weight: 8, interactive: false }).addTo(selectedLayer);
        L.polyline(points, { color: ROUTE_COLOR, weight: 4.5, opacity: 1, interactive: false }).addTo(selectedLayer);
      }
      if (comparisonJourney?.coordinates) {
        L.polyline(comparisonJourney.coordinates.map(toLatLng), {
          color: COMPARISON_COLOR, weight: 4, dashArray: '5 8', interactive: false,
        }).addTo(selectedLayer);
      }
      if (selectedLayer.getBounds().isValid()) bounds.extend(selectedLayer.getBounds());

      const stopsById = new Map(dataset.stops.map((stop) => [stop.id, stop]));
      const terminalIds = new Set([journey.stopIds[0], journey.stopIds.at(-1)]);
      const mappedStops = [...new Set(journey.stopIds)].map((id) => stopsById.get(id))
        .filter((stop) => stop.coordinates);
      for (const stop of mappedStops) {
        const marker = drawStop(stopLayer, stop, terminalIds.has(stop.id),
          (event) => activateStop(stop, event, mappedStops));
        journeyStopMarkers.set(stop.id, marker);
        bounds.extend(toLatLng(stop.coordinates));
      }
      fit(bounds.isValid() ? bounds : ISLANDS_BOUNDS, 16, true);
    } else if (nearby) {
      const currentPosition = toLatLng(nearby.coordinates);
      const bounds = L.latLngBounds([currentPosition]);
      for (const { stop, distance } of [...nearby.stops].reverse()) {
        const position = toLatLng(stop.coordinates);
        bounds.extend(position);
        createMapButtonMarker(position, {
          label: `Parada ${stop.name}, código ${stop.id}, ${Math.round(distance)} m`,
          text: '',
          className: 'route-map-stop route-map-nearby-stop',
          size: [36, 36],
          onClick: (event) => activateStop(stop, event, nearby.stops.map((entry) => entry.stop)),
        }).addTo(stopLayer);
      }
      fit(bounds, 17);
    } else if (selectedStop?.coordinates) {
      drawStop(stopLayer, selectedStop, true);
      programmaticView(() => map.setView(toLatLng(selectedStop.coordinates), 16, { animate: false }));
    } else {
      const bounds = L.latLngBounds(ISLANDS_BOUNDS).extend(networkLayer.getBounds());
      fit(bounds, 13);
      positionBadges();
    }

    if (savedView) {
      resizeFit = undefined;
      programmaticView(() => map.setView(savedView.center, savedView.zoom, { animate: false }));
    }

    if (markerHadFocus) container.focus({ preventScroll: true });
  }

  function programmaticView(action) {
    framing = true;
    try { action(); } finally { framing = false; }
  }

  function setLabelDirection(marker, direction, distance) {
    const tooltip = marker?.getTooltip();
    if (!tooltip || tooltip.options.direction === direction) return;
    tooltip.options.direction = direction;
    tooltip.options.offset = L.point(0, direction === 'bottom' ? distance : -distance);
    tooltip.update();
  }

  function arrangeTrackingLabels() {
    const positionLabel = positionMarker?.getTooltip().getElement();
    const targetLabel = trackingMarker?.getTooltip().getElement();
    if (!positionLabel || !targetLabel) {
      setLabelDirection(positionMarker, 'top', 10);
      setLabelDirection(trackingMarker, 'top', 14);
      return;
    }

    const position = map.latLngToContainerPoint(positionMarker.getLatLng());
    const target = map.latLngToContainerPoint(trackingMarker.getLatLng());
    const overlap = Math.abs(position.x - target.x) < (positionLabel.offsetWidth + targetLabel.offsetWidth) / 2 + 8 &&
      Math.abs(position.y - target.y) < Math.max(positionLabel.offsetHeight, targetLabel.offsetHeight) + 10;

    // Keep the user's label and the stop name separately legible when both
    // markers represent the same place (or project close together).
    setLabelDirection(positionMarker, overlap && position.y >= target.y ? 'bottom' : 'top', 10);
    setLabelDirection(trackingMarker, overlap && position.y < target.y ? 'bottom' : 'top', 14);
  }

  function updateUserPosition(location) {
    latestLocation = location;
    if (!location?.fix) {
      positionLayer.clearLayers();
      positionMarker = undefined;
      positionAccuracy = undefined;
      arrangeTrackingLabels();
      return;
    }
    const { coordinates, accuracy } = location.fix;
    const stale = location.status !== 'ready' && location.status !== 'imprecise';
    const point = toLatLng(coordinates);
    const color = stale ? '#627d8b' : '#245ac4';
    if (!positionMarker) {
      positionAccuracy = L.circle(point, { renderer: accuracyRenderer, radius: 0, stroke: false, interactive: false,
        className: 'route-map-location-accuracy', fillOpacity: 0.13 }).addTo(positionLayer);
      positionMarker = L.circleMarker(point, {
        renderer: positionRenderer, radius: 8, color: '#fff', weight: 3, fillOpacity: 1, interactive: false,
        className: 'route-map-user-location',
      }).bindTooltip('Sua localização', { direction: 'top', offset: [0, -10], permanent: true }).addTo(positionLayer);
    }
    positionMarker.setLatLng(point).setStyle({ fillColor: color }).setTooltipContent(stale ? 'Última posição' : 'Sua localização');
    positionAccuracy.setLatLng(point).setRadius(Number.isFinite(accuracy) ? accuracy : 0).setStyle({ fillColor: color });
    arrangeTrackingLabels();
    if (following && location.status === 'ready') frameTravel();
  }

  function frameTravel() {
    const fix = latestLocation?.fix;
    if (!fix || latestLocation.status !== 'ready') return;
    const position = toLatLng(fix.coordinates);
    const nextPoint = trackingTarget?.coordinates && toLatLng(trackingTarget.coordinates);
    resizeFit = undefined;
    programmaticView(() => {
      if (nextPoint && position.distanceTo(nextPoint) <= 2_500) {
        map.fitBounds(L.latLngBounds([position, nextPoint]), {
          maxZoom: 17, paddingTopLeft: [40, 100], paddingBottomRight: [44, 76], animate: false,
        });
      } else {
        map.setView(position, Math.max(map.getZoom(), 15), { animate: false });
      }
    });
  }

  function setTrackingTarget(target) {
    trackingTarget = target;
    trackingLayer.clearLayers();
    trackingMarker = undefined;
    if (target?.coordinates) {
      trackingMarker = L.circleMarker(toLatLng(target.coordinates), {
        renderer: targetRenderer, radius: 12, color: '#007b75', weight: 3,
        fillColor: '#e0f3ef', fillOpacity: 0.28, interactive: false, className: 'route-map-tracking-target',
      });
      const label = document.createElement('span');
      label.textContent = target.name;
      trackingMarker.bindTooltip(label, { direction: 'top', permanent: true, offset: [0, -14] }).addTo(trackingLayer);
    }
    arrangeTrackingLabels();
    if (following && target) frameTravel();
  }

  function setFollow(enabled) {
    followEnabled = enabled;
    following = enabled;
    if (enabled) frameTravel();
  }

  function centerLocation(fix) {
    following = followEnabled;
    if (following && latestLocation?.status === 'ready') {
      frameTravel();
    } else {
      resizeFit = undefined;
      programmaticView(() => map.setView(toLatLng(fix.coordinates), Math.max(map.getZoom(), 15), { animate: false }));
    }
  }

  function setPointPicking(active) {
    pickingPoint = active;
    container.classList.toggle('trip-map-picking', active);
    networkPane.classList.toggle('route-map-network-planner', plannerMode && !active);
    if (active) {
      viewBeforePicking = getView();
      resizeFit = undefined;
      map.closePopup();
      map.invalidateSize();
      if (map.getZoom() < 13) map.setZoom(13, { animate: false });
    }
    refreshOverviewStops();
    refreshBadges();
  }

  function getPointPickingView() {
    return viewBeforePicking;
  }

  function cancelPointPicking() {
    if (!viewBeforePicking) return;
    const { center, zoom } = viewBeforePicking;
    map.invalidateSize({ pan: false });
    programmaticView(() => map.setView(center, zoom, { animate: false }));
  }

  function locateRouteStop(id) {
    const marker = journeyStopMarkers.get(id);
    if (!marker) return;
    resizeFit = undefined;
    following = false;
    focusedStopMarker?.getElement()?.classList.remove('route-map-marker-focused');
    focusedStopMarker = marker;
    marker.getElement()?.classList.add('route-map-marker-focused');
    map.invalidateSize({ pan: false });
    programmaticView(() => map.setView(marker.getLatLng(), Math.max(map.getZoom(), 16), { animate: false }));
    marker.openPopup();
  }

  function destroy() {
    resizeObserver.disconnect();
    map.remove();
  }

  const getView = () => ({ center: map.getCenter(), zoom: map.getZoom() });
  return { render, locateRouteStop, getView, setPointPicking, getPointPickingView, cancelPointPicking,
    updateUserPosition, centerLocation, setTrackingTarget, setFollow, destroy };
}
