import { useEffect, useState } from 'react';
import { GMD_PER_USD } from '../theme';

let cachedRate = null;
let cachedAt = null;
const CACHE_TTL_MS = 15 * 60 * 1000;

export default function useExchangeRate() {
  const [quote, setQuote] = useState(() => ({
    rate: cachedRate || GMD_PER_USD,
    updatedAt: cachedAt,
    source: cachedRate ? 'current' : 'fallback',
  }));

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (cachedRate && cachedAt && Date.now() - cachedAt.getTime() < CACHE_TTL_MS) {
        if (active) setQuote({ rate: cachedRate, updatedAt: cachedAt, source: 'current' });
        return;
      }
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/USD');
        if (!response.ok) throw new Error('Rate request failed');
        const data = await response.json();
        const rate = Number(data?.rates?.GMD);
        if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid GMD quote');
        const serverDate = data?.time_last_update_utc ? new Date(data.time_last_update_utc) : new Date();
        cachedRate = rate;
        cachedAt = Number.isNaN(serverDate.getTime()) ? new Date() : serverDate;
        if (active) setQuote({ rate, updatedAt: cachedAt, source: 'current' });
      } catch (_) {
        if (active) setQuote((previous) => ({ ...previous, source: previous.updatedAt ? 'cached' : 'fallback' }));
      }
    };
    load();
    return () => { active = false; };
  }, []);

  return quote;
}
