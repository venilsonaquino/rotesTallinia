import React, { useEffect, useRef, useState } from 'react';
import { findStopServices } from '../data/stop-search.js';
import { LineBottomSheet } from './line-bottom-sheet.jsx';
import { JourneyStops } from './journey-stops.jsx';
import { ShareRouteLink } from './share-route-link.jsx';
import { MapPointPicker, TripPlanner } from './trip-planner.jsx';
import { LocationFeedback } from './travel.jsx';
import { TravelAction, TravelHeading, TextAction } from './travel.styles.js';
import {
  RouteHeader, LineChip, MenuToggle, ComparisonAction, DirectionSelect, FieldLabel,
  DestinationButton, LineSelector, NetworkSearch, Notice, Panel, ReturnActions, SearchIcon, ServiceButton, StopServices,
} from './route-panel.styles.js';

function DirectionPicker({ line, journeyId, label, onSelect, stopsById }) {
  return (
      <DirectionSelect aria-label={label} value={journeyId} onChange={(event) => onSelect(event.target.value)}
        disabled={line.journeys.length === 1}>
        {line.journeys.map((journey) => (
          <option key={journey.id} value={journey.id}>
            Para {journey.destination}{journey.variant
              ? ` · de ${stopsById.get(journey.stopIds[0]).name} · ${journey.stopIds.length} paradas (v${journey.variant})`
              : ''}{journey.coordinates ? '' : ' · Sem traçado'}
          </option>
        ))}
      </DirectionSelect>
  );
}

export function RoutePanel({
  catalog, selectedLine, selectedStop, nearbyStops, journeyId, focusedRouteStop, onLocateRouteStop,
  onSelectLine, onSelectJourney, onSelectStop,
  restoreRouteLabel, onRestoreComparison, canRestoreNearby, onRestoreNearby,
  comparisonLine, comparisonJourneyId, onSelectComparisonLine, onSelectComparisonJourney, onRemoveComparison,
  planner, pickingPoint, planningActions, plannerLocationMessage,
  location, onRetryLocation, onNearby, nearbyPending, nearbyMessage, onTrack, travelPanel, returnTravelLabel, onReturnTravel,
}) {
  const dialogRef = useRef(null);
  const lineSelectorRef = useRef(null);
  const comparisonSelectorRef = useRef(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [choosingComparison, setChoosingComparison] = useState(false);
  const [pointTarget, setPointTarget] = useState(null);
  const openerRef = useRef(null);
  const wasPicking = useRef(false);
  const [expandedStopsLine, setExpandedStopsLine] = useState(null);
  const [actionsForJourney, setActionsForJourney] = useState(null);
  const menuRef = useRef(null);
  const trackButtonRef = useRef(null);
  const returnTravelButtonRef = useRef(null);
  const hadTravel = useRef(false);
  const actionsOpen = Boolean(journeyId && actionsForJourney === journeyId);
  const services = selectedStop ? findStopServices(catalog.lines, selectedStop.id) : [];
  const journey = selectedLine?.journeys.find((item) => item.id === journeyId);
  const comparisonJourney = comparisonLine?.journeys.find((item) => item.id === comparisonJourneyId);
  const networkActive = !selectedLine && !selectedStop && !nearbyStops && !planner;
  const stopsById = new Map(catalog.stops.map((stop) => [stop.id, stop]));

  useEffect(() => {
    if (wasPicking.current && !pickingPoint && !planner) lineSelectorRef.current?.focus();
    wasPicking.current = Boolean(pickingPoint);
  }, [pickingPoint, planner]);

  useEffect(() => {
    if (hadTravel.current && !travelPanel) {
      (returnTravelButtonRef.current ?? trackButtonRef.current ?? lineSelectorRef.current)?.focus({ preventScroll: true });
    }
    hadTravel.current = Boolean(travelPanel);
  }, [Boolean(travelPanel)]);

  function openLines(comparison = false, target = null) {
    openerRef.current = document.activeElement;
    if (target) planningActions.onEditPoint();
    setChoosingComparison(comparison);
    setPointTarget(target);
    dialogRef.current.showModal();
    setDialogOpen(true);
  }

  const routeSelection = (
    <>
      {!selectedLine && <NetworkSearch>
        <LineSelector
          ref={lineSelectorRef}
          $search={networkActive}
          type="button"
          aria-haspopup="dialog"
          aria-controls="line-dialog"
          aria-expanded={dialogOpen && !choosingComparison && !pointTarget}
          onClick={() => openLines()}
        >
          {networkActive ? (
            <><SearchIcon aria-hidden="true" /><span>Buscar linha ou parada</span></>
          ) : (
            <>
              <FieldLabel>{selectedStop ? `Parada · ${selectedStop.id}` : 'Linha ou parada'}</FieldLabel>
              <span>{selectedStop?.name ?? 'Paradas perto de mim'}</span>
            </>
          )}
        </LineSelector>
        {networkActive && (
          <DestinationButton type="button" aria-haspopup="dialog" aria-controls="line-dialog"
            aria-expanded={dialogOpen && pointTarget === 'destination'} onClick={() => openLines(false, 'destination')}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            Destino
          </DestinationButton>
        )}
      </NetworkSearch>}
      {selectedLine && (
        <RouteHeader>
          <LineChip ref={lineSelectorRef} type="button" aria-label={`Linha ou parada ${selectedLine.number}`}
            aria-haspopup="dialog" aria-controls="line-dialog" aria-expanded={dialogOpen && !choosingComparison}
            onClick={() => openLines()}>{selectedLine.number}</LineChip>
          <DirectionPicker line={selectedLine} journeyId={journeyId} onSelect={onSelectJourney} stopsById={stopsById}
            label={comparisonLine ? `Sentido da linha ${selectedLine.number}` : 'Sentido'} />
          <MenuToggle ref={menuRef} type="button" aria-label="Ações da linha" title="Ações da linha"
            aria-expanded={actionsOpen} aria-controls={actionsOpen ? 'route-actions' : undefined}
            onClick={() => setActionsForJourney(actionsOpen ? null : journeyId)}>
            <span aria-hidden="true">⋯</span>
          </MenuToggle>
        </RouteHeader>
      )}
      {(restoreRouteLabel || canRestoreNearby) && (
        <ReturnActions>
          {canRestoreNearby && (
            <ComparisonAction type="button" onClick={() => {
              onRestoreNearby();
              lineSelectorRef.current.focus();
            }}>
              Voltar às paradas perto de mim
            </ComparisonAction>
          )}
          {restoreRouteLabel && (
            <ComparisonAction type="button" onClick={() => {
              onRestoreComparison();
              lineSelectorRef.current.focus();
            }}>
              {restoreRouteLabel}
            </ComparisonAction>
          )}
        </ReturnActions>
      )}
      {comparisonLine && (
        <RouteHeader aria-label="Segunda linha">
          <LineChip $comparison ref={comparisonSelectorRef} type="button" aria-haspopup="dialog"
            aria-label={`Segunda linha ${comparisonLine.number}`}
            aria-controls="line-dialog" aria-expanded={dialogOpen && choosingComparison}
            onClick={() => openLines(true)}
          >
            {comparisonLine.number}
          </LineChip>
          <DirectionPicker line={comparisonLine} journeyId={comparisonJourneyId} stopsById={stopsById}
            label={`Sentido da linha ${comparisonLine.number}`} onSelect={onSelectComparisonJourney} />
          <MenuToggle type="button" aria-label="Remover comparação" title="Remover comparação" onClick={() => {
            onRemoveComparison();
            requestAnimationFrame(() => menuRef.current?.focus());
          }}>
            ×
          </MenuToggle>
        </RouteHeader>
      )}
      {comparisonJourney?.coordinates === null &&
        <Notice>Traçado indisponível neste sentido da linha {comparisonLine.number}.</Notice>}
      {journey && actionsOpen && (
        <ReturnActions id="route-actions" onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setActionsForJourney(null);
            menuRef.current.focus();
          }
        }}>
          {!comparisonLine && catalog.lines.length > 1 && (
            <ComparisonAction type="button" aria-haspopup="dialog"
              aria-controls="line-dialog" aria-expanded={dialogOpen && choosingComparison}
              onClick={() => openLines(true)}>
              Comparar linha
            </ComparisonAction>
          )}
          <ShareRouteLink key={JSON.stringify([selectedLine.id, journeyId, comparisonLine?.id, comparisonJourneyId])}
          selection={{
            lineId: selectedLine.id, journeyId,
            comparison: comparisonLine ? { lineId: comparisonLine.id, journeyId: comparisonJourneyId } : null,
          }} />
        </ReturnActions>
      )}
      {journey && <TravelAction ref={trackButtonRef} type="button" $primary onClick={onTrack}>Acompanhar rota</TravelAction>}
      {journey && (
        <JourneyStops journey={journey} stops={catalog.stops}
          open={expandedStopsLine === selectedLine.id}
          onToggle={(open) => setExpandedStopsLine(open ? selectedLine.id : null)}
          title={comparisonLine ? `Paradas da linha ${selectedLine.number}` : undefined}
          focusedStop={focusedRouteStop} onLocate={onLocateRouteStop} />
      )}
      {nearbyStops && (
        <StopServices aria-labelledby="nearby-stops-title">
          <TravelHeading>
            <h2 id="nearby-stops-title">Paradas perto de mim</h2>
            <TextAction type="button" onClick={() => onNearby(true)} disabled={nearbyPending}>Atualizar</TextAction>
          </TravelHeading>
          <Notice>Até 1 km · Distância aproximada em linha reta</Notice>
          {!nearbyStops.length && <><Notice role="status">Nenhuma parada encontrada em até 1 km.</Notice>
            <TravelAction type="button" onClick={() => openLines()}>Buscar linha ou parada</TravelAction></>}
          {!!nearbyStops.length && <ul aria-label="Resultados de proximidade">
            {nearbyStops.map(({ stop, distance }) => (
              <li key={stop.id}>
                <ServiceButton type="button" onClick={() => onSelectStop(stop.id)}>
                  <strong>{stop.id}</strong>
                  <span>{stop.name}</span>
                  <small>{Math.round(distance)} m</small>
                </ServiceButton>
              </li>
            ))}
          </ul>}
        </StopServices>
      )}
      {!nearbyStops && <TravelAction type="button" $soft={!networkActive} $primary={networkActive}
        onClick={() => onNearby(false)} disabled={nearbyPending}>Paradas perto de mim</TravelAction>}
      {nearbyPending && <Notice role="status">Obtendo localização para encontrar paradas…</Notice>}
      {nearbyMessage && <Notice role="status">{nearbyMessage}</Notice>}
      <LocationFeedback location={location} onRetry={onRetryLocation} />
      {selectedStop && (
        <StopServices aria-labelledby="stop-services-title">
          <h2 id="stop-services-title">Linhas nesta parada</h2>
          {!selectedStop.coordinates && <Notice>Localização indisponível no mapa.</Notice>}
          {services.length ? (
            <ul>
              {services.map(({ lineId, number, journeyId, destination }) => (
                <li key={journeyId}>
                  <ServiceButton type="button" onClick={() => onSelectLine(lineId, journeyId)}
                    aria-label={`Linha ${number} para ${destination}`}>
                    <strong>{number}</strong>
                    <span>Para {destination}</span>
                  </ServiceButton>
                </li>
              ))}
            </ul>
          ) : <Notice>Nenhuma linha do catálogo atende esta parada.</Notice>}
        </StopServices>
      )}
      {catalog.illustrative && <Notice>Dados ilustrativos · consulte os percursos oficiais antes de viajar.</Notice>}
      {journey?.coordinates === null &&
        <Notice>Traçado indisponível para este sentido.</Notice>}
    </>
  );

  let content = routeSelection;
  if (pickingPoint) {
    content = <MapPointPicker target={pickingPoint} onConfirm={planningActions.onConfirmPoint}
      onCancel={planningActions.onCancelPoint} />;
  } else if (planner) {
    content = <TripPlanner planner={planner} onEdit={(target) => openLines(false, target)}
      onClose={planningActions.onClose} onRadius={planningActions.onRadius}
      onService={planningActions.onService} onOption={planningActions.onOption}
      locationMessage={plannerLocationMessage} />;
  }
  if (travelPanel) content = travelPanel;

  return (
    <Panel aria-label="Seleção de rotas">
      {!travelPanel && returnTravelLabel && !pickingPoint && <TravelAction ref={returnTravelButtonRef} type="button" $soft onClick={onReturnTravel}>{returnTravelLabel}</TravelAction>}
      {content}
      <LineBottomSheet
        dialogRef={dialogRef}
        lines={choosingComparison ? catalog.lines.filter((line) => line.id !== selectedLine?.id) : catalog.lines}
        stops={catalog.stops}
        selectedLineId={choosingComparison ? comparisonLine?.id : selectedLine?.id}
        comparisonMode={choosingComparison}
        selectedStopId={selectedStop?.id}
        networkActive={networkActive}
        onSelectLine={choosingComparison ? onSelectComparisonLine : onSelectLine}
        onSelectStop={onSelectStop}
        pointTarget={pointTarget}
        onChoosePoint={planningActions.onChoosePoint}
        onPickPoint={planningActions.onPickPoint}
        onUseLocation={planningActions.onUseLocation}
        onRemoveOrigin={planner?.origin ? planningActions.onRemoveOrigin : undefined}
        onClose={() => {
          setDialogOpen(false);
          setChoosingComparison(false);
          setPointTarget(null);
          const opener = openerRef.current;
          if (opener?.isConnected && !pickingPoint) opener.focus();
          else if (!pickingPoint) (choosingComparison ? comparisonSelectorRef.current ?? menuRef.current : lineSelectorRef.current)?.focus();
        }}
      />
    </Panel>
  );
}
