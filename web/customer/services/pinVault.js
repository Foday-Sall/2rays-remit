// A browser has no keychain, and a stored hash of 4 digits is guessed in moments.
// So on the web the server checks the PIN (and locks after wrong tries). Only the demo keeps one in the browser.
import * as Crypto from 'expo-crypto';
import { API_URL } from '../../../src/services/config';
import { checkServerPin } from '../../../src/services/serverPin';

const DEMO_ENTRY = 'tworays_demo_pin';
const digest = (pin, salt) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

export async function savePin(pin) {
  if (API_URL) return;
  const salt = Crypto.randomUUID();
  window.localStorage.setItem(DEMO_ENTRY, JSON.stringify({ salt, hash: await digest(String(pin), salt) }));
}

export async function verifyPin(pin) {
  if (API_URL) {
    // No connection, or a pause after wrong tries, says nothing about this PIN: it must not count as a wrong one.
    const unchecked = (message) => Object.assign(new Error(message), { unchecked: true });
    const res = await checkServerPin(String(pin)).catch((e) => { throw unchecked(e.message); });
    if (res.waitSeconds) throw unchecked(`Too many tries. Try again in ${Math.ceil(res.waitSeconds / 60)} min`);
    return res.ok === true;
  }
  const raw = window.localStorage.getItem(DEMO_ENTRY);
  if (!raw) return false;
  const { salt, hash } = JSON.parse(raw);
  return (await digest(String(pin), salt)) === hash;
}

export async function clearPin() {
  window.localStorage.removeItem(DEMO_ENTRY);
}
