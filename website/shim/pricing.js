import { PRICING } from '../../src/utils/quote';
export const useLivePricing = () => ({ pricing: PRICING, updatedAt: 0, status: 'live', slow: false });
export const usePricing = () => PRICING;
export const timeLabel = () => 'for this demo';
export const useMyPricing = (pricing) => pricing;
