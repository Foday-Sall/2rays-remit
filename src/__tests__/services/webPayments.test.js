let mockKeys = 0;
const mockBox = () => ({ style: {}, append: jest.fn(), remove: jest.fn(), textContent: '' });
const mockClose = Object.assign(jest.fn(), { show: jest.fn(), hide: jest.fn() });
jest.mock('expo-crypto', () => ({ randomUUID: () => `key-${++mockKeys}` }));
jest.mock('../../services/server/api', () => ({ api: jest.fn() }));
jest.mock('../../services/server/config', () => ({ API_URL: 'https://api.test', STRIPE_KEY: 'pk_test_x' }));
jest.mock('../../platform/window', () => ({ menuWidth: () => 0 }));
jest.mock('../../../web/customer/platform/dom', () => ({ el: () => mockBox(), sheet: () => mockClose }));
jest.mock('../../../web/customer/services/send/stripeLoader', () => ({ getStripe: () => new Promise(() => {}) }));
const { api } = require('../../services/server/api');
const { payWithStripe } = require('../../../web/customer/services/send/payments');

const recipient = { sendUsd: 50, receiveGmd: 3600, channel: 'wave', phone: '+220871234567', recipientName: 'Binta' };

test('on the web, a send that was already paid is shown as paid and the form never asks for the card again', async () => {
  const keys = () => api.mock.calls.map(([, o]) => o.headers['Idempotency-Key']);
  api.mockResolvedValue({ ok: true, body: { id: 't1', status: 'PAID', totalCents: 5315, receiveGmd: 3600 } });
  expect(await payWithStripe(recipient, 53.15, '$53.15')).toMatchObject({ ok: true, transferId: 't1' });
  expect(await payWithStripe(recipient, 53.15, '$53.15')).toMatchObject({ ok: true });
  expect(new Set(keys()).size).toBe(2); // a later send is its own transfer
});
