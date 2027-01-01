jest.mock('../../services/server/config', () => ({ API_URL: 'https://api.test' }));
jest.mock('../../services/pin/serverPin', () => ({ checkServerPin: jest.fn(), serverPinDigits: jest.fn() }));
const { checkServerPin, serverPinDigits } = require('../../services/pin/serverPin');
const { pinDigits, verifyPin } = require('../../../web/customer/services/pin/pinVault');

test('on the web only the server saying no is a wrong PIN', async () => {
  checkServerPin.mockResolvedValueOnce({ ok: true });
  expect(await verifyPin('123456')).toBe(true);
  checkServerPin.mockResolvedValueOnce({ ok: false });
  expect(await verifyPin('123456')).toBe(false);
  checkServerPin.mockRejectedValueOnce(new Error('Check your connection and try again.'));
  await expect(verifyPin('123456')).rejects.toMatchObject({ unchecked: true, message: 'Check your connection and try again.' });
  checkServerPin.mockResolvedValueOnce({ ok: false, waitSeconds: 45 });
  await expect(verifyPin('123456')).rejects.toMatchObject({ unchecked: true, message: 'Too many tries. Try again in 1 min' });
});

test('the web asks for as many digits as the account has', async () => {
  serverPinDigits.mockResolvedValueOnce(4);
  expect(await pinDigits()).toBe(4);
  serverPinDigits.mockResolvedValueOnce(null);
  expect(await pinDigits()).toBe(6);
});
