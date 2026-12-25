jest.mock('../../services/api', () => ({ api: jest.fn() }));
jest.mock('../../services/config', () => ({ API_URL: 'https://api.test', STRIPE_KEY: 'pk_test_x' }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'key-1' }));
jest.mock('@stripe/stripe-react-native', () => ({
  initPaymentSheet: jest.fn(async () => ({})),
  presentPaymentSheet: jest.fn(async () => ({ paymentOption: { label: 'Visa' } })),
  confirmPaymentSheetPayment: jest.fn(),
}));
const { api } = require('../../services/api');
const stripe = require('@stripe/stripe-react-native');
const { payWithStripe } = require('../../services/payments');

const recipient = { sendUsd: 50, receiveGmd: 3600, channel: 'wave', phone: '+2207001234', recipientName: 'Binta' };
const server = ({ receiveGmd = 3600, status = 'CREATED' } = {}) => api.mockImplementation(async (path, options) => ({
  ok: true, body: options?.method === 'POST' ? { id: 't1', totalCents: 5315, receiveGmd } : { status },
}));
const pay = () => payWithStripe(recipient, 53.15, '$53.15');
beforeEach(() => jest.clearAllMocks());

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

test('a failure without a message still says where it stopped', async () => {
  server();
  stripe.presentPaymentSheet.mockResolvedValueOnce({ error: { code: 'Failed' } });
  expect(await pay()).toEqual({ ok: false, message: 'Payment failed at card entry (Failed).' });
});
