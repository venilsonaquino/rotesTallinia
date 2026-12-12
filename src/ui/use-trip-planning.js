import { useMemo, useState } from 'react';
import { createTripPlanner, DEFAULT_PLAN_RADIUS } from '../data/trip-planner.js';

export function useTripPlanning({ catalog, plan, network, setSelection, mapRef, onInteract }) {
  const [pickingPoint, setPickingPoint] = useState(null);
  const planner = useMemo(() => catalog && createTripPlanner(catalog), [catalog]);
  const { origin, destination, radius, focusedService, optionId } = plan ?? {};
  const nearby = useMemo(() => destination && !origin
    ? planner.nearDestination(destination, radius) : null, [destination, origin, planner, radius]);
  const trips = useMemo(() => origin
    ? planner.itineraries(origin, destination, radius) : null, [origin, destination, planner, radius]);
  const result = useMemo(() => plan && ({
    origin, destination, radius, nearby, trips,
    service: focusedService ? nearby?.groups.find(({ lineId }) => lineId === focusedService.lineId)
      ?.services.find(({ journey }) => journey.id === focusedService.journeyId) : null,
    option: optionId ? [...trips.direct, ...trips.transfers].find(({ id }) => id === optionId) : null,
  }), [plan, origin, destination, radius, nearby, trips, focusedService, optionId]);

  function choosePoint(target, point, previousView) {
    onInteract();
    setSelection((current) => {
      if (target === 'origin' && !current.plan) return current;
      return {
        ...network,
        plan: {
          destination: current.plan?.destination,
          origin: current.plan?.origin ?? null,
          radius: current.plan?.radius ?? DEFAULT_PLAN_RADIUS,
          [target]: point,
          focusedService: null,
          optionId: null,
        },
      };
    }, previousView);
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
      if (nextRadius !== radius) updatePlan(() => ({ radius: nextRadius, optionId: null, focusedService: null }));
    },
    onService: (lineId, journeyId) => updatePlan((current) => ({
      focusedService: current.focusedService?.lineId === lineId && current.focusedService.journeyId === journeyId
        ? null : { lineId, journeyId },
    })),
    onOption: (id) => updatePlan((current) => ({ optionId: current.optionId === id ? null : id })),
    onRemoveOrigin: () => choosePoint('origin', null),
    onClose: () => {
      onInteract();
      setSelection(network);
    },
  };
  return { planner: result, pickingPoint, actions };
}
