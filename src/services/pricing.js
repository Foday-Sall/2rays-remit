// Rate and fee settings, shared by every screen. Comes from the backend (GET /pricing) once it exists;
// the last good copy is saved so the app still works, clearly labelled, when the network is down.
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PRICING } from '../utils/quote';
import { fetchJson } from './fetchJson';
import { API_URL } from './payments';

// Set on its own so live prices don't switch payments out of demo mode before sign-in is ready.
const PRICE_URL = process.env.EXPO_PUBLIC_PRICING_URL || API_URL;
const CACHE_KEY = 'tworays.pricing.v1';
const SLOW_MS = 3000;
let snapshot = { pricing: PRICING, updatedAt: null, status: 'loading', slow: false };
const listeners = new Set();
let inFlight = null;

function set(patch) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((l) => l());
}

async function load() {
  if (!snapshot.updatedAt) {
    const saved = await AsyncStorage.getItem(CACHE_KEY).then(JSON.parse).catch(() => null);
    if (saved?.pricing) set({ pricing: { ...PRICING, ...saved.pricing }, updatedAt: saved.updatedAt });
  }
  if (!PRICE_URL) return set({ pricing: PRICING, updatedAt: Date.now(), status: 'fresh', slow: false }); // demo: built-in prices

  set({ status: 'loading', slow: false });
  const slowTimer = setTimeout(() => set({ slow: true }), SLOW_MS);
  const res = await fetchJson(`${PRICE_URL}/pricing`);
  clearTimeout(slowTimer);
  if (!res.ok) return set({ status: snapshot.updatedAt ? 'cached' : 'failed', slow: false });
  const fresh = { pricing: { ...PRICING, ...res.body }, updatedAt: Date.now() };
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify(fresh)).catch(() => {});
  set({ ...fresh, status: 'fresh', slow: false });
}

export function refreshPricing() {
  inFlight = inFlight || load().finally(() => { inFlight = null; });
  return inFlight;
}

export function usePricing() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => snapshot);
}

const WATCH_MS = 60000;

// Keeps the rate current while a screen is open: on open, every minute, and when the app comes back to the front.
export function useLivePricing() {
  useEffect(() => {
    refreshPricing();
    const timer = setInterval(refreshPricing, WATCH_MS);
    const app = AppState.addEventListener('change', (state) => state === 'active' && refreshPricing());
    return () => { clearInterval(timer); app.remove(); };
  }, []);
  return usePricing();
}

export function timeLabel(ms) {
  return ms ? new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
}
