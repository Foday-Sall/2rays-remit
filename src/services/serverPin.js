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
// A forgotten PIN: a code by email, then the new PIN.
export const sendPinCode = () => call('/pin/code', { method: 'POST' });
export const checkPinCode = (code) => call('/pin/code/check', { method: 'POST', body: { code } });
export const resetPin = (code, pin) => call('/pin/reset', { method: 'POST', body: { code, pin } });
