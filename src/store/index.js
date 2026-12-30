import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { clearPin } from '../services/pin/pinVault';
import { authClient } from '../services/signin/authClient';
import { forgetGoogleAccount } from '../services/signin/socialSignIn';
import { emptyState, reducer } from './reducer';
import { readSaved, save } from './saved';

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
    readSaved().then((state) => dispatch({ type: 'HYDRATE', state }));
  }, []);

  useEffect(() => {
    if (state.hydrated) save(state);
  }, [state]);

  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>;
}
