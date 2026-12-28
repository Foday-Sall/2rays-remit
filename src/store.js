// App state: registration, PIN, balance, transactions.
// Persisted to AsyncStorage so the demo survives app restarts.
import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { savePin, clearPin } from './services/pinVault';
import { authClient } from './services/authClient';
import { forgetGoogleAccount } from './services/socialSignIn';
import { API_URL } from './services/config';

// v4: adds the local auth record (method, userId, wallet address,
// email/phone) filled by the demo sign-in flows. Everything runs on local
// demo data — no backend calls.
const KEY = 'tworays_state_v4';

const hoursAgo = (h) => new Date(Date.now() - h * 3600e3).toISOString();

// Demo feed: balance matches the approved home reference ($96.26 USD) and
// the transactions mirror its rows — phone-number sends, a USD top-up —
// with dates relative to "now" so the Today / Yesterday grouping always
// looks fresh.
const seedState = {
  hydrated: false,
  registered: false,
  profile: { name: '', phone: '' },
  pinSet: false, // the PIN itself lives in secure storage (lib/pinVault)
  pinFails: 0, // wrong unlock attempts in a row
  lockUntil: 0, // epoch ms; unlock is refused until then
  auth: null, // { method: 'sms'|'email'|'google', userId, evmAddress, phone, email }
  balance: 7195.5,
  hideBalance: false,
  // Samples for the demo only. With a server, history comes from there.
  txs: API_URL ? [] : [
    { id: 't9', type: 'send', title: 'Sent to +220 874 3990', provider: 'Wave', amount: -1000, date: hoursAgo(3) },
    { id: 't8', type: 'send', title: 'Sent to +220 711 6400', provider: 'Afrimoney', amount: -640, date: hoursAgo(6) },
    { id: 't6', type: 'wallet', title: 'Sent to Aminata Jallow', provider: 'Wave', amount: -1200, date: hoursAgo(27) },
    { id: 't5', type: 'send', title: 'Sent to Modou Jallow', provider: 'Ecobank Gambia', amount: -1000, date: hoursAgo(30) },
  ],
};


const SEED_PROVIDERS = Object.fromEntries(seedState.txs.filter((t) => t.provider).map((t) => [t.id, t.provider]));

const SAMPLE_IDS = ['t9', 't8', 't6', 't5'];

function withSeedProvider(tx) {
  const seeded = SEED_PROVIDERS[tx.id];
  return seeded && (!tx.provider || tx.provider === 'Bank deposit') ? { ...tx, provider: seeded } : tx;
}

function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...action.state, hydrated: true };
    case 'REGISTER':
      // Demo sign-in finished and the PIN is set: flip to registered so
      // Splash routes to Unlock → Main from now on.
      return {
        ...state,
        registered: true,
        profile: action.profile,
        pinSet: true,
        auth: action.auth || null,
      };
    case 'AUTH_USER':
      // Sign-in completed for a returning user that already has a PIN.
      return {
        ...state,
        registered: true,
        auth: action.auth,
        profile: {
          name: action.auth.name || state.profile.name,
          phone: action.auth.phone || state.profile.phone,
        },
      };
    case 'SET_FINGERPRINT':
      return { ...state, fingerprintOff: !action.on };
    case 'SET_PIN':
      return { ...state, pinSet: true };
    case 'ADD_TX': {
      const txs = [action.tx, ...state.txs];
      return { ...state, balance: Math.max(0, +(state.balance + action.delta).toFixed(2)), txs };
    }
    case 'SERVER_TXS': {
      // Keeps what this phone already knows about a transfer (its id, the card used) and takes the rest from the server.
      const local = new Map(state.txs.filter((tx) => tx.transferId).map((tx) => [tx.transferId, tx]));
      const fromServer = action.txs.map((tx) => ({ ...local.get(tx.transferId), ...tx, id: local.get(tx.transferId)?.id || tx.id }));
      const known = new Set(action.txs.map((tx) => tx.transferId));
      const txs = [...fromServer, ...state.txs.filter((tx) => !known.has(tx.transferId))];
      return { ...state, txs: txs.sort((a, b) => new Date(b.date) - new Date(a.date)) };
    }
    case 'TX_STATUS':
      return { ...state, txs: state.txs.map((tx) => (tx.id === action.id ? { ...tx, status: action.status } : tx)) };
    case 'PIN_FAIL': {
      // Every 5th wrong PIN locks unlock: 30s, then 60s, 120s ... capped at 15 min.
      const fails = (state.pinFails || 0) + 1;
      const lockUntil = fails % 5 === 0 ? Date.now() + Math.min(30000 * 2 ** (fails / 5 - 1), 900000) : state.lockUntil;
      return { ...state, pinFails: fails, lockUntil };
    }
    case 'PIN_OK':
      return { ...state, pinFails: 0, lockUntil: 0 };
    case 'TOGGLE_HIDE':
      return { ...state, hideBalance: !state.hideBalance };
    case 'LOGOUT':
      return { ...seedState, hydrated: true, fingerprintOff: state.fingerprintOff };
    default:
      return state;
  }
}

const StoreCtx = createContext(null);

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error('useStore outside provider');
  return ctx;
}

export default function Store({ children }) {
  const [state, rawDispatch] = useReducer(reducer, seedState);
  // Logging out wipes the phone's copy of the PIN (the server keeps its own) and ends the Better Auth session, which clears its cookie from SecureStore.
  const dispatch = useCallback((action) => {
    if (action.type === 'LOGOUT') {
      clearPin().catch(() => {});
      authClient.signOut().catch(() => {});
      forgetGoogleAccount().catch(() => {});
    }
    rawDispatch(action);
  }, []);

  // hydrate once
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          // Migrate: older builds kept the PIN as plain text in this storage.
          let pinSet = !!saved.pinSet;
          let legacy = saved.pin;
          if (legacy) {
            try {
              await savePin(String(legacy));
              pinSet = true;
              legacy = undefined;
            } catch (e) { /* keep the legacy value so the user is not locked out */ }
          }
          const { pin: _drop, ...rest } = saved;
          if (Array.isArray(rest.txs)) rest.txs = API_URL ? rest.txs.filter((tx) => !SAMPLE_IDS.includes(tx.id)) : rest.txs.map(withSeedProvider);
          dispatch({ type: 'HYDRATE', state: { ...seedState, ...rest, pinSet, ...(legacy ? { pin: legacy } : {}), hydrated: true } });
          return;
        }
      } catch (e) { /* fresh start */ }
      dispatch({ type: 'HYDRATE', state: { ...seedState } });
    })();
  }, []);

  // persist on change (after hydration)
  useEffect(() => {
    if (!state.hydrated) return;
    const { hydrated, ...persist } = state;
    AsyncStorage.setItem(KEY, JSON.stringify(persist)).catch(() => {});
  }, [state]);

  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>;
}
