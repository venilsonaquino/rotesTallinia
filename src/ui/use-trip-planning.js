import { useMemo, useState } from 'react';
import { createTripPlanner, DEFAULT_PLAN_RADIUS } from '../data/trip-planner.js';

export function useTripPlanning({ catalog, plan, network, setSelection, mapRef, onInteract, requestOrigin, manualOrigin, onSetManualOrigin, onSave }) {
  const [pickingPoint, setPickingPoint] = useState(null);
  const planner = useMemo(() => catalog && createTripPlanner(catalog), [catalog]);
  const { origin, destination, radius, focusedService, optionId, closestExit = false, explore = false } = plan ?? {};
  const nearby = useMemo(() => destination && !origin
    ? planner.nearDestination(destination, radius) : null, [destination, origin, planner, radius]);
  const trips = useMemo(() => origin
    ? planner.itineraries(origin, destination, radius, closestExit) : null, [origin, destination, planner, radius, closestExit]);
  const options = useMemo(() => trips ? [...trips.direct, ...trips.transfers] : [], [trips]);
  const result = useMemo(() => plan && ({
    stops: catalog.stops, origin, destination, radius, nearby, trips, explore, closestExit,
    service: focusedService ? nearby?.groups.find(({ lineId }) => lineId === focusedService.lineId)
      ?.services.find(({ journey }) => journey.id === focusedService.journeyId) : null,
    option: optionId === undefined ? options[0] : options.find(({ id }) => id === optionId),
  }), [catalog, explore, closestExit, plan, origin, destination, radius, nearby, trips, focusedService, optionId, options]);

  function choosePoint(target, point, previousView) {
    onInteract();
    if (target === 'origin' && !plan) {
      onSetManualOrigin(point);
      if (previousView) mapRef.current?.cancelPointPicking();
      return;
    }
    const useGPS = target === 'destination' && !plan && !manualOrigin;
    setSelection((current) => {
      if (target === 'origin' && !current.plan) return current;
      return {
        ...network,
        plan: {
          destination: current.plan?.destination,
          origin: current.plan ? current.plan.origin : manualOrigin,
          radius: current.plan?.radius ?? DEFAULT_PLAN_RADIUS,
          [target]: point,
          explore: false,
          closestExit: Boolean(current.plan?.closestExit && target !== 'destination'),
          focusedService: null,
          optionId: undefined,
        },
      };
    }, previousView);
    if (useGPS) requestOrigin();
  }

  function pickPoint(target) {
    onInteract();
    setPickingPoint(target);
  }

  function confirmPoint() {
    const map = mapRef.current;
    if (!map || !pickingPoint) return;
    const { center } = map.getView();
    choosePoint(pickingPoint, {
      name: pickingPoint === 'origin' ? 'Ponto de partida' : 'Ponto no mapa',
      coordinates: [center.lng, center.lat],
    }, map.getPointPickingView());
    setPickingPoint(null);
  }

  function cancelPoint() {
    mapRef.current?.cancelPointPicking();
    setPickingPoint(null);
  }

  function updatePlan(update) {
    onInteract();
    setSelection((current) => {
      if (!current.plan) return current;
      return { ...current, plan: { ...current.plan, ...update(current.plan) } };
    });
  }

  const actions = {
    onEditPoint: onInteract,
    onChoosePoint: choosePoint,
    onPickPoint: pickPoint,
    onConfirmPoint: confirmPoint,
    onCancelPoint: cancelPoint,
    onRadius: (nextRadius) => {
      if (nextRadius !== radius) updatePlan(() => ({ radius: nextRadius, optionId: undefined, focusedService: null }));
    },
    onExplore: () => updatePlan((current) => ({ explore: !current.explore, focusedService: null })),
    onSort: () => updatePlan((current) => ({ closestExit: !current.closestExit, optionId: undefined })),
    onService: (lineId, journeyId) => updatePlan((current) => ({
      focusedService: current.focusedService?.lineId === lineId && current.focusedService.journeyId === journeyId
        ? null : { lineId, journeyId },
    })),
    onOption: (id) => updatePlan(() => ({ optionId: result.option?.id === id ? null : id })),
    onRemoveOrigin: () => choosePoint('origin', null),
    onClose: () => {
      onInteract();
      onSave();
      setSelection(network);
    },
  };
  return { planner: result, pickingPoint, actions };
}
