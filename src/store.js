// App state: registration, PIN, balance, transactions.
// Persisted to AsyncStorage so the demo survives app restarts.
import React, { createContext, useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'tworays_state_v1';

// Seed matching the reference dashboard ("D 8,245.50", Nov 29/28 transactions).
const seedState = {
  hydrated: false,
  registered: false,
  profile: { name: '', phone: '' },
  pin: null,
  balance: 8245.5,
  hideBalance: false,
  txs: [
    { id: 't3', type: 'topup', title: 'Top Up Dalasi Wallet', provider: 'Agent', amount: 14200, date: '2026-11-28T23:33:00' },
    { id: 't2', type: 'send', title: 'Sent to Modou Jallow', provider: 'Bank deposit', amount: -1000, date: '2026-11-29T14:20:00' },
    { id: 't1', type: 'send', title: 'Sent to Fatou Touray', provider: '2Rays wallet', amount: -2500, date: '2026-11-29T19:45:00' },
  ],
};

function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...action.state, hydrated: true };
    case 'REGISTER':
      return { ...state, registered: true, profile: action.profile, pin: action.pin };
    case 'SET_PIN':
      return { ...state, pin: action.pin };
    case 'ADD_TX': {
      const txs = [action.tx, ...state.txs];
      return { ...state, balance: Math.max(0, +(state.balance + action.delta).toFixed(2)), txs };
    }
    case 'TOGGLE_HIDE':
      return { ...state, hideBalance: !state.hideBalance };
    case 'LOGOUT':
      return { ...seedState, hydrated: true };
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
  const [state, dispatch] = useReducer(reducer, seedState);

  // hydrate once
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          dispatch({ type: 'HYDRATE', state: { ...seedState, ...saved, hydrated: true } });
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
