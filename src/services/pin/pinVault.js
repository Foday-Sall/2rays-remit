// Only a salted hash, in the phone's secure storage. Never in AsyncStorage.
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const PIN_ENTRY_NAME = 'tworays_pin_v1';
const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

function digest(pin, salt) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
}

export async function savePin(pin) {
  const salt = Crypto.randomUUID();
  const hash = await digest(String(pin), salt);
  await SecureStore.setItemAsync(PIN_ENTRY_NAME, JSON.stringify({ salt, hash }), OPTIONS);
}

export async function verifyPin(pin) {
  const raw = await SecureStore.getItemAsync(PIN_ENTRY_NAME, OPTIONS);
  if (!raw) return false;
  const { salt, hash } = JSON.parse(raw);
  return (await digest(String(pin), salt)) === hash;
}

export async function clearPin() {
  await SecureStore.deleteItemAsync(PIN_ENTRY_NAME, OPTIONS);
}
