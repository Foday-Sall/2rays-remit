import { api } from '../server/api';

export async function closeAccount() {
  const res = await api('/account', { method: 'DELETE' });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Your account could not be closed. Try again.');
}
