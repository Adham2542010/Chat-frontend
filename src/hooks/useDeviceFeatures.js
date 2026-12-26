import { useSyncExternalStore } from 'react';

// Shared hooks for device/feature detection.

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const subscribeReducedMotion = (callback) => {
  const mql = window.matchMedia(REDUCED_MOTION_QUERY);
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
};

const getReducedMotionSnapshot = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;

// Subscribe to the OS reduced-motion preference.
// useSyncExternalStore is used instead of an effect + setState so the
// initial render already has the correct value (no cascading render).
export const useReducedMotion = () => useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot);

const MOBILE_UA_RE = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;

// Computed once at render; no state/effect needed.
export const useIsLowEndDevice = () => {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const isMobile = MOBILE_UA_RE.test(navigator.userAgent);
  return cores < 4 || memory < 4 || (isMobile && cores < 6);
};
