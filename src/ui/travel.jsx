import { openSearch } from './use-map-history.js';
import React, { useEffect, useRef, useState } from 'react';
import { findStops } from '../data/stop-search.js';
import { JourneyStops } from './journey-stops.jsx';
import { MenuToggle, Notice } from './route-panel.styles.js';
import { BoardingCard, LocationWarning, NextStopCard, PreparationSteps, StageBadge, TextAction,
  TravelAction, TravelActions, TravelChoice, TravelDialogStyle, TravelHeading, TravelIdentity } from './travel.styles.js';

export function LocationFeedback({ location, onRetry, travel }) {
  if (location.status === 'ready' || location.status === 'pending') return null;
  const context = travel && location.status !== 'imprecise' ? 'Sua posição e a referência da viagem podem estar desatualizadas.' : '';
  const reason = context && location.message === 'Sua posição pode estar desatualizada.' ? '' : location.message;
  return (
    <LocationWarning aria-label="Estado da localização">
      <strong>{location.label}</strong>
      <p>{[context, reason].filter(Boolean).join(' ')}</p>
      <TextAction type="button" onClick={onRetry}>{travel ? 'Tentar recuperar GPS' : 'Tentar novamente'}</TextAction>
    </LocationWarning>
  );
}

export function TravelDialog({ title, message, choices, onCancel, action, actionLabel, cancelLabel = 'Cancelar', selected,
  searchStops, onChooseDestination, onPickDestination }) {
  const ref = useRef(null);
  const [query, setQuery] = useState('');
  const destinations = searchStops ? findStops(searchStops, query).filter((stop) => stop.coordinates).slice(0, 40) : [];
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    openSearch(dialog);
    const focus = dialog.querySelector('[aria-pressed="true"]') ?? dialog.querySelector('[data-dialog-focus]');
    focus?.focus();
    return () => {
      dialog.close();
      if (opener?.isConnected && !opener.closest('dialog:not([open])')) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <TravelDialogStyle ref={ref} aria-labelledby="travel-dialog-title" onClose={onCancel} onCancel={(event) => { event.preventDefault(); onCancel(); }}>
      <TravelHeading>
        <h2 id="travel-dialog-title">{title}</h2>
        <MenuToggle type="button" aria-label="Fechar diálogo" onClick={onCancel}>×</MenuToggle>
      </TravelHeading>
      {message && <p>{message}</p>}
      {searchStops && <>
        <label htmlFor="travel-destination-search">Nome ou código da parada perto do destino</label>
        <input id="travel-destination-search" data-dialog-focus type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex.: Balluta" />
        <TravelAction type="button" $soft onClick={onPickDestination}>Marcar destino no mapa</TravelAction>
        {query.trim() && (destinations.length ? <ul aria-label="Destinos encontrados">
          {destinations.map((stop) => <li key={stop.id}>
            <TravelChoice type="button" onClick={() => onChooseDestination({ name: stop.name, coordinates: stop.coordinates })}>
              <span>{stop.name}<small>Parada {stop.id}</small></span>
            </TravelChoice>
          </li>)}
        </ul> : <p role="status">Nenhum local encontrado. Experimente marcar no mapa.</p>)}
      </>}
      {choices && <ul aria-label={title}>
        {choices.map(({ key, label, detail, onChoose, disabled }, index) => <li key={key}>
          <TravelChoice type="button" disabled={disabled} data-dialog-focus={index === 0 ? '' : undefined}
            aria-pressed={selected === undefined ? undefined : selected === key} onClick={onChoose}>
            <span>{label}{detail && <small>{detail}</small>}</span>
          </TravelChoice>
        </li>)}
      </ul>}
      {action && <TravelAction type="button" $primary onClick={action}>{actionLabel}</TravelAction>}
      <TravelAction data-dialog-focus={!choices ? '' : undefined} type="button" onClick={onCancel}>{cancelLabel}</TravelAction>
    </TravelDialogStyle>
  );
}

export function TravelPanel({ session, line, journey, stops, model, boardIndex, location, onChooseBoard,
  destinationIndex, destinationStop, destinationDistance, onChooseDestination,
  onStart, onCorrect, onEnd, onCancel, onConsult, onViewMap, onTransfer, onRetryLocation, onLocateStop }) {
  const [expanded, setExpanded] = useState(false);
  const [focusedStop, setFocusedStop] = useState(null);
  const heading = useRef(null);
  const active = session.stage === 'active';
  const passed = session.progress?.index ?? -1;
  const next = active && passed < destinationIndex ? model.occurrences[passed + 1]?.stop : null;
  const after = active && passed + 2 <= destinationIndex ? model.occurrences[passed + 2]?.stop : null;
  const terminal = active && !next;
  const customDestination = Boolean(session.destination);
  const nextIsDestination = active && passed + 1 === destinationIndex;
  const boarding = model.occurrences[boardIndex]?.stop;
  const offRoute = active && session.progress.status === 'off-route';
  const missingPosition = active && next && !next.coordinates;
  const missingPrevious = active && next && !model.occurrences[passed]?.stop.coordinates;
  const unmatchedShape = active && next && journey.coordinates &&
    (model.occurrences[passed].progress == null || model.occurrences[passed + 1].progress == null ||
      model.occurrences[passed + 1].progress <= model.occurrences[passed].progress + 10);
  const paused = active && (location.status !== 'ready' || offRoute || missingPosition || missingPrevious || session.progress.status === 'paused');
  const stage = terminal ? customDestination ? 'Destino alcançado' : 'Fim do trajeto' : active ? 'Em viagem' : 'Preparar embarque';

  useEffect(() => {
    setExpanded(false);
    setFocusedStop(null);
    heading.current?.focus({ preventScroll: true });
  }, [session.stage, session.journeyId]);

  function locate(stop) {
    setFocusedStop(stop);
    onLocateStop(stop);
  }

  const destinationCard = (
    <BoardingCard aria-label="Destino e desembarque">
      <TravelHeading>
        <div><small>Seu destino</small><strong>{session.destination?.name ?? journey.destination}</strong></div>
        {!terminal && <TextAction type="button" onClick={onChooseDestination}>{customDestination ? 'Alterar destino' : 'Escolher destino'}</TextAction>}
      </TravelHeading>
      {destinationStop ? <p>Desembarque em <strong>{destinationStop.name}</strong>{customDestination && destinationDistance != null &&
        ` · ${Math.round(destinationDistance)} m do destino (em linha reta)`}</p> : <p>Nenhuma parada disponível após o embarque. Escolha outro destino ou sentido.</p>}
      {active && !terminal && <p>{destinationIndex - passed} {destinationIndex - passed === 1 ? 'parada até desembarcar' : 'paradas até desembarcar'}</p>}
      {customDestination && destinationDistance > 1000 && <p>Esta rota fica a mais de 1 km do destino. Confira se outro percurso atende melhor.</p>}
    </BoardingCard>
  );

  return (
    <>
      {session.legs && <Notice>Trecho {session.legIndex + 1} de {session.legs.length} · {session.legs[session.legIndex + 1] ? 'Troque em ' + destinationStop.name : 'Desça em ' + destinationStop.name}</Notice>}
      {!active && <TravelHeading>
        <TextAction type="button" onClick={onCancel}>{session.legs ? 'Ver opções' : 'Ver rota'}</TextAction>
        <StageBadge>{stage}</StageBadge>
      </TravelHeading>}
      <TravelIdentity>
        <strong>{line.number}</strong>
        <div><small>Sentido</small><b>Para {journey.destination}</b>{journey.variant && <small>Variante {journey.variant}</small>}</div>
        {active && <StageBadge>{stage}</StageBadge>}
      </TravelIdentity>
      {active ? (
        <>
          <NextStopCard $paused={paused && !terminal} aria-labelledby="next-stop-label">
            <div role="status" aria-live="polite" aria-atomic="true">
              <span className="label" id="next-stop-label">{terminal ? stage : 'Próxima parada'}</span>
              <h2 ref={heading} tabIndex={-1}>{terminal ? destinationStop.name : next.name}</h2>
              {!terminal && nextIsDestination && <strong>Prepare-se para descer nesta parada.</strong>}
              {!terminal && session.progress.status === 'approaching' && !paused && <small>Aproximando-se</small>}
            </div>
            {after && <small>Depois · {after.name}</small>}
            <div role="progressbar" aria-label="Paradas percorridas" aria-valuemin={0} aria-valuemax={model.occurrences.length}
              aria-valuenow={passed + 1}><span style={{ width: `${(passed + 1) / model.occurrences.length * 100}%` }} /></div>
            <footer>{passed + 1} de {model.occurrences.length} paradas percorridas
              <strong>{terminal ? customDestination ? 'Hora de desembarcar' : 'Trajeto concluído' : paused ? 'Avanço em pausa' : 'GPS ativo'}</strong></footer>
          </NextStopCard>
          {terminal && onTransfer && <TravelAction type="button" $primary onClick={onTransfer}>
            Preparar troca · Linha {session.legs[session.legIndex + 1].number}
          </TravelAction>}
          <TextAction type="button" onClick={onViewMap}>Ver mapa</TextAction>
          {terminal ? <TravelAction type="button" $danger onClick={onEnd}>Encerrar acompanhamento</TravelAction> :
            <TravelActions>
              <TravelAction type="button" onClick={onCorrect}>Corrigir progresso</TravelAction>
              <TravelAction type="button" $danger onClick={onEnd}>Encerrar viagem</TravelAction>
            </TravelActions>}
          {!terminal && (offRoute || missingPosition || missingPrevious) && <LocationWarning aria-label="Referência da viagem">
            <strong>{missingPosition ? 'Localização da parada indisponível no mapa' : missingPrevious ? 'Parada anterior sem localização' : 'Localização fora do trajeto'}</strong>
            <p>Confira a linha e o sentido ou corrija a parada. A última referência foi preservada.</p>
          </LocationWarning>}
          {destinationCard}
        </>
      ) : (
        <>
          <PreparationSteps aria-label="Etapas da viagem">
            <span aria-current="step"><i aria-hidden="true">1</i> Preparar embarque</span><span><i aria-hidden="true">2</i> Em viagem</span>
          </PreparationSteps>
          {destinationCard}
          <BoardingCard>
            <small>{session.boardingIndex != null ? 'Embarque confirmado' : boarding ? 'Embarque sugerido' : 'Parada de embarque'}</small>
            <TravelHeading>
              <h2 ref={heading} tabIndex={-1}>{boarding?.name ?? 'Escolha sua parada'}</h2>
              <TextAction type="button" onClick={onChooseBoard}>{boarding ? 'Alterar' : 'Escolher'}</TextAction>
            </TravelHeading>
            <p>{boarding ? 'Confira a parada antes de entrar no ônibus.' : 'Selecione a parada em que você pretende embarcar.'}</p>
            {boarding && !boarding.coordinates && <p>Localização da parada indisponível no mapa.</p>}
          </BoardingCard>
          <TravelAction type="button" $primary disabled={!destinationStop || boardIndex >= destinationIndex && boardIndex != null} onClick={() => onStart(boardIndex)}>{session.legs ? 'Já embarquei' : 'Iniciar viagem'}</TravelAction>
          <Notice>Toque quando já estiver dentro do ônibus {line.number}.</Notice>
        </>
      )}
      <LocationFeedback location={location} onRetry={onRetryLocation} travel={active} />
      {!journey.coordinates && <Notice>Traçado indisponível neste sentido. Acompanhe pelas paradas disponíveis.</Notice>}
      {unmatchedShape && <Notice>Correspondência do traçado indisponível neste trecho. O avanço depende das paradas localizadas.</Notice>}
      <JourneyStops journey={journey} stops={stops} open={expanded} onToggle={setExpanded}
        onLocate={locate} focusedStop={focusedStop} nextIndex={active ? passed + 1 : undefined}>
        {active && <TravelAction type="button" onClick={onConsult}>Consultar rota</TravelAction>}
      </JourneyStops>
      {active && !terminal && <Notice>O percurso acompanha a sua localização.</Notice>}
    </>
  );
}
