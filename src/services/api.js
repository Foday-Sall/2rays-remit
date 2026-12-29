import { authClient } from './authClient';
import { fetchJson } from './fetchJson';
import { API_URL } from './config';
import { deviceHeaders } from './device';
import { signedOut } from './session';

// 'omit' because the docs warn 'include' fights the Cookie header we set by hand.
export async function api(path, { method = 'GET', body, headers = {}, timeoutMs } = {}) {
  const cookie = await authClient.getCookie();
  const res = await fetchJson(
    `${API_URL}${path}`,
    {
      method,
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, ...(await deviceHeaders()), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    },
    { retries: method === 'GET' ? 1 : 0, timeoutMs }, // a retried POST could charge twice
  );
  if (res.status === 401) signedOut();
  return res;
}
