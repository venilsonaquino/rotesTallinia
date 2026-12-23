import React from 'react';
import { JourneyStopList, JourneyStopsPanel, StopPosition, JourneyStopButton } from './journey-stops.styles.js';

export function JourneyStops({ journey, stops, focusedStop, onLocate, open, onToggle, title = 'Paradas do trajeto', nextIndex, children }) {
  const stopsById = new Map(stops.map((stop) => [stop.id, stop]));

  return (
    <JourneyStopsPanel open={open} onToggle={(event) => onToggle(event.currentTarget.open)}>
      <summary>
        <strong>{title}</strong>
        <span>{journey.stopIds.length}</span>
      </summary>
      <JourneyStopList key={journey.id} aria-label="Paradas na ordem do trajeto" role="list">
        {journey.stopIds.map((id, index) => {
          const stop = stopsById.get(id);
          const content = (
            <>
              <StopPosition aria-hidden="true">{index + 1}</StopPosition>
              <span>
                <strong>{stop.name}</strong>
                <small>{stop.id}{stop.coordinates ? '' : ' · Localização indisponível'}{nextIndex === index ? ' · Próxima parada' : ''}</small>
              </span>
            </>
          );
          return (
            <li key={`${id}-${index}`}>
              {stop.coordinates ? (
                <JourneyStopButton as="button" type="button"
                  aria-current={(nextIndex ?? focusedStop?.index) === index ? 'step' : undefined}
                  onClick={() => onLocate({ id, index })}>
                  {content}
                </JourneyStopButton>
              ) : <JourneyStopButton aria-current={nextIndex === index ? 'step' : undefined}>{content}</JourneyStopButton>}
            </li>
          );
        })}
      </JourneyStopList>
      {children}
    </JourneyStopsPanel>
  );
}
