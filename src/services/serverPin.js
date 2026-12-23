// The account's copy of the PIN, so a new phone asks for the same one.
import { api } from './api';
import { API_URL } from './config';

async function call(path, options) {
  const res = await api(path, options);
  if (!res.ok) throw new Error(res.body.error || 'Check your connection and try again.');
  return res.body;
}

export const hasServerPin = async () => !!API_URL && (await call('/pin')).set;
export const saveServerPin = async (pin) => { if (API_URL) await call('/pin', { method: 'PUT', body: { pin } }); };
export const checkServerPin = (pin) => call('/pin/check', { method: 'POST', body: { pin } });
export const deleteServerPin = async () => { if (API_URL) await call('/pin', { method: 'DELETE' }); };
