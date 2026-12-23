import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findNearbyStops } from '../data/nearby-stops.js';
import { loadRouteCatalog } from '../data/route-repository.js';
import { readRouteLink } from '../data/route-link.js';
import { defaultJourney } from '../data/route-journey.js';
import { createJourneyTracking, initialProgress, pauseProgress, suggestBoarding, updateJourneyProgress } from '../data/journey-tracking.js';
import { AppFrame, BaseMapNotice, HistoryControls, LocationControl, LocationIndicator, MapRegion, Status, Title } from './app.styles.js';
import { RouteMapView } from './route-map-view.jsx';
import { RoutePanel } from './route-panel.jsx';
import { TravelDialog, TravelPanel } from './travel.jsx';
import { Crosshair } from './trip-planner.styles.js';
import { useDeviceLocation } from './use-device-location.js';
import { useMapHistory } from './use-map-history.js';
import { useTripPlanning } from './use-trip-planning.js';

const NETWORK = {
  lineId: null, journeyId: null, stopId: null, nearby: null, comparison: null, returnContext: null,
  returnToNearby: null, nearbyOrigin: null, plan: null,
};

function prepareSession(lineId, journeyId) {
  return { lineId, journeyId, stage: 'preparing', boardingIndex: null, progress: null };
}

function contextLabel(context) {
  if (!context) return null;
  if (context.selection.comparison) return 'Voltar à comparação';
  if (context.selection.lineId) return 'Voltar à rota';
  if (context.selection.stopId) return 'Voltar à parada';
  if (context.selection.plan) return 'Voltar ao planejamento';
  return 'Voltar ao mapa';
}

export function App() {
  const [catalog, setCatalog] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [baseMapFailed, setBaseMapFailed] = useState(false);
  const mapRef = useRef(null);
  const { selection, view, setSelection, move, reset, rememberView, canGoBack, canGoForward } = useMapHistory(NETWORK, mapRef);
  const [routeStopRequest, setRouteStopRequest] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [locationMessage, setLocationMessage] = useState('');
  const [mapMessage, setMapMessage] = useState('');
  const locationRequest = useRef(0);
  const mapMessageTimer = useRef(null);
  const [session, setSession] = useState(null);
  const [sessionVisible, setSessionVisible] = useState(false);
  const [dialog, setDialog] = useState(null);
  const active = session?.stage === 'active';
  const location = useDeviceLocation(Boolean(session));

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
      window.clearTimeout(mapMessageTimer.current);
    };
  }, []);

  const clearLocationRequest = useCallback(() => {
    locationRequest.current += 1;
    setPendingAction(null);
    setLocationMessage('');
    setMapMessage('');
    window.clearTimeout(mapMessageTimer.current);
  }, []);

  const { planner, pickingPoint, actions: planningActions } = useTripPlanning({
    catalog, plan: selection.plan, network: NETWORK, setSelection, mapRef, onInteract: clearLocationRequest,
  });

  const selectedLine = catalog?.lines.find((line) => line.id === selection.lineId);
  const comparisonLine = catalog?.lines.find((line) => line.id === selection.comparison?.lineId);
  const selectedStop = catalog?.stops.find((stop) => stop.id === selection.stopId);
  const focusedRouteStop = routeStopRequest?.selection === selection && !sessionVisible ? routeStopRequest : null;
  const sessionLine = catalog?.lines.find((line) => line.id === session?.lineId);
  const sessionJourney = sessionLine?.journeys.find((journey) => journey.id === session?.journeyId);
  const model = useMemo(() => sessionJourney && createJourneyTracking(sessionJourney, catalog.stops), [sessionJourney, catalog]);
  const boardIndex = session?.boardingIndex ?? (session && location.status === 'ready' ? suggestBoarding(model, location.fix) : null);
  const trackingSelection = useMemo(() => sessionLine && ({ ...NETWORK, lineId: sessionLine.id, journeyId: sessionJourney.id }),
    [sessionLine, sessionJourney]);
  const trackingTarget = sessionVisible && session ? (active
    ? model.occurrences[session.progress.index + 1]?.stop : model.occurrences[boardIndex]?.stop) : null;

  useEffect(() => {
    if (!active || !model) return;
    setSession((current) => {
      if (current?.stage !== 'active' || current.journeyId !== sessionJourney.id) return current;
      if (current.progress.index === model.occurrences.length - 1) return current;
      const progress = location.status === 'ready' ? updateJourneyProgress(model, current.progress, location.fix) : pauseProgress(current.progress);
      return progress === current.progress ? current : { ...current, progress };
    });
  }, [active, model, sessionJourney, location.status, location.fix]);

  function snapshot() {
    return { selection, view: sessionVisible ? view : mapRef.current?.getView() };
  }

  function restore(context) {
    if (!context) return;
    clearLocationRequest();
    setSessionVisible(false);
    setSelection(context.selection, snapshot().view, context.view);
  }

  function hideSession() {
    setSessionVisible(false);
  }

  function showSession() {
    clearLocationRequest();
    if (!sessionVisible) rememberView();
    setSessionVisible(true);
  }

  function beginTracking(lineId, journeyId, saveConsultation = true) {
    clearLocationRequest();
    setDialog(null);
    setSession(prepareSession(lineId, journeyId));
    if (saveConsultation) showSession();
    else setSessionVisible(true);
  }

  function confirmSwitch(lineId, journeyId, onConfirm) {
    const sameLine = session.lineId === lineId;
    setDialog({ title: sameLine ? 'Trocar sentido?' : 'Trocar rota?',
      message: `Sua viagem na linha ${sessionLine.number} para ${sessionJourney.destination} será encerrada. Prepare o embarque no novo percurso.`,
      actionLabel: sameLine ? 'Trocar sentido' : 'Trocar rota', cancelLabel: 'Continuar viagem',
      action: () => { onConfirm?.(); beginTracking(lineId, journeyId, !onConfirm); },
    });
  }

  function chooseTrackedJourney(lineId, journeyId) {
    if (session?.lineId === lineId && session.journeyId === journeyId) {
      setDialog(null);
      showSession();
    } else if (active) confirmSwitch(lineId, journeyId);
    else beginTracking(lineId, journeyId);
  }

  function trackSelection() {
    if (!selectedLine) return;
    if (comparisonLine) {
      const choices = [[selectedLine, selection.journeyId], [comparisonLine, selection.comparison.journeyId]]
        .map(([line, journeyId]) => {
          const journey = line.journeys.find((entry) => entry.id === journeyId);
          return { key: journey.id, label: `${line.number} · Para ${journey.destination}`,
            detail: journey.variant ? `Variante ${journey.variant}` : undefined, onChoose: () => chooseTrackedJourney(line.id, journey.id) };
        });
      setDialog({ title: 'Qual rota deseja acompanhar?', choices });
    } else chooseTrackedJourney(selectedLine.id, selection.journeyId);
  }

  function selectLine(lineId, journeyId) {
    clearLocationRequest();
    if (lineId === null) {
      hideSession();
      setSelection(NETWORK, snapshot().view);
      return;
    }
    const line = catalog?.lines.find((entry) => entry.id === lineId);
    if (!line) return;
    const journey = line.journeys.find((entry) => entry.id === journeyId);
    const destination = journey?.id ?? (selection.lineId === lineId ? selection.journeyId : defaultJourney(line).id);
    const apply = () => {
      hideSession();
      setSelection((current) => !journey && current.lineId === lineId ? current : {
        ...NETWORK, lineId, journeyId: destination,
        comparison: current.comparison?.lineId === lineId ? null : current.comparison,
        returnToNearby: journey && current.stopId ? current.returnToNearby : null,
        returnContext: journey && current.stopId ? current.returnContext : null,
      }, snapshot().view);
    };
    if (active && (session.lineId !== lineId || session.journeyId !== destination)) confirmSwitch(lineId, destination, apply);
    else apply();
  }

  function selectStop(stopId) {
    clearLocationRequest();
    hideSession();
    const previous = snapshot();
    setSelection((current) => ({
      ...NETWORK, stopId,
      returnContext: current.lineId ? previous : current.returnContext,
      returnToNearby: current.nearby ? previous : current.returnToNearby,
    }), previous.view);
  }

  function selectJourney(journeyId) {
    if (!selectedLine?.journeys.some((journey) => journey.id === journeyId)) return;
    clearLocationRequest();
    const apply = () => setSelection((current) => ({ ...current, journeyId }));
    if (active && (session.lineId !== selectedLine.id || session.journeyId !== journeyId)) confirmSwitch(selectedLine.id, journeyId, apply);
    else apply();
  }

  function selectComparisonLine(lineId) {
    const line = catalog.lines.find((entry) => entry.id === lineId);
    if (!line) return;
    clearLocationRequest();
    setSelection((current) => !current.lineId || current.lineId === lineId || current.comparison?.lineId === lineId
      ? current : { ...current, comparison: { lineId, journeyId: defaultJourney(line).id } });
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
    if (sessionVisible) mapRef.current?.locateRouteStop(stop.id);
    else setRouteStopRequest({ ...stop, selection });
  }

  async function useLocation(action, refresh = false) {
    const requestId = ++locationRequest.current;
    const previous = snapshot();
    setPendingAction(action);
    setLocationMessage('');
    setMapMessage('');
    const result = await location.request(refresh);
    if (requestId !== locationRequest.current) return;
    setPendingAction(null);
    if (!result.fix) {
      if (action === 'center') setMapMessage(result.message);
      else setLocationMessage(result.message);
      return;
    }
    const { fix } = result;
    if (action === 'center') {
      mapRef.current?.centerLocation(fix);
      setMapMessage('Mapa centralizado na sua localização');
      window.clearTimeout(mapMessageTimer.current);
      mapMessageTimer.current = window.setTimeout(() => setMapMessage(''), 2_500);
    } else if (action === 'origin') {
      planningActions.onChoosePoint('origin', { name: 'Minha localização', coordinates: fix.coordinates });
    } else {
      const stops = findNearbyStops(catalog.stops, fix.coordinates);
      hideSession();
      setSelection((current) => ({ ...NETWORK, nearby: { coordinates: fix.coordinates, stops },
        nearbyOrigin: current.nearby ? current.nearbyOrigin : previous }));
    }
  }

  function moveHistory(delta) {
    clearLocationRequest();
    hideSession();
    setRouteStopRequest(null);
    move(delta, snapshot().view);
  }

  function pickBoarding(correct = false, startAfterChoice = false) {
    setDialog({ title: correct ? 'Corrigir progresso' : 'Parada de embarque',
      message: correct ? 'Escolha a última parada pela qual seu ônibus já passou.' : `Escolha a parada em que você entrou ou pretende entrar no ônibus ${sessionLine.number}.`,
      selected: correct ? session.progress.index : boardIndex,
      choices: model.occurrences.map(({ stop }, index) => ({ key: index, label: `${index + 1}. ${stop.name}`,
        detail: `${stop.id}${!stop.coordinates ? ' · Localização indisponível' : ''}${!correct && index === model.occurrences.length - 1 ? ' · Fim do trajeto' : ''}`,
        disabled: !correct && index === model.occurrences.length - 1,
        onChoose: () => {
          setDialog(null);
          if (correct) setSession((current) => ({ ...current, progress: initialProgress(index) }));
          else if (startAfterChoice) startTravel(index);
          else setSession((current) => ({ ...current, boardingIndex: index }));
        },
      })),
    });
  }

  function startTravel(index) {
    if (index == null || index >= model.occurrences.length - 1) {
      pickBoarding(false, true);
      return;
    }
    setSession((current) => ({ ...current, stage: 'active', boardingIndex: index, progress: initialProgress(index) }));
  }

  function cancelPreparation() {
    clearLocationRequest();
    setSession(null);
    hideSession();
  }

  function routeAfterTravel() {
    clearLocationRequest();
    const currentJourneyIsSelected = selection.lineId === session.lineId && selection.journeyId === session.journeyId;
    if (!currentJourneyIsSelected) setSelection({ ...NETWORK, lineId: session.lineId, journeyId: session.journeyId }, snapshot().view);
    hideSession();
  }

  function endTravel() {
    setDialog({ title: 'Encerrar viagem?', message: `Deseja encerrar o acompanhamento da linha ${sessionLine.number} para ${sessionJourney.destination}?`,
      actionLabel: 'Encerrar viagem', cancelLabel: 'Continuar viagem', action: () => {
        setDialog(null);
        routeAfterTravel();
        setSession(null);
      },
    });
  }

  const travelPanel = sessionVisible && session && (
    <TravelPanel key={session.journeyId} session={session} line={sessionLine} journey={sessionJourney} stops={catalog.stops}
      model={model} boardIndex={boardIndex} location={location} onChooseBoard={() => pickBoarding()}
      onStart={startTravel} onCorrect={() => pickBoarding(true)} onEnd={endTravel} onCancel={cancelPreparation}
      onConsult={routeAfterTravel} onRetryLocation={location.retry} onLocateStop={locateRouteStop} />
  );
  const returnContext = selection.nearby ? selection.nearbyOrigin : selection.returnContext;

  return (
    <AppFrame onKeyDown={(event) => {
      if (pickingPoint && event.key === 'Escape') planningActions.onCancelPoint();
    }}>
      <MapRegion aria-labelledby="page-title">
        <Title id="page-title">Rotas de Malta</Title>
        <LocationIndicator role="status" $warning={!['ready', 'pending'].includes(location.status)}>{location.label}</LocationIndicator>
        <RouteMapView catalog={catalog} selection={sessionVisible ? trackingSelection : selection} focusedRouteStop={focusedRouteStop}
          mapRef={mapRef} savedView={sessionVisible ? null : view} location={location} trackingTarget={trackingTarget}
          followTravel={Boolean(sessionVisible && active && trackingTarget)}
          planner={sessionVisible ? null : planner} pickingPoint={pickingPoint && !sessionVisible}
          onSelectLine={selectLine} onSelectStop={selectStop} onBaseMapError={setBaseMapFailed} />
        {pickingPoint && !sessionVisible && <Crosshair aria-hidden="true" $origin={pickingPoint === 'origin'}>+</Crosshair>}
        <BaseMapNotice aria-live="polite">
          {baseMapFailed && 'Mapa-base indisponível total ou parcialmente. Você ainda pode selecionar linhas e paradas.'}
        </BaseMapNotice>
        {catalog && !pickingPoint && (
          <LocationControl>
            <button type="button" onClick={() => useLocation('center')} disabled={pendingAction === 'center'}
              aria-label="Minha localização — centralizar mapa" title="Minha localização">
              <span aria-hidden="true" />
            </button>
            <div role="status">{pendingAction === 'center' ? 'Obtendo localização…' : mapMessage}</div>
          </LocationControl>
        )}
        {catalog && !pickingPoint && (canGoBack || canGoForward) && (
          <HistoryControls aria-label="Histórico do mapa">
            <button type="button" aria-label="Voltar" title="Voltar" disabled={!canGoBack} onClick={() => moveHistory(-1)}>‹</button>
            <button type="button" aria-label="Avançar" title="Avançar" disabled={!canGoForward} onClick={() => moveHistory(1)}>›</button>
          </HistoryControls>
        )}
      </MapRegion>
      {catalog ? (
        <RoutePanel catalog={catalog} selectedLine={selectedLine} selectedStop={selectedStop}
          restoreRouteLabel={contextLabel(returnContext)} onRestoreComparison={() => restore(returnContext)}
          canRestoreNearby={Boolean(selection.returnToNearby)} onRestoreNearby={() => restore(selection.returnToNearby)}
          nearbyStops={selection.nearby?.stops} journeyId={selection.journeyId} comparisonLine={comparisonLine}
          comparisonJourneyId={selection.comparison?.journeyId} onSelectComparisonLine={selectComparisonLine}
          onSelectComparisonJourney={selectComparisonJourney} onRemoveComparison={removeComparison}
          focusedRouteStop={focusedRouteStop} onLocateRouteStop={locateRouteStop} onSelectLine={selectLine}
          onSelectStop={selectStop} onSelectJourney={selectJourney} planner={planner} pickingPoint={pickingPoint}
          planningActions={{ ...planningActions, onUseLocation: () => useLocation('origin') }}
          plannerLocationMessage={pendingAction === 'origin' ? 'Obtendo localização…' : locationMessage}
          location={location} onRetryLocation={location.retry} onNearby={(refresh) => useLocation('nearby', refresh)}
          nearbyPending={pendingAction === 'nearby'} nearbyMessage={locationMessage} onTrack={trackSelection}
          travelPanel={travelPanel} returnTravelLabel={session ? `${active ? 'Voltar à viagem' : 'Voltar ao embarque'} · ${sessionLine.number}` : null}
          onReturnTravel={showSession} />
      ) : <Status role={loadFailed ? 'alert' : 'status'}>{loadFailed ? 'Não foi possível carregar as rotas.' : 'Carregando rotas…'}</Status>}
      {dialog && <TravelDialog key={dialog.title} {...dialog} onCancel={() => setDialog(null)} />}
    </AppFrame>
  );
}
