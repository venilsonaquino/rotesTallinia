import React, { useEffect, useRef } from 'react';
import { PLAN_RADII } from '../data/trip-planner.js';
import { ComparisonAction, MenuToggle, Notice } from './route-panel.styles.js';
import {
  PickActions, Planner, PlannerHeader, PlannerPoints, PlannerResult, PlannerResults, PlannerSteps,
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

function TripSteps({ option }) {
  const [first, second] = option.legs;
  const last = second ?? first;
  return (
    <PlannerSteps>
      <ol>
        <li>Embarque em <strong>{first.from.name} · {first.from.id}</strong> na linha <strong>{first.number}</strong> para {first.journey.destination}.</li>
        {second && (
          <li>Troque em <strong>{second.from.name} · {second.from.id}</strong> para a linha <strong>{second.number}</strong> sentido {second.journey.destination}.</li>
        )}
        <li>Desembarque em <strong>{last.to.name} · {last.to.id}</strong>.</li>
      </ol>
      {(option.accessDistance > 0 || option.exitDistance > 0) && (
        <small>Partida ao embarque {Math.round(option.accessDistance)} m · Desembarque ao destino {Math.round(option.exitDistance)} m · Em linha reta</small>
      )}
      <small>
        {option.missingTraces === option.legs.length ? 'Traçado indisponível para esta opção.' :
          option.missingTraces ? 'O mapa mostra o traçado completo da linha disponível.' :
          'O mapa mostra o traçado completo de cada linha.'}
      </small>
    </PlannerSteps>
  );
}

function TripOptions({ title, options, selected, showOption }) {
  if (!options.length) return null;
  return (
    <section aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {options.map((option) => (
          <li key={option.id}>
            <PlannerResult type="button" aria-expanded={selected?.id === option.id} onClick={() => showOption(option.id)}>
              <ServiceChips>{option.legs.map(({ lineId, number }) => <b key={lineId}>{number}</b>)}</ServiceChips>
              <span>
                {option.legs.length === 2 ? `Via ${option.legs[1].from.name}` : `Para ${option.legs[0].journey.destination}`}
                <small>
                  {option.stopCount} {option.stopCount === 1 ? 'parada' : 'paradas'} de ônibus
                  {option.accessDistance + option.exitDistance > 0
                    ? ` · ${Math.round(option.accessDistance + option.exitDistance)} m em linha reta` : ''}
                </small>
              </span>
              <span aria-hidden="true">{selected?.id === option.id ? '⌃' : '⌄'}</span>
            </PlannerResult>
            {selected?.id === option.id && <TripSteps option={option} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TripPlanner({ planner, onEdit, onClose, onRadius, onService, onOption, locationMessage }) {
  const heading = useRef(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const { origin, destination, radius, nearby, trips, service, option } = planner;
  const title = origin ? 'Opções de viagem' : 'Linhas perto do destino';
  const hasTrips = trips && (trips.direct.length > 0 || trips.transfers.length > 0);
  const adjustsRadius = !origin || !origin.stopId || !destination.stopId;
  return (
    <Planner aria-labelledby="planner-title">
      <PlannerPoints>
        <PointButton letter="A" label="Partida" point={origin} onClick={() => onEdit('origin')} />
        <PointButton letter="B" label="Destino" point={destination} onClick={() => onEdit('destination')} />
      </PlannerPoints>
      <PlannerHeader>
        <h2 id="planner-title" ref={heading} tabIndex={-1}>{title}</h2>
        <MenuToggle type="button" aria-label="Fechar planejamento" title="Fechar planejamento" onClick={onClose}>×</MenuToggle>
      </PlannerHeader>
      {locationMessage && <Notice role="status">{locationMessage}</Notice>}
      {adjustsRadius && (
        <RadiusControls role="group" aria-label="Raio de busca">
          <span>Raio em linha reta</span>
          {PLAN_RADII.map((value) => (
            <button type="button" key={value} aria-pressed={radius === value}
              onClick={() => onRadius(value)}>{value} m</button>
          ))}
        </RadiusControls>
      )}
      {origin && <Notice>Opções do catálogo. Consulte os horários antes de viajar.</Notice>}
      {origin && !hasTrips && (
        <Notice role="status">
          {origin.stopId && origin.stopId === destination.stopId
            ? 'A partida e o destino são a mesma parada.'
            : `Nenhuma opção direta ou com uma troca. ${adjustsRadius && radius < PLAN_RADII.at(-1)
              ? 'Amplie o raio ou ajuste os pontos.' : 'Ajuste a partida ou o destino.'}`}
        </Notice>
      )}
      {!origin && nearby.groups.length === 0 && (
        <Notice role="status">
          {radius < PLAN_RADII.at(-1) ? 'Sem linhas neste raio. Amplie o raio ou ajuste o destino.' :
            'Sem linhas neste raio. Experimente outro destino.'}
        </Notice>
      )}
      {Boolean(hasTrips || nearby?.groups.length) && (
        <PlannerResults key={`${origin ? 'trip' : 'nearby'}-${radius}`}>
          {origin ? (
            <>
              <TripOptions title="Diretas" options={trips.direct} selected={option} showOption={onOption} />
              <TripOptions title="Com 1 troca" options={trips.transfers} selected={option} showOption={onOption} />
            </>
          ) : <NearbyResults nearby={nearby} service={service} showService={onService} />}
        </PlannerResults>
      )}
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
