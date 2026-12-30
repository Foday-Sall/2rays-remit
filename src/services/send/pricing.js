// The last answer is saved, so the rate still shows without a connection.
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchJson } from '../server/fetchJson';
import { API_URL } from '../server/config';

const CACHE_KEY = 'tworays.pricing.v1';
const SLOW_MS = 3000;
// No price until the server has answered, so nobody sees a made-up rate.
let snapshot = { pricing: null, updatedAt: null, status: 'loading', slow: false };
const listeners = new Set();
let inFlight = null;

function set(patch) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((l) => l());
}

async function load() {
  if (!snapshot.updatedAt) {
    const saved = await AsyncStorage.getItem(CACHE_KEY).then(JSON.parse).catch(() => null);
    if (saved?.pricing) set({ pricing: saved.pricing, updatedAt: saved.updatedAt });
  }
  set({ status: 'loading', slow: false });
  const slowTimer = setTimeout(() => set({ slow: true }), SLOW_MS);
  const res = await fetchJson(`${API_URL}/pricing`);
  clearTimeout(slowTimer);
  if (!res.ok || !(res.body.rate > 0)) return set({ status: snapshot.updatedAt ? 'cached' : 'failed', slow: false });
  const fresh = { pricing: res.body, updatedAt: Date.now() };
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

// Asked on open, every minute, and when the app comes back to the front.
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
