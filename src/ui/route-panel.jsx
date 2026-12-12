import React, { useRef, useState } from 'react';
import { findStopServices } from '../data/stop-search.js';
import { LineBottomSheet } from './line-bottom-sheet.jsx';
import { JourneyStops } from './journey-stops.jsx';
import { ShareRouteLink } from './share-route-link.jsx';
import {
  RouteHeader, LineChip, MenuToggle, ComparisonAction, DirectionSelect, FieldLabel,
  LineSelector, Notice, Panel, ReturnActions, SearchIcon, ServiceButton, StopServices,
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
}) {
  const dialogRef = useRef(null);
  const lineSelectorRef = useRef(null);
  const comparisonSelectorRef = useRef(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [choosingComparison, setChoosingComparison] = useState(false);
  const [expandedStopsLine, setExpandedStopsLine] = useState(null);
  const [actionsForJourney, setActionsForJourney] = useState(null);
  const menuRef = useRef(null);
  const actionsOpen = Boolean(journeyId && actionsForJourney === journeyId);
  const services = selectedStop ? findStopServices(catalog.lines, selectedStop.id) : [];
  const journey = selectedLine?.journeys.find((item) => item.id === journeyId);
  const comparisonJourney = comparisonLine?.journeys.find((item) => item.id === comparisonJourneyId);
  const networkActive = !selectedLine && !selectedStop && !nearbyStops;
  const stopsById = new Map(catalog.stops.map((stop) => [stop.id, stop]));

  function openLines(comparison = false) {
    setChoosingComparison(comparison);
    dialogRef.current.showModal();
    setDialogOpen(true);
  }

  return (
    <Panel aria-label="Seleção de rotas">
      {!selectedLine && <LineSelector
        ref={lineSelectorRef}
        $search={networkActive}
        type="button"
        aria-haspopup="dialog"
        aria-controls="line-dialog"
        aria-expanded={dialogOpen && !choosingComparison}
        onClick={() => openLines()}
      >
        {networkActive ? (
          <><SearchIcon aria-hidden="true" /><span>Buscar linha ou parada</span></>
        ) : (
          <>
            <FieldLabel>{selectedStop ? `Parada · ${selectedStop.id}` : 'Linha ou parada'}</FieldLabel>
            <span>{selectedStop?.name ?? 'Paradas próximas'}</span>
          </>
        )}
      </LineSelector>}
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
              Voltar às paradas próximas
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
      {journey && (
        <JourneyStops journey={journey} stops={catalog.stops}
          open={expandedStopsLine === selectedLine.id}
          onToggle={(open) => setExpandedStopsLine(open ? selectedLine.id : null)}
          title={comparisonLine ? `Paradas da linha ${selectedLine.number}` : undefined}
          focusedStop={focusedRouteStop} onLocate={onLocateRouteStop} />
      )}
      {nearbyStops && (
        <StopServices aria-labelledby="nearby-stops-title">
          <h2 id="nearby-stops-title">Paradas próximas</h2>
          <ul>
            {nearbyStops.map(({ stop, distance }) => (
              <li key={stop.id}>
                <ServiceButton type="button" onClick={() => onSelectStop(stop.id)}>
                  <strong>{stop.id}</strong>
                  <span>{stop.name}</span>
                  <small>{Math.round(distance)} m</small>
                </ServiceButton>
              </li>
            ))}
          </ul>
        </StopServices>
      )}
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
        onClose={() => {
          setDialogOpen(false);
          setChoosingComparison(false);
          (choosingComparison ? comparisonSelectorRef.current ?? menuRef.current : lineSelectorRef.current)?.focus();
        }}
      />
    </Panel>
  );
}
