// What this person may send right now. The server decides it: everyone's limit, or their own if an admin gave them one.
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useStore } from '../store';
import { api } from './api';
import { API_URL } from './config';

let last = null; // kept for the next screen, so it opens with the right limit

// The prices, with the largest amount set to what is left for this person. The server checks again before any payment.
export function useMyPricing(pricing) {
  const userId = useStore().state.auth?.userId;
  const [, redraw] = useState(0);
  useFocusEffect(useCallback(() => {
    let open = true;
    if (API_URL) {
      api('/transfers/limits').then((res) => {
        if (!res.ok || typeof res.body?.leftUsd !== 'number') return;
        last = { userId, leftUsd: res.body.leftUsd };
        if (open) redraw((n) => n + 1);
      }).catch(() => {});
    }
    return () => { open = false; };
  }, [userId]));
  if (!last || last.userId !== userId) return pricing;
  return { ...pricing, maxUsd: last.leftUsd, reached: last.leftUsd < pricing.minUsd };
}
