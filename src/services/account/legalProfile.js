// The birth date is kept on the server only. The phone keeps just the name.
import { api } from '../server/api';

const OFFLINE = 'Check your connection and try again.';

export async function savedProfileName() {
  const res = await api('/profile');
  // A bad connection must not look like a new account, which would replace their PIN.
  if (!res.ok) throw new Error(res.body.error || OFFLINE);
  return res.body.name;
}

export async function saveProfile(details) {
  const res = await api('/profile', { method: 'PUT', body: details });
  if (!res.ok) throw new Error(res.body.error || OFFLINE);
}
