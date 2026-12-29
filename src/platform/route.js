// The screen on show, readable from outside the navigator (the laptop side menu needs it).
import { useSyncExternalStore } from 'react';
import { createNavigationContainerRef } from '@react-navigation/native';

export const navRef = createNavigationContainerRef();
const listeners = new Set();
let name = 'Splash';

export function routeChanged() {
  name = navRef.getCurrentRoute()?.name || name;
  listeners.forEach((fn) => fn());
}

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const useRouteName = () => useSyncExternalStore(subscribe, () => name, () => name);
