import React, { useEffect, useRef } from 'react';
import { createRouteMap } from '../map/route-map.js';
import { MapSurface } from '../map/route-map.styles.js';

export function RouteMapView({ catalog, selection, focusedRouteStop, userPosition, onSelectLine, onSelectStop, onBaseMapError, mapRef, savedView }) {
  const containerRef = useRef(null);
  const selectLineRef = useRef(onSelectLine);
  const selectStopRef = useRef(onSelectStop);

  useEffect(() => {
    selectLineRef.current = onSelectLine;
    selectStopRef.current = onSelectStop;
  }, [onSelectLine, onSelectStop]);

  useEffect(() => {
    const map = createRouteMap(containerRef.current, {
      onSelectLine: (lineId) => selectLineRef.current(lineId),
      onSelectStop: (stopId) => selectStopRef.current(stopId),
      onBaseMapError,
    });
    mapRef.current = map;

    return () => {
      map.destroy();
      mapRef.current = null;
    };
  }, [onBaseMapError, mapRef]);

  useEffect(() => {
    if (catalog) mapRef.current.render(catalog, selection, userPosition, savedView);
  }, [catalog, selection, userPosition, savedView, mapRef]);

  useEffect(() => {
    if (focusedRouteStop) mapRef.current.locateRouteStop(focusedRouteStop.id);
  }, [focusedRouteStop, mapRef]);

  return <MapSurface ref={containerRef} />;
}
