import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { distanceMeters, findNearbyStops } from '../data/nearby-stops.js';
import { loadRouteCatalog } from '../data/route-repository.js';
import { readRouteLink } from '../data/route-link.js';
import { defaultJourney } from '../data/route-journey.js';
import { createJourneyTracking, inferJourneyPosition, initialProgress, nearestDestinationStop, pauseProgress, updateJourneyProgress } from '../data/journey-tracking.js';
import { AppFrame, BaseMapNotice, LocationControl, LocationIndicator, MapRegion, Status, Title } from './app.styles.js';
import { RouteMapView } from './route-map-view.jsx';
import { RoutePanel } from './route-panel.jsx';
import { TravelDialog, TravelPanel } from './travel.jsx';
import { MapPointPicker } from './trip-planner.jsx';
import { Crosshair } from './trip-planner.styles.js';
import { useDeviceLocation } from './use-device-location.js';
import { useMapHistory } from './use-map-history.js';
import { useTripPlanning } from './use-trip-planning.js';

const NETWORK = {
  lineId: null, journeyId: null, stopId: null, nearby: null, comparison: null, returnContext: null,
  returnToNearby: null, nearbyOrigin: null, plan: null,
};

function prepareSession(lineId, journeyId) {
  return { lineId, journeyId, stage: 'preparing', boardingIndex: null, progress: null, destination: null, destinationIndex: null };
}

function contextLabel(context, catalog) {
  if (!context) return null;
  if (context.selection.comparison) return 'Ver comparação';
  if (context.selection.lineId) {
    const line = catalog.lines.find((item) => item.id === context.selection.lineId);
    return 'Ver linha ' + line.number;
  }
  if (context.selection.stopId) return 'Ver parada';
  if (context.selection.plan) return 'Ver opções';
  return 'Ver mapa da rede';
}

export function App() {
  const [lastPlan, setLastPlan] = useState(null);
  const [manualOrigin, setManualOrigin] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [baseMapFailed, setBaseMapFailed] = useState(false);
  const mapRef = useRef(null);
  const { selection, view, setSelection, onNavigate, reset, rememberView } = useMapHistory(NETWORK, mapRef);
  const [routeStopRequest, setRouteStopRequest] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [locationMessage, setLocationMessage] = useState('');
  const [mapMessage, setMapMessage] = useState('');
  const locationRequest = useRef(0);
  const mapMessageTimer = useRef(null);
  const [session, setSession] = useState(null);
  const [sessionVisible, setSessionVisible] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [pickingDestination, setPickingDestination] = useState(false);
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
    manualOrigin, onSetManualOrigin: setManualOrigin,
    onSave: () => setLastPlan(snapshot()),
    requestOrigin: () => requestLocation('autoOrigin'),
  });

  const selectedLine = catalog?.lines.find((line) => line.id === selection.lineId);
  const comparisonLine = catalog?.lines.find((line) => line.id === selection.comparison?.lineId);
  const selectedStop = catalog?.stops.find((stop) => stop.id === selection.stopId);
  const focusedRouteStop = routeStopRequest?.selection === selection && !sessionVisible ? routeStopRequest : null;
  const sessionLine = catalog?.lines.find((line) => line.id === session?.lineId);
  const sessionJourney = sessionLine?.journeys.find((journey) => journey.id === session?.journeyId);
  const model = useMemo(() => sessionJourney && createJourneyTracking(sessionJourney, catalog.stops), [sessionJourney, catalog]);
  const plannedLeg = session?.legs?.[session.legIndex];
  const boardIndex = session?.boardingIndex ?? (session && location.status === 'ready' ? inferJourneyPosition(model, location.fix) : null);
  const finalIndex = model ? model.occurrences.length - 1 : null;
  const plannedDestination = session?.destination && model
    ? nearestDestinationStop(model, session.destination, boardIndex ?? -1) : null;
  const destinationIndex = active ? session.destinationIndex : plannedLeg?.toIndex ?? (session?.destination ? plannedDestination?.index : finalIndex);
  const destinationStop = model?.occurrences[destinationIndex]?.stop;
  const trackingSelection = useMemo(() => sessionLine && ({ ...NETWORK, lineId: sessionLine.id, journeyId: sessionJourney.id }),
    [sessionLine, sessionJourney]);
  const trackingTarget = sessionVisible && session ? (active
    ? session.progress.index < destinationIndex ? model.occurrences[session.progress.index + 1]?.stop : destinationStop
    : model.occurrences[boardIndex]?.stop) : null;

  useEffect(() => {
    if (!active || !model) return;
    setSession((current) => {
      if (current?.stage !== 'active' || current.journeyId !== sessionJourney.id) return current;
      if (current.progress.index >= current.destinationIndex) return current;
      const progress = location.status === 'ready' ? updateJourneyProgress(model, current.progress, location.fix, Date.now(), current.destinationIndex) : pauseProgress(current.progress);
      return progress === current.progress ? current : { ...current, progress };
    });
  }, [active, model, sessionJourney, location.status, location.fix]);

  function snapshot() {
    const panel = document.querySelector('[data-route-panel]');
    const opener = document.activeElement;
    const scroll = panel && { panel: panel.scrollTop, list: panel.querySelector('ul, ol')?.scrollTop ?? 0,
      focus: panel.contains(opener) && (opener.getAttribute('aria-label') || opener.innerText) };
    return { selection, scroll, view: sessionVisible ? view : mapRef.current?.getView() };
  }

  function restore(context) {
    if (!context) return;
    clearLocationRequest();
    setSessionVisible(false);
    setSelection(context.selection, snapshot().view, context.view);
    if (context.scroll) requestAnimationFrame(() => {
      const panel = document.querySelector('[data-route-panel]');
      if (!panel) return;
      panel.scrollTop = context.scroll.panel;
      const list = panel.querySelector('ul, ol');
      if (list) list.scrollTop = context.scroll.list;
      const opener = context.scroll.focus;
      if (opener) Array.from(panel.querySelectorAll('button,select,summary'))
        .find((el) => (el.getAttribute('aria-label') || el.innerText) === opener)?.focus({ preventScroll: true });
    });
  }

  function hideSession() {
    setPickingDestination(false);
    setSessionVisible(false);
  }

  const mapConsultation = useRef(null);

  function showSession() {
    clearLocationRequest();
    if (mapConsultation.current && !sessionVisible) {
      restore(mapConsultation.current);
      mapConsultation.current = null;
    } else if (!sessionVisible) rememberView();
    setSessionVisible(true);
  }

  function beginTracking(lineId, journeyId, saveConsultation = true) {
    clearLocationRequest();
    setDialog(null);
    mapConsultation.current = null;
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
    const previous = snapshot();
    const apply = () => {
      hideSession();
      setSelection((current) => !journey && current.lineId === lineId ? current : {
        ...NETWORK, lineId, journeyId: destination,
        comparison: current.comparison?.lineId === lineId ? null : current.comparison,
        returnToNearby: journey && current.stopId ? current.returnToNearby : null,
        returnContext: journey && current.stopId ? current.returnContext ?? previous : null,
      }, snapshot().view);
    };
    if (active && !mapConsultation.current && (session.lineId !== lineId || session.journeyId !== destination)) confirmSwitch(lineId, destination, apply);
    else apply();
  }

  function selectStop(stopId) {
    clearLocationRequest();
    hideSession();
    const previous = snapshot();
    setSelection((current) => ({
      ...NETWORK, stopId,
      returnContext: current.lineId || current.plan ? previous : current.returnContext,
      returnToNearby: current.nearby ? previous : current.returnToNearby,
    }), previous.view);
  }

  function selectJourney(journeyId) {
    if (!selectedLine?.journeys.some((journey) => journey.id === journeyId)) return;
    clearLocationRequest();
    const apply = () => setSelection((current) => ({ ...current, journeyId }));
    if (active && !mapConsultation.current && (session.lineId !== selectedLine.id || session.journeyId !== journeyId)) confirmSwitch(selectedLine.id, journeyId, apply);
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

  async function requestLocation(action, refresh = false) {
    const requestId = ++locationRequest.current;
    const previous = action === 'nearby' ? snapshot() : null;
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
    } else if (action === 'origin' && !selection.plan) {
      setManualOrigin(null);
    } else if (action === 'autoOrigin') {
      setSelection((current) => {
        if (!current.plan || current.plan.origin) return current;
        const origin = { name: 'Minha localização', coordinates: fix.coordinates };
        return { ...current, plan: { ...current.plan, origin, focusedService: null } };
      }, null, null, true);
    } else if (action === 'origin') {
      planningActions.onChoosePoint('origin', { name: 'Minha localização', coordinates: fix.coordinates });
    } else {
      const stops = findNearbyStops(catalog.stops, fix.coordinates);
      hideSession();
      setSelection((current) => ({ ...NETWORK, nearby: { coordinates: fix.coordinates, stops },
        nearbyOrigin: current.nearby ? current.nearbyOrigin : previous }));
    }
  }

  useEffect(() => {
    onNavigate.current = () => {
      clearLocationRequest();
      hideSession();
      setDialog(null);
      setRouteStopRequest(null);
      if (pickingPoint) planningActions.onCancelPoint();
    };
  });

  function pickBoarding(correct = false, startAfterChoice = false) {
    setDialog({ title: correct ? 'Corrigir progresso' : 'Parada de embarque',
      message: correct ? 'Escolha a última parada pela qual seu ônibus já passou.' : `Escolha a parada em que você entrou ou pretende entrar no ônibus ${sessionLine.number}.`,
      selected: correct ? session.progress.index : boardIndex,
      choices: model.occurrences.map(({ stop }, index) => ({ key: index, label: `${index + 1}. ${stop.name}`,
        detail: `${stop.id}${!stop.coordinates ? ' · Localização indisponível' : ''}${!correct && index === model.occurrences.length - 1 ? ' · Fim do trajeto' : ''}`,
        disabled: correct ? index > session.destinationIndex : index >= (plannedLeg?.toIndex ?? finalIndex),
        onChoose: () => {
          setDialog(null);
          if (correct) setSession((current) => ({ ...current, progress: initialProgress(index) }));
          else if (startAfterChoice) startTravel(index);
          else setSession((current) => ({ ...current, boardingIndex: index }));
        },
      })),
    });
  }

  function prepareLeg(legs, legIndex = 0) {
    const leg = legs[legIndex];
    const prepare = () => {
      clearLocationRequest();
      setDialog(null);
      mapConsultation.current = null;
      setSession({
        ...prepareSession(leg.lineId, leg.journey.id),
        legs, legIndex, boardingIndex: leg.fromIndex, destination: leg.to,
      });
      showSession();
    };
    if (active && legIndex === 0) {
      setDialog({ title: 'Trocar de viagem?', message: 'O acompanhamento atual será encerrado.',
        actionLabel: 'Preparar embarque', cancelLabel: 'Continuar viagem', action: prepare });
    }
    else prepare();
  }

  function startTravel(index) {
    if (index == null || index >= model.occurrences.length - 1) {
      pickBoarding(false, true);
      return;
    }
    const target = plannedLeg && index < plannedLeg.toIndex
      ? { index: plannedLeg.toIndex, distance: 0 }
      : session.destination && nearestDestinationStop(model, session.destination, index);
    if (plannedLeg && index >= plannedLeg.toIndex) {
      pickBoarding();
      return;
    }
    if (session.destination && (!target || target.distance > 1000 && plannedDestination?.distance <= 1000)) {
      pickDestination();
      return;
    }
    setSession((current) => ({ ...current, stage: 'active', boardingIndex: index, progress: initialProgress(index),
      destinationIndex: target?.index ?? finalIndex }));
  }

  function chooseDestination(point) {
    const afterIndex = active ? session.progress.index : boardIndex ?? -1;
    const target = nearestDestinationStop(model, point, afterIndex);
    if (!target) return;
    setSession((current) => ({ ...current, legs: null, destination: point, destinationIndex: target.index }));
    setDialog(null);
    setPickingDestination(false);
  }

  function pickDestination() {
    setDialog({ title: 'Escolher destino', message: 'Busque um local pelo nome de uma parada ou marque seu destino no mapa. Encontraremos onde você deve descer nesta rota.',
      searchStops: catalog.stops, onChooseDestination: chooseDestination, onPickDestination: () => {
        setDialog(null);
        setPickingDestination(true);
      },
    });
  }

  function confirmDestinationPoint() {
    const { center } = mapRef.current.getView();
    chooseDestination({ name: 'Ponto no mapa', coordinates: [center.lng, center.lat] });
  }

  function cancelDestinationPoint() {
    mapRef.current?.cancelPointPicking();
    setPickingDestination(false);
  }

  function cancelPreparation() {
    clearLocationRequest();
    setSession(null);
    hideSession();
  }

  function consultMap() {
    clearLocationRequest();
    mapConsultation.current = snapshot();
    setSelection({ ...NETWORK, lineId: session.lineId, journeyId: session.journeyId }, mapConsultation.current.view, mapRef.current?.getView());
    hideSession();
  }

  function routeAfterTravel() {
    clearLocationRequest();
    const currentJourneyIsSelected = selection.lineId === session.lineId && selection.journeyId === session.journeyId;
    if (mapConsultation.current) {
      restore(mapConsultation.current);
      mapConsultation.current = null;
    } else if (!currentJourneyIsSelected && !session.legs) setSelection({ ...NETWORK, lineId: session.lineId, journeyId: session.journeyId }, snapshot().view);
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

  const travelPanel = sessionVisible && session && (pickingDestination ? <MapPointPicker target="destination"
    onConfirm={confirmDestinationPoint} onCancel={cancelDestinationPoint} /> : (
    <TravelPanel key={session.journeyId} session={session} line={sessionLine} journey={sessionJourney} stops={catalog.stops}
      model={model} boardIndex={boardIndex} destinationIndex={destinationIndex} destinationStop={destinationStop}
      destinationDistance={session.destination && destinationStop?.coordinates ? distanceMeters(session.destination.coordinates,
        destinationStop.coordinates) : null}
      onChooseDestination={pickDestination} location={location} onChooseBoard={() => pickBoarding()}
      onStart={startTravel} onCorrect={() => pickBoarding(true)} onEnd={endTravel} onCancel={cancelPreparation}
      onConsult={routeAfterTravel} onViewMap={consultMap}
      onTransfer={session.legs?.[session.legIndex + 1] ? () => prepareLeg(session.legs, session.legIndex + 1) : null} onRetryLocation={location.retry} onLocateStop={locateRouteStop} />
  ));
  const returnContext = selection.nearby ? selection.nearbyOrigin : selection.returnToNearby ?? selection.returnContext;
  const returnLabel = selection.returnToNearby ? 'Ver paradas próximas' : contextLabel(returnContext, catalog);

  return (
    <AppFrame onKeyDown={(event) => {
      if (event.key === 'Escape') {
        if (pickingDestination) cancelDestinationPoint();
        else if (pickingPoint) planningActions.onCancelPoint();
      }
    }}>
      <MapRegion aria-labelledby="page-title">
        <Title id="page-title">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <rect x="4" y="3" width="16" height="17" rx="4" />
            <path d="M4 13h16M8 7h8M8 16.5h1m6 0h1M7 20v2m10-2v2" />
          </svg>
          Rotas de Malta
        </Title>
        <LocationIndicator role="status" $warning={!['ready', 'pending'].includes(location.status)}>{location.label}</LocationIndicator>
        <RouteMapView catalog={catalog} selection={sessionVisible ? trackingSelection : selection} focusedRouteStop={focusedRouteStop}
          mapRef={mapRef} savedView={sessionVisible ? null : view} location={location} trackingTarget={trackingTarget}
          followTravel={Boolean(sessionVisible && active && trackingTarget && !pickingDestination && session.progress.index < destinationIndex)}
          planner={sessionVisible ? null : planner} pickingPoint={pickingDestination || pickingPoint && !sessionVisible}
          onSelectLine={selectLine} onSelectStop={selectStop} onBaseMapError={setBaseMapFailed} />
        {(pickingDestination || pickingPoint && !sessionVisible) && <Crosshair aria-hidden="true" $origin={!pickingDestination && pickingPoint === 'origin'}>+</Crosshair>}
        <BaseMapNotice aria-live="polite">
          {baseMapFailed && 'Mapa-base indisponível total ou parcialmente. Você ainda pode selecionar linhas e paradas.'}
        </BaseMapNotice>
        {catalog && !pickingPoint && !pickingDestination && (
          <LocationControl>
            <button type="button" onClick={() => requestLocation('center')} disabled={pendingAction === 'center'}
              aria-label="Minha localização — centralizar mapa" title="Minha localização">
              <span aria-hidden="true" />
            </button>
            <div role="status">{pendingAction === 'center' ? 'Obtendo localização…' : mapMessage}</div>
          </LocationControl>
        )}
      </MapRegion>
      {catalog ? (
        <RoutePanel catalog={catalog} selectedLine={selectedLine} selectedStop={selectedStop}
          restoreRouteLabel={returnLabel}
          lastDestination={lastPlan?.selection.plan.destination.name} onResumePlan={() => restore(lastPlan)}
          onNetwork={() => selectLine(null)} onBoardLeg={prepareLeg}
          manualOrigin={manualOrigin} originStatus={location.status} onRestoreComparison={() => restore(returnContext)}
          nearbyStops={selection.nearby?.stops} journeyId={selection.journeyId} comparisonLine={comparisonLine}
          comparisonJourneyId={selection.comparison?.journeyId} onSelectComparisonLine={selectComparisonLine}
          onSelectComparisonJourney={selectComparisonJourney} onRemoveComparison={removeComparison}
          focusedRouteStop={focusedRouteStop} onLocateRouteStop={locateRouteStop} onSelectLine={selectLine}
          onSelectStop={selectStop} onSelectJourney={selectJourney} planner={planner} pickingPoint={pickingPoint}
          planningActions={{ ...planningActions, onUseLocation: () => requestLocation('origin') }}
          locatingOrigin={pendingAction === 'autoOrigin' || pendingAction === 'origin'}
          plannerLocationMessage={pendingAction === 'origin' ? 'Obtendo localização…' : locationMessage || (!planner?.origin ? location.message : '')}
          location={location} onRetryLocation={location.retry} onNearby={(refresh) => requestLocation('nearby', refresh)}
          nearbyPending={pendingAction === 'nearby'} nearbyMessage={locationMessage} onTrack={trackSelection}
          travelPanel={travelPanel} returnTravelLabel={session ? `${active ? 'Retomar viagem' : 'Retomar embarque'} · ${sessionLine.number}` : null}
          onReturnTravel={showSession} />
      ) : <Status role={loadFailed ? 'alert' : 'status'}>{loadFailed ? 'Não foi possível carregar as rotas.' : 'Carregando rotas…'}</Status>}
      {dialog && <TravelDialog key={dialog.title} {...dialog} onCancel={() => setDialog(null)} />}
    </AppFrame>
  );
}
