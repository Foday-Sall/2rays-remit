// The screen on show, for code outside the navigator.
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
