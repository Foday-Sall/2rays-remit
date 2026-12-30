import { renderHook } from '@testing-library/react-native';
import { fetchJson } from '../../services/server/fetchJson';
import { refreshPricing, usePricing } from '../../services/send/pricing';
import { makeQuote } from '../../utils/quote';

jest.mock('../../services/server/fetchJson', () => ({ fetchJson: jest.fn() }));

const PRICE = { rate: 71, profitPct: 0.03, payoutPct: 0.016, stripePct: 0.029, stripeFlatUsd: 0.3, minUsd: 5, maxUsd: 1000 };
const now = () => renderHook(() => usePricing()).result.current;

test('no rate is shown until the server has given one', async () => {
  expect(now().pricing).toBeNull();
  expect(makeQuote(50, null)).toBeNull();
  fetchJson.mockResolvedValue({ ok: false, body: {} });
  await refreshPricing();
  expect(now()).toMatchObject({ pricing: null, status: 'failed' });
});

test('then the rate and the fee are the server\'s', async () => {
  fetchJson.mockResolvedValue({ ok: true, body: PRICE });
  await refreshPricing();
  expect(now()).toMatchObject({ pricing: PRICE, status: 'fresh' });
  expect(makeQuote(50, PRICE)).toEqual({ sendUsd: 50, feeUsd: 4.18, totalUsd: 54.18, receiveGmd: 3550, rate: 71 });
});
