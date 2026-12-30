import { fetchJson } from '../../../../src/services/server/fetchJson';
import { API_URL } from '../../../../src/services/server/config';
import { deviceHeaders } from '../../../../src/services/signin/device';
import { signedOut } from '../../../../src/services/signin/session';

// The browser keeps the session in a cookie that page scripts cannot read, and sends it itself.
export async function api(path, { method = 'GET', body, headers = {}, timeoutMs } = {}) {
  const res = await fetchJson(
    `${API_URL}${path}`,
    { method, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(await deviceHeaders()), ...headers }, body: body ? JSON.stringify(body) : undefined },
    { retries: method === 'GET' ? 1 : 0, timeoutMs }, // a retried POST could charge twice
  );
  if (res.status === 401) signedOut();
  return res;
}
