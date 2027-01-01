// A stored hash of a PIN is guessed in moments, so on the web the server checks the PIN and nothing is kept here.
import { checkServerPin, serverPinDigits } from '../../../../src/services/pin/serverPin';
import { PIN_DIGITS } from '../../../../src/utils/pinLength';

export const savePin = async () => {};
export const clearPin = async () => {};
export const pinDigits = async () => (await serverPinDigits()) ?? PIN_DIGITS;

export async function verifyPin(pin) {
  // No connection, or a pause after wrong tries, must not count as a wrong PIN.
  const unchecked = (message) => Object.assign(new Error(message), { unchecked: true });
  const res = await checkServerPin(String(pin)).catch((e) => { throw unchecked(e.message); });
  if (res.waitSeconds) throw unchecked(`Too many tries. Try again in ${Math.ceil(res.waitSeconds / 60)} min`);
  return res.ok === true;
}
