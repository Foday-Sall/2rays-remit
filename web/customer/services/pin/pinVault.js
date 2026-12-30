// A stored hash of 4 digits is guessed in moments, so on the web the server checks the PIN and nothing is kept here.
import { checkServerPin } from '../../../../src/services/pin/serverPin';

export const savePin = async () => {};
export const clearPin = async () => {};

export async function verifyPin(pin) {
  // No connection, or a pause after wrong tries, must not count as a wrong PIN.
  const unchecked = (message) => Object.assign(new Error(message), { unchecked: true });
  const res = await checkServerPin(String(pin)).catch((e) => { throw unchecked(e.message); });
  if (res.waitSeconds) throw unchecked(`Too many tries. Try again in ${Math.ceil(res.waitSeconds / 60)} min`);
  return res.ok === true;
}
