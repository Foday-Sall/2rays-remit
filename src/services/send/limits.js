// The server checks again before any payment.
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useStore } from '../../store';
import { api } from '../server/api';

let last = null; // so the next screen opens with the right limit

export async function fetchLimits() {
  const res = await api('/transfers/limits');
  return res.ok && typeof res.body?.leftUsd === 'number' ? res.body : null;
}

export function useMyPricing(pricing) {
  const userId = useStore().state.auth?.userId;
  const [, redraw] = useState(0);
  useFocusEffect(useCallback(() => {
    let open = true;
    fetchLimits().then((now) => {
      if (!now) return;
      last = { userId, leftUsd: now.leftUsd };
      if (open) redraw((n) => n + 1);
    }).catch(() => {});
    return () => { open = false; };
  }, [userId]));
  if (!pricing || !last || last.userId !== userId) return pricing;
  return { ...pricing, maxUsd: last.leftUsd, reached: last.leftUsd < pricing.minUsd };
}
