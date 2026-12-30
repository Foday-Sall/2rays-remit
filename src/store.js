import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { savePin, clearPin } from './services/pinVault';
import { authClient } from './services/authClient';
import { forgetGoogleAccount } from './services/socialSignIn';

const KEY = 'tworays_state_v4';

const emptyState = {
  hydrated: false,
  registered: false,
  profile: { name: '', phone: '' },
  pinSet: false, // the PIN itself is in secure storage
  pinFails: 0,
  lockUntil: 0, // no unlock before this time
  auth: null,
  txs: [],
};

function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...action.state, hydrated: true };
    case 'REGISTER':
      return {
        ...state,
        registered: true,
        profile: action.profile,
        pinSet: true,
        auth: action.auth || null,
      };
    case 'AUTH_USER':
      return {
        ...state,
        registered: true,
        auth: action.auth,
        profile: { ...state.profile, name: action.auth.name || state.profile.name },
      };
    case 'SET_FINGERPRINT':
      return { ...state, fingerprintOff: !action.on };
    case 'SET_PIN':
      return { ...state, pinSet: true };
    case 'ADD_TX':
      return { ...state, txs: [action.tx, ...state.txs] };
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
      // Every 5th wrong PIN locks: 30s, 60s, 120s, up to 15 minutes.
      const fails = (state.pinFails || 0) + 1;
      const lockUntil = fails % 5 === 0 ? Date.now() + Math.min(30000 * 2 ** (fails / 5 - 1), 900000) : state.lockUntil;
      return { ...state, pinFails: fails, lockUntil };
    }
    case 'PIN_OK':
      return { ...state, pinFails: 0, lockUntil: 0 };
    case 'LOGOUT':
      return { ...emptyState, hydrated: true, fingerprintOff: state.fingerprintOff };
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
  const [state, rawDispatch] = useReducer(reducer, emptyState);
  const dispatch = useCallback((action) => {
    if (action.type === 'LOGOUT') {
      clearPin().catch(() => {});
      authClient.signOut().catch(() => {});
      forgetGoogleAccount().catch(() => {});
    }
    rawDispatch(action);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          // Older versions kept the PIN as plain text here.
          let pinSet = !!saved.pinSet;
          let legacy = saved.pin;
          if (legacy) {
            try {
              await savePin(String(legacy));
              pinSet = true;
              legacy = undefined;
            } catch (e) { /* keep the old value, so nobody is locked out */ }
          }
          const { pin: _drop, ...rest } = saved;
          // Older versions saved sample transfers here. Real ones have the server's id.
          rest.txs = (rest.txs || []).filter((tx) => tx.transferId);
          dispatch({ type: 'HYDRATE', state: { ...emptyState, ...rest, pinSet, ...(legacy ? { pin: legacy } : {}), hydrated: true } });
          return;
        }
      } catch (e) { /* start fresh */ }
      dispatch({ type: 'HYDRATE', state: { ...emptyState } });
    })();
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    const { hydrated, ...persist } = state;
    AsyncStorage.setItem(KEY, JSON.stringify(persist)).catch(() => {});
  }, [state]);

  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>;
}
