import React, { useCallback, useEffect, useRef, useState } from 'react';
import { findNearbyStops, NEARBY_RADIUS_METERS } from '../data/nearby-stops.js';
import { loadRouteCatalog } from '../data/route-repository.js';
import { readRouteLink } from '../data/route-link.js';
import { defaultJourney } from '../data/route-journey.js';
import { AppFrame, BaseMapNotice, HistoryControls, LocationControl, MapRegion, Status, Title } from './app.styles.js';
import { RouteMapView } from './route-map-view.jsx';
import { RoutePanel } from './route-panel.jsx';
import { useMapHistory } from './use-map-history.js';

const NETWORK = {
  lineId: null, journeyId: null, stopId: null, nearby: null, comparison: null, returnToComparison: null,
  returnToNearby: null,
};
const LOCATION_ERRORS = {
  1: 'Permita o acesso à localização no navegador para ver as paradas próximas.',
  2: 'Não foi possível determinar sua localização.',
  3: 'A localização demorou demais. Tente novamente.',
};

function previousComparison(selection) {
  const { lineId, journeyId, comparison, returnToComparison } = selection;
  return comparison ? { lineId, journeyId, comparison } : returnToComparison;
}

export function App() {
  const [catalog, setCatalog] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [baseMapFailed, setBaseMapFailed] = useState(false);
  const mapRef = useRef(null);
  const { selection, view, setSelection, move, reset, canGoBack, canGoForward } = useMapHistory(NETWORK, mapRef);
  const [routeStopRequest, setRouteStopRequest] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [userPosition, setUserPosition] = useState(null);
  const locationRequest = useRef(0);

  useEffect(() => {
    const request = new AbortController();
    loadRouteCatalog({ signal: request.signal })
      .then((data) => {
        if (request.signal.aborted) return;
        const linkedRoute = readRouteLink(window.location.search, data.lines);
        if (linkedRoute) reset({ ...NETWORK, ...linkedRoute });
        setCatalog(data);
      })
      .catch((error) => {
        if (request.signal.aborted) return;
        console.error(error);
        setLoadFailed(true);
      });

    return () => {
      request.abort();
      locationRequest.current += 1;
    };
  }, []);

  const clearLocationRequest = useCallback(() => {
    locationRequest.current += 1;
    setLocating(false);
    setLocationMessage('');
  }, []);

  const selectLine = useCallback((lineId, journeyId) => {
    clearLocationRequest();
    if (lineId === null) {
      setSelection(NETWORK);
      return;
    }

    const line = catalog?.lines.find((entry) => entry.id === lineId);
    if (line) {
      const journey = line.journeys.find((entry) => entry.id === journeyId);
      setSelection((current) => !journey && current.lineId === lineId
        ? current
        : {
          ...NETWORK, lineId, journeyId: journey?.id ?? defaultJourney(line).id,
          comparison: current.comparison?.lineId === lineId ? null : current.comparison,
          returnToNearby: journey && current.stopId ? current.returnToNearby : null,
          returnToComparison: journey && current.stopId ? current.returnToComparison : null,
        },
      );
    }
  }, [catalog, clearLocationRequest, setSelection]);

  const selectedLine = catalog?.lines.find((line) => line.id === selection.lineId);
  const comparisonLine = catalog?.lines.find((line) => line.id === selection.comparison?.lineId);
  const selectedStop = catalog?.stops.find((stop) => stop.id === selection.stopId);
  const focusedRouteStop = routeStopRequest?.selection === selection ? routeStopRequest : null;

  const selectStop = useCallback((stopId) => {
    clearLocationRequest();
    setSelection((current) => ({
      ...NETWORK,
      stopId,
      returnToComparison: current.lineId
        ? { lineId: current.lineId, journeyId: current.journeyId, comparison: current.comparison }
        : current.returnToComparison,
      returnToNearby: current.nearby ?? current.returnToNearby,
    }));
  }, [clearLocationRequest, setSelection]);

  function restoreComparison() {
    clearLocationRequest();
    setSelection((current) => current.returnToComparison
      ? { ...NETWORK, ...current.returnToComparison }
      : current,
    );
  }

  function restoreNearby() {
    clearLocationRequest();
    setSelection((current) => current.returnToNearby
      ? { ...NETWORK, nearby: current.returnToNearby, returnToComparison: previousComparison(current) }
      : current,
    );
  }

  function selectJourney(journeyId) {
    if (selectedLine?.journeys.some((journey) => journey.id === journeyId)) {
      clearLocationRequest();
      setSelection((current) => ({ ...current, journeyId }));
    }
  }

  function selectComparisonLine(lineId) {
    const line = catalog.lines.find((entry) => entry.id === lineId);
    if (!line) return;
    clearLocationRequest();
    setSelection((current) => !current.lineId || current.lineId === lineId || current.comparison?.lineId === lineId
      ? current
      : { ...current, comparison: { lineId, journeyId: defaultJourney(line).id } },
    );
  }

  function selectComparisonJourney(journeyId) {
    if (comparisonLine?.journeys.some((journey) => journey.id === journeyId)) {
      clearLocationRequest();
      setSelection((current) => ({ ...current, comparison: { ...current.comparison, journeyId } }));
    }
  }

  function removeComparison() {
    clearLocationRequest();
    setSelection((current) => ({ ...current, comparison: null }));
  }

  function locateRouteStop(stop) {
    clearLocationRequest();
    setRouteStopRequest({ ...stop, selection });
  }

  function locateUser() {
    if (!navigator.geolocation || !window.isSecureContext) {
      setLocationMessage('A localização requer um navegador compatível e uma página segura (HTTPS).');
      return;
    }

    const requestId = ++locationRequest.current;
    setLocating(true);
    setLocationMessage('');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (requestId !== locationRequest.current) return;
      const coordinates = [coords.longitude, coords.latitude];
      const stops = findNearbyStops(catalog.stops, coordinates);
      setLocating(false);
      if (stops.length) {
        setUserPosition(coordinates);
        setSelection((current) => ({
          ...NETWORK,
          nearby: { coordinates, stops },
          returnToComparison: previousComparison(current),
        }));
      } else {
        setLocationMessage(`Nenhuma parada mapeada em até ${NEARBY_RADIUS_METERS / 1000} km da sua localização.`);
      }
    }, ({ code }) => {
      if (requestId !== locationRequest.current) return;
      setLocating(false);
      setLocationMessage(LOCATION_ERRORS[code] ?? LOCATION_ERRORS[2]);
    }, { timeout: 15_000, enableHighAccuracy: true });
  }

  function moveHistory(delta) {
    clearLocationRequest();
    setRouteStopRequest(null);
    move(delta);
  }

  return (
    <AppFrame>
      <MapRegion aria-labelledby="page-title">
        <Title id="page-title">Rotas de Malta</Title>
        <RouteMapView catalog={catalog} selection={selection} focusedRouteStop={focusedRouteStop}
          mapRef={mapRef} savedView={view}
          userPosition={userPosition}
          onSelectLine={selectLine} onSelectStop={selectStop} onBaseMapError={setBaseMapFailed} />
        <BaseMapNotice aria-live="polite">
          {baseMapFailed && 'Mapa-base indisponível total ou parcialmente. Você ainda pode selecionar linhas e paradas.'}
        </BaseMapNotice>
        {catalog && (
          <LocationControl>
            <button type="button" onClick={locateUser} disabled={locating}
              aria-label={locating ? 'Buscando localização…' : 'Usar minha localização'}
              title={locating ? 'Buscando localização…' : 'Usar minha localização'}>
              <span aria-hidden="true" />
            </button>
            <div role="status">{locationMessage}</div>
          </LocationControl>
        )}
        {catalog && (canGoBack || canGoForward) && (
          <HistoryControls aria-label="Histórico do mapa">
            <button type="button" aria-label="Voltar" title="Voltar" disabled={!canGoBack}
              onClick={() => moveHistory(-1)}>‹</button>
            <button type="button" aria-label="Avançar" title="Avançar" disabled={!canGoForward}
              onClick={() => moveHistory(1)}>›</button>
          </HistoryControls>
        )}
      </MapRegion>
      {catalog ? (
        <RoutePanel
          catalog={catalog}
          selectedLine={selectedLine}
          selectedStop={selectedStop}
          restoreRouteLabel={selection.returnToComparison && (selection.returnToComparison.comparison
            ? 'Voltar à comparação' : 'Voltar ao trajeto')}
          onRestoreComparison={restoreComparison}
          canRestoreNearby={Boolean(selection.returnToNearby)}
          onRestoreNearby={restoreNearby}
          nearbyStops={selection.nearby?.stops}
          journeyId={selection.journeyId}
          comparisonLine={comparisonLine}
          comparisonJourneyId={selection.comparison?.journeyId}
          onSelectComparisonLine={selectComparisonLine}
          onSelectComparisonJourney={selectComparisonJourney}
          onRemoveComparison={removeComparison}
          focusedRouteStop={focusedRouteStop}
          onLocateRouteStop={locateRouteStop}
          onSelectLine={selectLine}
          onSelectStop={selectStop}
          onSelectJourney={selectJourney}
        />
      ) : (
        <Status role={loadFailed ? 'alert' : 'status'}>
          {loadFailed ? 'Não foi possível carregar as rotas.' : 'Carregando rotas…'}
        </Status>
      )}
    </AppFrame>
  );
}
