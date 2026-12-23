// Legal name and birth date live on the server only; the phone keeps just the name.
import { api } from './api';
import { API_URL } from './config';

export async function savedProfileName() {
  if (!API_URL) return null;
  const res = await api('/profile');
  // A bad connection must not look like a new account: that would ask for everything again and replace their PIN.
  if (!res.ok) throw new Error(res.body.error || 'Check your connection and try again.');
  return res.body.name;
}

export async function saveProfile(details) {
  if (!API_URL) return;
  const res = await api('/profile', { method: 'PUT', body: details });
  // api() never throws, so a refused save must be raised here.
  if (!res.ok) throw new Error(res.body.error || 'Check your connection and try again.');
}
