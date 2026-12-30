jest.mock('../../services/signin/authClient', () => ({ authClient: { getCookie: async () => '' } }));
jest.mock('../../services/signin/device', () => ({ deviceHeaders: async () => ({}) }));
jest.mock('../../services/server/fetchJson', () => ({ fetchJson: jest.fn() }));

const { fetchJson } = require('../../services/server/fetchJson');
const { onSignedOut } = require('../../services/signin/session');
const { api } = require('../../services/server/api');
const { api: webApi } = require('../../../web/customer/services/server/api');

test.each([['phone', api], ['web', webApi]])('%s: only a refused sign-in asks to sign in again, never a bad connection', async (_, call) => {
  const signedOut = jest.fn();
  const stop = onSignedOut(signedOut);
  for (const status of [200, 0, 403, 500]) {
    fetchJson.mockResolvedValueOnce({ ok: status === 200, status, body: {} });
    await call('/transfers');
  }
  expect(signedOut).not.toHaveBeenCalled();
  fetchJson.mockResolvedValueOnce({ ok: false, status: 401, body: {} });
  expect((await call('/transfers')).ok).toBe(false);
  expect(signedOut).toHaveBeenCalledTimes(1);
  stop();
  fetchJson.mockResolvedValueOnce({ ok: false, status: 401, body: {} });
  await call('/transfers');
  expect(signedOut).toHaveBeenCalledTimes(1);
});
