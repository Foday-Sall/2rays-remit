// The account's copy of the PIN, so a new phone asks for the same one.
import { api } from '../server/api';

async function call(path, options) {
  const res = await api(path, options);
  if (!res.ok) throw Object.assign(new Error(res.body.error || 'Check your connection and try again.'), { status: res.status, body: res.body });
  return res.body;
}

// Null when the account has no PIN yet.
export const pinState = () => call('/pin');
export const serverPinDigits = async () => (await call('/pin')).digits;
export const saveServerPin = (pin) => call('/pin', { method: 'PUT', body: { pin } });
export const checkServerPin = (pin) => call('/pin/check', { method: 'POST', body: { pin } });
export const makePinLonger = (old, pin) => call('/pin/longer', { method: 'POST', body: { old, pin } });
export const sendPinCode = () => call('/pin/code', { method: 'POST' });
export const checkPinCode = (code) => call('/pin/code/check', { method: 'POST', body: { code } });
export const resetPin = (code, pin) => call('/pin/reset', { method: 'POST', body: { code, pin } });
