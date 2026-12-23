import { GMD_PER_USD } from '../theme';

// Demo mode: fixed reference rate, no network calls. Same return shape as
// before so callers (Amount, HomeScreen) need no changes.
export default function useExchangeRate() {
  return { rate: GMD_PER_USD, updatedAt: null, source: 'fallback' };
}
