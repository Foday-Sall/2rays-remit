jest.mock('../../services/config', () => ({ API_URL: 'https://api.test' }));
jest.mock('../../services/serverPin', () => ({ checkServerPin: jest.fn() }));
const { checkServerPin } = require('../../services/serverPin');
const { verifyPin } = require('../../../web/customer/services/pinVault');

test('on the web only the server saying no is a wrong PIN', async () => {
  checkServerPin.mockResolvedValueOnce({ ok: true });
  expect(await verifyPin('1234')).toBe(true);
  checkServerPin.mockResolvedValueOnce({ ok: false });
  expect(await verifyPin('1234')).toBe(false);
  checkServerPin.mockRejectedValueOnce(new Error('Check your connection and try again.'));
  await expect(verifyPin('1234')).rejects.toMatchObject({ unchecked: true, message: 'Check your connection and try again.' });
  checkServerPin.mockResolvedValueOnce({ ok: false, waitSeconds: 45 });
  await expect(verifyPin('1234')).rejects.toMatchObject({ unchecked: true, message: 'Too many tries. Try again in 1 min' });
});
