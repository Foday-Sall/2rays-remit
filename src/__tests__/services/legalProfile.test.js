jest.mock('../../services/server/api', () => ({ api: jest.fn() }));
jest.mock('../../services/server/config', () => ({ API_URL: 'https://api.test' }));
const { api } = require('../../services/server/api');
const { savedProfileName, saveProfile } = require('../../services/account/legalProfile');

test('a saved name is found, so it is not asked again', async () => {
  api.mockResolvedValue({ ok: true, body: { name: 'Awa Jallow' } });
  expect(await savedProfileName()).toBe('Awa Jallow');
});

test('a failed save is reported', async () => {
  api.mockResolvedValue({ ok: false, body: { error: 'Please sign in.' } });
  await expect(saveProfile({})).rejects.toThrow('Please sign in.');
  await expect(savedProfileName()).rejects.toThrow('Please sign in.'); // not "no name yet", which would replace their PIN
});
