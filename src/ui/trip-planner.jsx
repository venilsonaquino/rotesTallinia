import React, { useEffect, useRef } from 'react';
import { PLAN_RADII } from '../data/trip-planner.js';
import { ComparisonAction, Notice } from './route-panel.styles.js';
import {
  JourneyTools, PickActions, Planner, PlannerHeader, PlannerPoints, PlannerResult, PlannerResults, PlannerSteps,
  RadiusControls, ServiceChips,
} from './trip-planner.styles.js';

function PointButton({ letter, label, point, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={point ? `Alterar ${label.toLowerCase()}: ${point.name}` : 'Definir partida'}>
      <i aria-hidden="true">{letter}</i>
      <span><small>{label}</small><strong>{point?.name ?? 'Definir partida'}</strong></span>
    </button>
  );
}

function NearbyResults({ nearby, service, showService }) {
  return (
    <ul aria-label="Linhas perto do destino">
      {nearby.groups.map(({ lineId, services }) => (
        <li key={lineId}>
          <ul aria-label={`Linha ${services[0].number}`}>
            {services.map(({ number, journey, stop, distance }) => (
              <li key={journey.id}>
                <PlannerResult type="button" aria-pressed={service?.lineId === lineId && service.journey.id === journey.id}
                  onClick={() => showService(lineId, journey.id)}>
                  <ServiceChips><b>{number}</b></ServiceChips>
                  <span>
                    <strong>Para {journey.destination}</strong>
                    <small>{stop.name} · {stop.id}{journey.variant ? ` · Variante ${journey.variant}` : ''}
                      {journey.coordinates ? '' : ' · Traçado indisponível'}</small>
                  </span>
                  <span>{Math.round(distance)} m</span>
                </PlannerResult>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function TripSteps({ option, onBoard }) {
  const [first, second] = option.legs;
  const last = second ?? first;
  return (
    <PlannerSteps>
      <h4>Onde embarcar e descer</h4>
      <ol>
        <li>Embarque em <strong>{first.from.name} · {first.from.id}</strong> na linha <strong>{first.number}</strong> para {first.journey.destination}.</li>
        {second && (
          <li>Troque em <strong>{second.from.name} · {second.from.id}</strong> para a linha <strong>{second.number}</strong> sentido {second.journey.destination}.</li>
        )}
        <li>Desembarque em <strong>{last.to.name} · {last.to.id}</strong>.</li>
      </ol>
      {(Math.round(option.accessDistance + option.exitDistance) > 0) && (
        <small>Partida ao embarque {Math.round(option.accessDistance)} m · Desembarque ao destino {Math.round(option.exitDistance)} m · Em linha reta</small>
      )}
      {option.missingTraces > 0 && <small>Traçado indisponível em parte ou em todo o trajeto.</small>}
      <button type="button" onClick={() => onBoard(option.legs)}>
        Preparar embarque · {first.number}
      </button>
    </PlannerSteps>
  );
}

function TripOptions({ title, options, selected, showOption, onBoard }) {
  if (!options.length) return null;
  return (
    <section aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {options.map((option) => (
          <li key={option.id}>
            <PlannerResult type="button" aria-expanded={selected?.id === option.id} onClick={(event) => {
              showOption(option.id);
              event.currentTarget.scrollIntoView({ block: 'nearest' });
            }}>
              <ServiceChips>{option.legs.map(({ lineId, number }) => <b key={lineId}>{number}</b>)}</ServiceChips>
              <span>
                <strong>{option.legs.length === 2 ? `Para ${option.legs[0].journey.destination} · Via ${option.legs[1].from.name}` : `Para ${option.legs[0].journey.destination}`}</strong>
                <b className="boarding">Embarque · {option.legs[0].from.name} · {option.legs[0].from.id}</b>
                <small>Desça em {option.legs.at(-1).to.name} · {option.legs.at(-1).to.id}</small>
                {Math.round(option.exitDistance) > 0 && <small>Destino a {Math.round(option.exitDistance)} m do desembarque em linha reta</small>}
                <small>{option.stopCount} {option.stopCount === 1 ? 'parada' : 'paradas'} de ônibus
                  {Math.round(option.accessDistance) > 0 && ` · ${Math.round(option.accessDistance)} m até o embarque em linha reta`}
                </small>
              </span>
              <span aria-hidden="true">{selected?.id === option.id ? '⌃' : '⌄'}</span>
            </PlannerResult>
            {selected?.id === option.id && <TripSteps option={option} onBoard={onBoard} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TripPlanner({ planner, locating, onEdit, onClose, onRadius, onService, onOption, locationMessage, onBoard, onSort, onExplore, onRetryOrigin, originStatus }) {
  const heading = useRef(null);
  const [mapOpen, setMapOpen] = React.useState(false);
  const previousScroll = useRef(0);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const { origin, destination, radius, nearby, trips, service, option, explore, closestExit } = planner;
  useEffect(() => {
    const panel = heading.current?.closest('[data-route-panel]');
    if (panel) panel.scrollTop = 0;
    setMapOpen(false);
  }, [origin, destination]);
  const title = locating ? 'Calculando trajeto…' : origin ? 'Opções de viagem'
    : explore ? 'Linhas perto do destino' : 'De onde você vai sair?';
  const hasTrips = trips && (trips.direct.length > 0 || trips.transfers.length > 0);
  const adjustsRadius = !origin || !origin.stopId || !destination.stopId;
  return (
    <Planner aria-labelledby="planner-title" aria-busy={locating} data-map-open={mapOpen || undefined}>
      <PlannerHeader>
        <h2 id="planner-title" ref={heading} tabIndex={-1}>{title}</h2>
        <button className="close" type="button" aria-label="Fechar planejamento" onClick={onClose}>Fechar</button>
        {hasTrips && (
          <button type="button" className="map-toggle" aria-pressed={mapOpen}
            onClick={(event) => {
              const panel = event.currentTarget.closest('[data-route-panel]');
              if (!mapOpen) previousScroll.current = panel.scrollTop;
              setMapOpen(!mapOpen);
              requestAnimationFrame(() => { panel.scrollTop = mapOpen ? previousScroll.current : 0; });
            }}>{mapOpen ? 'Ver etapas' : 'Ver mapa'}</button>
        )}
      </PlannerHeader>
      <PlannerPoints>
        <PointButton letter="A" label="Partida" point={origin} onClick={() => onEdit('origin')} />
        <PointButton letter="B" label="Destino" point={destination} onClick={() => onEdit('destination')} />
      </PlannerPoints>
      {locationMessage && !locating && <Notice role="status">{locationMessage}</Notice>}
      {!origin && (
        <>
          {!locating && <Notice>Escolha uma parada ou marque a partida no mapa para calcular a viagem.</Notice>}
          <JourneyTools>
            <button type="button" onClick={() => onEdit('origin')}>Escolher parada de partida</button>
            {!locating && originStatus !== 'denied' && <button type="button" onClick={onRetryOrigin}>Tentar novamente</button>}
            {!locating && originStatus === 'denied' && <details><summary>Como ativar a localização</summary>
              Nas permissões deste site, permita a localização e escolha “Usar minha localização” em Partida.
            </details>}
            {!locating && <button type="button" aria-expanded={explore} onClick={onExplore}>
              {explore ? 'Ocultar linhas perto do destino' : 'Explorar linhas perto do destino'}
            </button>}
          </JourneyTools>
          {explore && <Notice>Estas linhas passam perto do destino. A distância indica a proximidade da parada ao destino.</Notice>}
        </>
      )}
      {origin && !hasTrips && (
        <Notice role="status">
          {origin.stopId && origin.stopId === destination.stopId
            ? 'A partida e o destino são a mesma parada.'
            : `Nenhuma opção direta ou com uma troca. ${adjustsRadius && radius < PLAN_RADII.at(-1)
              ? 'Amplie o raio ou ajuste os pontos.' : 'Ajuste a partida ou o destino.'}`}
        </Notice>
      )}
      {!origin && explore && !locating && nearby.groups.length === 0 && (
        <Notice role="status">
          {radius < PLAN_RADII.at(-1) ? 'Sem linhas neste raio. Amplie o raio ou ajuste o destino.' :
            'Sem linhas neste raio. Experimente outro destino.'}
        </Notice>
      )}
      {origin && hasTrips && !destination.stopId && (
        <button className="sort" type="button" aria-pressed={closestExit} onClick={onSort}>
          {closestExit ? 'Restaurar ordem padrão' : 'Descer mais perto'}
        </button>
      )}
      {!locating && Boolean(hasTrips || explore && nearby?.groups.length) && (
        <PlannerResults key={`${origin ? 'trip' : 'nearby'}-${radius}`}>
          {origin ? (
            <>
              <TripOptions title="Diretas" options={trips.direct} selected={option} showOption={onOption} onBoard={onBoard} />
              <TripOptions title="Com 1 troca" options={trips.transfers} selected={option} showOption={onOption} onBoard={onBoard} />
            </>
          ) : <NearbyResults nearby={nearby} service={service} showService={onService} />}
        </PlannerResults>
      )}
      {adjustsRadius && !locating && (origin || explore) && (
        <RadiusControls role="group" aria-label="Raio de busca">
          <span>Raio em linha reta</span>
          {PLAN_RADII.map((value) => (
            <button type="button" key={value} aria-pressed={radius === value}
              onClick={() => onRadius(value)}>{value} m</button>
          ))}
        </RadiusControls>
      )}
      {origin && hasTrips && <Notice>Consulte os horários antes de viajar.</Notice>}
    </Planner>
  );
}

export function MapPointPicker({ target, onConfirm, onCancel }) {
  const title = useRef(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  const origin = target === 'origin';
  return (
    <Planner aria-labelledby="pick-title">
      <h2 id="pick-title" ref={title} tabIndex={-1}>{origin ? 'Marcar partida' : 'Marcar destino'}</h2>
      <Notice>Mova o mapa ou toque nele para posicionar o marcador.</Notice>
      <PickActions>
        <ComparisonAction type="button" onClick={onConfirm}>{origin ? 'Confirmar partida' : 'Confirmar destino'}</ComparisonAction>
        <ComparisonAction type="button" onClick={onCancel}>Cancelar</ComparisonAction>
      </PickActions>
    </Planner>
  );
}
