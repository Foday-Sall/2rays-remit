// Which phone this is: a secret made once and kept here, and the model name its owner will know.
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const KEY = 'tworays_device_id';
let saved;

export function deviceName() {
  if (Platform.OS === 'ios') return Platform.isPad ? 'iPad' : 'iPhone';
  const { Brand = '', Model = '' } = Platform.constants || {};
  if (!Model) return 'Android phone';
  const brand = Brand.charAt(0).toUpperCase() + Brand.slice(1);
  return Model.toLowerCase().startsWith(Brand.toLowerCase()) ? Model : `${brand} ${Model}`;
}

export function deviceHeaders() {
  saved ??= (async () => {
    let id = await SecureStore.getItemAsync(KEY);
    if (!id) {
      id = Crypto.randomUUID();
      await SecureStore.setItemAsync(KEY, id);
    }
    return { 'x-device-id': id, 'x-device-name': deviceName() };
  })().catch(() => { saved = undefined; return {}; });
  return saved;
}
