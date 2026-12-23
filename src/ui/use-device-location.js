import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_FIX_AGE, MAX_TRACKING_ACCURACY } from '../data/journey-tracking.js';

const ERRORS = {
  1: { status: 'denied', message: 'Permita o acesso à localização nas configurações do navegador e tente novamente.' },
  2: { status: 'unavailable', message: 'Não foi possível determinar sua localização.' },
  3: { status: 'timeout', message: 'A localização demorou demais. Tente novamente.' },
};
const UNSUPPORTED = { status: 'unavailable', message: 'A localização requer um navegador compatível e uma página segura (HTTPS).' };
const LABELS = {
  pending: 'Obtendo localização…', ready: 'Localização ativa', imprecise: 'GPS impreciso', stale: 'GPS sem atualização',
  denied: 'Localização desativada', unavailable: 'Localização indisponível', timeout: 'Localização indisponível',
};

export function isFreshFix(fix) {
  return Boolean(fix && Date.now() - fix.timestamp <= MAX_FIX_AGE && fix.accuracy <= 100);
}

function readFix({ coords, timestamp }) {
  if (!Number.isFinite(coords?.longitude) || Math.abs(coords.longitude) > 180 ||
      !Number.isFinite(coords.latitude) || Math.abs(coords.latitude) > 90) return null;
  return { coordinates: [coords.longitude, coords.latitude], accuracy: Number.isFinite(coords.accuracy) && coords.accuracy >= 0
    ? coords.accuracy : Infinity, timestamp: Number.isFinite(timestamp) ? timestamp : Date.now() };
}

export function useDeviceLocation(highAccuracy) {
  const [location, setLocation] = useState({ status: 'pending', fix: null, message: '' });
  const [generation, setGeneration] = useState(0);
  const current = useRef(location);
  const mounted = useRef(false);

  const publish = useCallback((next) => {
    if (!mounted.current) return;
    current.current = next;
    setLocation(next);
  }, []);
  const accept = useCallback((position) => {
    const fix = readFix(position);
    if (!fix) return null;
    if (current.current.fix?.timestamp > fix.timestamp) return current.current.fix;
    const stale = Date.now() - fix.timestamp > MAX_FIX_AGE;
    const status = stale ? 'stale' : fix.accuracy <= MAX_TRACKING_ACCURACY ? 'ready' : 'imprecise';
    publish({ status, fix, message: status === 'imprecise' ? 'Aguardando uma posição mais precisa para atualizar o percurso.' :
      status === 'stale' ? 'Sua posição pode estar desatualizada.' : '' });
    return fix;
  }, [publish]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!navigator.geolocation || !window.isSecureContext) {
      publish({ ...UNSUPPORTED, fix: current.current.fix });
      return;
    }
    let active = true;
    let permission;
    function onPermissionChange() {
      if (!active) return;
      if (permission.state === 'denied') publish({ ...ERRORS[1], fix: current.current.fix });
      else if (permission.state === 'granted' && current.current.status === 'denied') setGeneration((value) => value + 1);
    }
    navigator.permissions?.query({ name: 'geolocation' }).then((result) => {
      if (!active) return;
      permission = result;
      permission.addEventListener('change', onPermissionChange);
    }).catch(() => {});
    const watchId = navigator.geolocation.watchPosition((position) => {
      if (active) accept(position);
    }, ({ code }) => {
      if (active) publish({ ...(code !== 1 && current.current.fix ? { status: 'stale', message: (ERRORS[code] ?? ERRORS[2]).message } :
        ERRORS[code] ?? ERRORS[2]), fix: current.current.fix });
    }, { enableHighAccuracy: highAccuracy, maximumAge: highAccuracy ? 0 : 10_000, timeout: 15_000 });

    function checkAge() {
      const { fix, status } = current.current;
      if (fix && ['ready', 'imprecise'].includes(status) && Date.now() - fix.timestamp > MAX_FIX_AGE) {
        publish({ status: 'stale', fix, message: 'Sua posição pode estar desatualizada.' });
      }
    }
    const timer = window.setInterval(checkAge, 2_000);
    document.addEventListener('visibilitychange', checkAge);
    return () => {
      active = false;
      navigator.geolocation.clearWatch(watchId);
      permission?.removeEventListener('change', onPermissionChange);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', checkAge);
    };
  }, [accept, highAccuracy, generation, publish]);

  const retry = useCallback(() => {
    publish({ ...current.current, status: 'pending', message: '' });
    setGeneration((value) => value + 1);
  }, [publish]);

  const request = useCallback((force = false) => {
    const cached = current.current;
    if (!force && ['ready', 'imprecise'].includes(cached.status) && isFreshFix(cached.fix)) {
      return Promise.resolve({ fix: cached.fix });
    }
    if (!navigator.geolocation || !window.isSecureContext) return Promise.resolve(UNSUPPORTED);
    const requestedAt = Date.now();
    return new Promise((resolve) => navigator.geolocation.getCurrentPosition((position) => {
      const fix = accept(position);
      resolve(isFreshFix(fix) ? { fix } : { message: 'GPS impreciso. Tente novamente quando tiver uma posição mais precisa.' });
    }, ({ code }) => {
      const error = ERRORS[code] ?? ERRORS[2];
      if (!current.current.fix || current.current.fix.timestamp < requestedAt || code === 1) {
        publish({ ...error, fix: current.current.fix });
      }
      resolve(error);
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 }));
  }, [accept, publish]);

  return { ...location, label: LABELS[location.status], retry, request };
}
