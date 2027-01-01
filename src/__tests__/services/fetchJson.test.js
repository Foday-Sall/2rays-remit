import { fetchJson } from '../../services/server/fetchJson';

const answer = (status, body) => ({ ok: status < 400, status, json: async () => body });

test("the server's own words are kept when it is busy, and a page is asked for twice", async () => {
  global.fetch = jest.fn(async () => answer(503, { error: 'Email is not available right now.' }));
  expect(await fetchJson('https://api.test', {}, { retries: 1 })).toMatchObject({ ok: false, status: 503, body: { error: 'Email is not available right now.' } });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('no connection is told apart from a server answer', async () => {
  global.fetch = jest.fn(async () => { throw new Error('offline'); });
  expect(await fetchJson('https://api.test', {}, { retries: 0 })).toMatchObject({ ok: false, status: 0 });
});
