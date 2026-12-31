import { useSyncExternalStore } from 'react';

const small = window.matchMedia('(max-width: 1023px)');
const listen = (changed: () => void) => {
  small.addEventListener('change', changed);
  return () => small.removeEventListener('change', changed);
};

// Right from the first drawing, so a phone never draws the laptop menu first.
export const useIsMobile = () => useSyncExternalStore(listen, () => small.matches);
