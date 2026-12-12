import React, { useRef, useState } from 'react';
import { exactStopMatch, findStops } from '../data/stop-search.js';
import {
  ClearSearchButton, CloseButton, EmptyResult, Handle, LineGrid, LineOption, NetworkOption,
  SearchField, SearchModes, Sheet, SheetHeader, StopOption,
} from './line-bottom-sheet.styles.js';

const numberOrder = new Intl.Collator('pt', { numeric: true });

function findLines(lines, search) {
  if (!search) return lines;
  const numeric = /^\d+$/.test(search);
  const matches = [];

  for (const line of lines) {
    const number = line.number.toUpperCase();
    const numericPart = numeric ? number.replace(/^[A-Z]+/, '') : number;
    if (!numericPart.startsWith(search)) continue;
    const rank = number === search ? 0
      : numericPart === search ? 1
      : number.startsWith(search) ? 2 : 3;
    matches.push({ line, rank });
  }

  return matches.sort((first, second) => first.rank - second.rank).map(({ line }) => line);
}

export function LineBottomSheet({
  dialogRef, lines, stops, selectedLineId, selectedStopId, onSelectLine, onSelectStop, onClose,
  comparisonMode, networkActive, pointTarget, onChoosePoint, onPickPoint, onUseLocation, onRemoveOrigin,
}) {
  const dragStart = useRef(null);
  const gridRef = useRef(null);
  const searchRef = useRef(null);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('lines');
  const planTarget = comparisonMode ? null : pointTarget ?? (mode === 'destination' ? 'destination' : null);
  const searchingStops = !comparisonMode && (mode === 'stops' || Boolean(planTarget));
  const search = query.trim().toUpperCase();
  const orderedLines = lines.toSorted((first, second) => numberOrder.compare(first.number, second.number));
  const visibleLines = searchingStops ? [] : findLines(orderedLines, search);
  const visibleStops = searchingStops ? findStops(stops, query) : [];

  function chooseLine(lineId) {
    onSelectLine(lineId);
    dialogRef.current.close();
  }

  function chooseStop(stop) {
    if (planTarget) {
      if (!stop.coordinates) return;
      onChoosePoint(planTarget, { stopId: stop.id, name: stop.name, coordinates: stop.coordinates });
    } else {
      onSelectStop(stop.id);
    }
    dialogRef.current.close();
  }

  function closeWithAction(action) {
    action();
    dialogRef.current.close();
  }

  function chooseMode(nextMode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setQuery('');
    gridRef.current.scrollTop = 0;
  }

  function searchLines(event) {
    setQuery(event.target.value);
    gridRef.current.scrollTop = 0;
  }

  function selectSearchResult(event) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !search) return;
    event.preventDefault();
    if (searchingStops) {
      const exact = visibleStops.filter((stop) => exactStopMatch(stop, query));
      const stop = exact.length === 1 ? exact[0] : visibleStops.length === 1 ? visibleStops[0] : undefined;
      if (stop) chooseStop(stop);
      return;
    }
    const line = visibleLines.find((item) => item.number.toUpperCase() === search) ??
      (visibleLines.length === 1 ? visibleLines[0] : undefined);
    if (line) chooseLine(line.id);
  }

  function closeSearch() {
    setQuery('');
    gridRef.current.scrollTop = 0;
    onClose();
  }

  function clearSearch() {
    setQuery('');
    gridRef.current.scrollTop = 0;
    searchRef.current.focus();
  }

  function keepSearchFocus(event) {
    if (event.isPrimary && event.button === 0 && document.activeElement === searchRef.current &&
        event.target.closest('button')) {
      // Keep the keyboard from resizing the sheet between pointerdown and click.
      event.preventDefault();
    }
  }

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0) return;
    dragStart.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (!event.isPrimary || dragStart.current === null) return;
    const distance = Math.max(0, event.clientY - dragStart.current);
    dialogRef.current.style.setProperty('--sheet-drag', `${distance}px`);
  }

  function finishDrag(event) {
    if (!event.isPrimary || dragStart.current === null) return;
    const close = event.type === 'pointerup' && event.clientY - dragStart.current >= 64;
    dragStart.current = null;
    dialogRef.current.style.removeProperty('--sheet-drag');
    if (close) dialogRef.current.close();
  }

  function closeOnBackdrop(event) {
    if (event.target !== event.currentTarget) return;
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      dialogRef.current.close();
    }
  }

  return (
    <Sheet ref={dialogRef} id="line-dialog" aria-labelledby="line-dialog-title"
      onClose={closeSearch} onClick={closeOnBackdrop} onPointerDown={keepSearchFocus}>
      <Handle aria-hidden="true" onPointerDown={startDrag} onPointerMove={moveDrag}
        onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag} />
      <SheetHeader>
        <h2 id="line-dialog-title">{comparisonMode ? 'Escolher segunda linha'
          : pointTarget === 'origin' ? 'Definir partida'
          : pointTarget === 'destination' ? 'Definir destino' : 'Buscar no mapa'}</h2>
        <CloseButton type="button" aria-label="Fechar" title="Fechar" onClick={() => dialogRef.current.close()}>
          <span aria-hidden="true">×</span>
        </CloseButton>
      </SheetHeader>
      {!comparisonMode && !pointTarget && (
        <SearchModes role="group" aria-label="Tipo de busca">
          <button type="button" aria-pressed={mode === 'lines'} onClick={() => chooseMode('lines')}>Linhas</button>
          <button type="button" aria-pressed={mode === 'stops'} onClick={() => chooseMode('stops')}>Paradas</button>
          <button type="button" aria-pressed={mode === 'destination'} onClick={() => chooseMode('destination')}>Destino</button>
        </SearchModes>
      )}
      <SearchField>
        <label htmlFor="line-search">{searchingStops ? 'Nome ou código da parada' : 'Buscar pelo número'}</label>
        <div>
          <input ref={searchRef} id="line-search" type="search" value={query}
            onChange={searchLines} onKeyDown={selectSearchResult}
            placeholder={searchingStops ? 'Ex.: Balluta ou 3013' : 'Ex.: 13 ou TD3'}
            autoComplete="off" autoCapitalize={searchingStops ? 'words' : 'characters'} spellCheck={false} />
          {query && (
            <ClearSearchButton type="button" aria-label="Limpar busca" onClick={clearSearch}>
              <span aria-hidden="true">×</span>
            </ClearSearchButton>
          )}
        </div>
      </SearchField>
      {planTarget && (
        <NetworkOption $pointActions>
          <LineOption type="button" onClick={() => closeWithAction(() => onPickPoint(planTarget))}>Marcar no mapa</LineOption>
          {planTarget === 'origin' && (
            <LineOption type="button" onClick={() => closeWithAction(onUseLocation)}>Usar minha localização</LineOption>
          )}
          {planTarget === 'origin' && onRemoveOrigin && (
            <LineOption type="button" onClick={() => closeWithAction(onRemoveOrigin)}>Remover partida</LineOption>
          )}
        </NetworkOption>
      )}
      {!comparisonMode && !planTarget && (
        <NetworkOption>
          <LineOption type="button" aria-pressed={networkActive}
            onClick={() => chooseLine(null)}>
            Todas as linhas
          </LineOption>
        </NetworkOption>
      )}
      <LineGrid ref={gridRef} $list={searchingStops}>
        {searchingStops && search && visibleStops.length === 0 &&
          <EmptyResult role="status">Nenhuma parada encontrada.</EmptyResult>}
        {visibleStops.map((stop) => (
          <StopOption type="button" key={stop.id} aria-pressed={selectedStopId === stop.id}
            disabled={Boolean(planTarget && !stop.coordinates)} onClick={() => chooseStop(stop)}>
            <strong>{stop.name}</strong>
            <span>{stop.id}{stop.coordinates ? '' : ' · Localização indisponível'}</span>
          </StopOption>
        ))}
        {!searchingStops && visibleLines.length === 0 && <EmptyResult role="status">Nenhuma linha encontrada.</EmptyResult>}
        {visibleLines.map((line) => (
          <LineOption type="button" key={line.id} aria-pressed={selectedLineId === line.id}
            onClick={() => chooseLine(line.id)}>
            {line.number}
          </LineOption>
        ))}
      </LineGrid>
    </Sheet>
  );
}
