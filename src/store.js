// App state: registration, PIN, balance, transactions.
// Persisted to AsyncStorage so the demo survives app restarts.
import React, { createContext, useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// v3: seed refreshed to match the approved home reference exactly —
// phone-number recipients, a +$50.00 USD top-up and the $96.26 USD balance.
const KEY = 'tworays_state_v3';

const hoursAgo = (h) => new Date(Date.now() - h * 3600e3).toISOString();

// Demo feed: balance matches the approved home reference ($96.26 USD) and
// the transactions mirror its rows — phone-number sends, a USD top-up —
// with dates relative to "now" so the Today / Yesterday grouping always
// looks fresh.
const seedState = {
  hydrated: false,
  registered: false,
  profile: { name: '', phone: '' },
  pin: null,
  balance: 7195.5,
  hideBalance: false,
  txs: [
    { id: 't9', type: 'send', title: 'Sent to +220 874 3990', amount: -1000, date: hoursAgo(3) },
    { id: 't8', type: 'send', title: 'Sent to +220 711 6400', amount: -640, date: hoursAgo(6) },
    { id: 't7', type: 'topup', title: 'Top Up', currency: 'USD', amount: 50, date: hoursAgo(8) },
    { id: 't6', type: 'wallet', title: 'Sent to Aminata Jallow', provider: 'Wave', amount: -1200, date: hoursAgo(27) },
    { id: 't5', type: 'send', title: 'Sent to Modou Jallow', provider: 'Bank deposit', amount: -1000, date: hoursAgo(30) },
    { id: 't4', type: 'topup', title: 'Top Up Dalasi Wallet', provider: 'QMoney', amount: 3000, date: hoursAgo(50) },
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
