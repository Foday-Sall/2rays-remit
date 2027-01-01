jest.mock('../../services/server/api', () => ({ api: jest.fn() }));
jest.mock('../../services/server/config', () => ({ API_URL: 'https://api.test', STRIPE_KEY: 'pk_test_x' }));
let mockKeys = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `key-${++mockKeys}` }));
jest.mock('@stripe/stripe-react-native', () => ({
  initPaymentSheet: jest.fn(async () => ({})),
  presentPaymentSheet: jest.fn(async () => ({ paymentOption: { label: 'Visa' } })),
  confirmPaymentSheetPayment: jest.fn(),
}));
const { api } = require('../../services/server/api');
const stripe = require('@stripe/stripe-react-native');
const { payWithStripe } = require('../../services/send/payments');
const { transferDone } = require('../../services/send/transfers');

const recipient = { sendUsd: 50, receiveGmd: 3600, channel: 'wave', phone: '+220871234567', recipientName: 'Binta' };
const server = ({ receiveGmd = 3600, status = 'CREATED' } = {}) => api.mockImplementation(async (path, options) => ({
  ok: true, body: options?.method === 'POST' ? { id: 't1', totalCents: 5315, receiveGmd } : { status },
}));
const pay = () => payWithStripe(recipient, 53.15, '$53.15');
const keys = () => api.mock.calls.filter(([path, o]) => path === '/transfers' && o?.method === 'POST').map(([, o]) => o.headers['Idempotency-Key']);
beforeEach(() => { jest.clearAllMocks(); transferDone(); });

test('a lower rate stops the payment even when the total is the same', async () => {
  server({ receiveGmd: 3500 });
  expect(await pay()).toMatchObject({ ok: false, message: expect.stringMatching(/rate just changed/) });
  expect(stripe.initPaymentSheet).not.toHaveBeenCalled();
});

test('a lost connection after the money was taken counts as paid', async () => {
  server({ status: 'PAID' });
  stripe.confirmPaymentSheetPayment.mockResolvedValue({ error: { code: 'Failed', message: 'Network error' } });
  expect(await pay()).toMatchObject({ ok: true, transferId: 't1' });
});

test('a declined card is reported at once', async () => {
  server();
  stripe.confirmPaymentSheetPayment.mockResolvedValue({ error: { code: 'Failed', declineCode: 'generic_decline', message: 'Your card was declined.' } });
  expect(await pay()).toEqual({ ok: false, message: 'Your card was declined.' });
});

test('history comes from the server in the shape the screens show', async () => {
  const { fetchHistory } = require('../../services/send/transfers');
  api.mockResolvedValue({ ok: true, body: [
    { id: 'abcdef12-0', status: 'DELIVERED', sendCents: 5000, feeCents: 315, totalCents: 5315, receiveGmd: 3600, rate: 72, channel: 'wave', recipientName: 'Binta', phoneNumber: '+220871234567', accountNumber: null, bankName: null, createdAt: '2026-12-28T10:00:00.000Z' },
    { id: 'abcdef13-0', status: 'PAID', sendCents: 5000, feeCents: 315, totalCents: 5315, receiveGmd: 3600, rate: 72, channel: 'bank', recipientName: null, phoneNumber: null, accountNumber: '1234567890', bankName: 'Orabank', createdAt: '2026-12-28T09:00:00.000Z' },
  ] });
  expect(await fetchHistory()).toMatchObject([
    { transferId: 'abcdef12-0', title: 'Sent to Binta', provider: 'Wave', amount: -3600, status: 'Completed', type: 'wallet' },
    { title: 'Sent to Account 1234567890', provider: 'Orabank', status: 'On its way', type: 'bank' },
  ]);
  api.mockResolvedValue({ ok: false, body: {} });
  expect(await fetchHistory()).toBeNull();
});

test('trying again after a lost connection continues the same transfer, so the card is taken once', async () => {
  server();
  stripe.confirmPaymentSheetPayment.mockResolvedValue({ error: { code: 'Failed', message: 'Network error' } });
  expect((await pay()).ok).toBe(false);
  // The first payment had gone through after all.
  api.mockResolvedValue({ ok: true, body: { id: 't1', status: 'PAID', totalCents: 5315, receiveGmd: 3600 } });
  expect(await pay()).toMatchObject({ ok: true, transferId: 't1' });
  expect(new Set(keys()).size).toBe(1);
  expect(stripe.confirmPaymentSheetPayment).toHaveBeenCalledTimes(1);
}, 15000);

test('after a paid send, the same send again is a new transfer', async () => {
  server();
  stripe.confirmPaymentSheetPayment.mockResolvedValue({});
  await pay();
  await pay();
  expect(new Set(keys()).size).toBe(2);
});

test('an expired transfer is started again at the new price', async () => {
  stripe.confirmPaymentSheetPayment.mockResolvedValue({});
  api.mockResolvedValueOnce({ ok: true, body: { id: 'old', status: 'EXPIRED' } }).mockResolvedValue({ ok: true, body: { id: 't2', status: 'CREATED', totalCents: 5315, receiveGmd: 3600 } });
  expect(await pay()).toMatchObject({ ok: true, transferId: 't2' });
});

test('when the payment never opened, the next try is a clean new transfer', async () => {
  let refuse = true;
  stripe.initPaymentSheet.mockImplementation(async ({ intentConfiguration }) => { stripe.confirmPaymentSheetPayment.mockImplementation(async () => {
    let answer; await intentConfiguration.confirmHandler({ id: 'pm_1' }, false, (r) => { answer = r; });
    return answer.error ? { error: { code: 'Failed', declineCode: 'x', message: answer.error.message } } : { error: { code: 'Failed', declineCode: 'x', message: 'declined' } };
  }); return {}; });
  api.mockImplementation(async (path, options) => {
    if (path.endsWith('/payment-intent')) return refuse ? { ok: false, body: { error: 'Payment could not be started. Try again.' } } : { ok: true, body: { clientSecret: 's' } };
    return { ok: true, body: options?.method === 'POST' ? { id: 't1', status: 'CREATED', totalCents: 5315, receiveGmd: 3600 } : { status: 'CREATED' } };
  });
  const started = () => new Set(api.mock.calls.filter(([p]) => p === '/transfers').map(([, o]) => o.headers['Idempotency-Key'])).size;
  await pay();
  refuse = false;
  await pay();
  expect(started()).toBe(2);
  await pay(); // the second one opened, so it is continued
  expect(started()).toBe(2);
});

test('a retry long after never charges again for a send that went through', async () => {
  server();
  stripe.confirmPaymentSheetPayment.mockResolvedValue({ error: { code: 'Failed', message: 'Network error' } });
  await pay();
  api.mockResolvedValue({ ok: true, body: { id: 't1', status: 'PAID', totalCents: 5315, receiveGmd: 3600 } });
  const later = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 40 * 60_000);
  expect(await pay()).toMatchObject({ ok: true, transferId: 't1' });
  expect(new Set(keys()).size).toBe(1);
  later.mockRestore();
});

test('a new price after a payment went unseen finds that payment first', async () => {
  server();
  stripe.confirmPaymentSheetPayment.mockResolvedValue({ error: { code: 'Failed', message: 'Network error' } });
  await pay();
  api.mockResolvedValue({ ok: true, body: { id: 't1', status: 'PAID' } });
  expect(await payWithStripe({ ...recipient, receiveGmd: 3550 }, 53.15, '$53.15')).toMatchObject({ ok: true, transferId: 't1' });
  expect(new Set(keys()).size).toBe(1);
});
