import React, { useEffect, useRef } from 'react';
import { createRouteMap } from '../map/route-map.js';
import { MapSurface } from '../map/route-map.styles.js';

export function RouteMapView({
  catalog, selection, focusedRouteStop, location, onSelectLine, onSelectStop, onBaseMapError,
  mapRef, savedView, planner, pickingPoint, trackingTarget, followTravel,
}) {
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
    if (catalog) mapRef.current.render(catalog, selection, savedView, planner);
  }, [catalog, selection, savedView, mapRef, planner]);

  useEffect(() => {
    mapRef.current.updateUserPosition(location);
  }, [location.fix, location.status, mapRef]);

  useEffect(() => {
    mapRef.current.setTrackingTarget(trackingTarget);
  }, [trackingTarget, mapRef]);

  useEffect(() => {
    mapRef.current.setFollow(followTravel);
  }, [followTravel, mapRef]);

  useEffect(() => {
    mapRef.current.setPointPicking(Boolean(pickingPoint));
  }, [mapRef, pickingPoint]);

  useEffect(() => {
    if (focusedRouteStop) mapRef.current.locateRouteStop(focusedRouteStop.id);
  }, [focusedRouteStop, mapRef]);

  return <MapSurface ref={containerRef} />;
}
