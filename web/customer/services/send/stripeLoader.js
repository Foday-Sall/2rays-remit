import { loadStripe } from '@stripe/stripe-js/pure';
import { STRIPE_KEY } from '../../../../src/services/server/config';

let stripeLoading = null;
export const getStripe = () => {
  // A failed load (offline, blocked) is forgotten, so the next tap tries again.
  stripeLoading = stripeLoading || loadStripe(STRIPE_KEY, { developerTools: { assistant: { enabled: false } } }).catch(() => { stripeLoading = null; return null; });
  return stripeLoading;
};
