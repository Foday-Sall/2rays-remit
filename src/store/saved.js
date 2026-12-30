import AsyncStorage from '@react-native-async-storage/async-storage';
import { savePin } from '../services/pin/pinVault';
import { emptyState } from './reducer';

const KEY = 'tworays_state_v4';

export async function readSaved() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      // Older versions kept the PIN as plain text here.
      let pinSet = !!saved.pinSet;
      let legacy = saved.pin;
      if (legacy) {
        try {
          await savePin(String(legacy));
          pinSet = true;
          legacy = undefined;
        } catch (e) { /* keep the old value, so nobody is locked out */ }
      }
      const { pin: _drop, ...rest } = saved;
      // Older versions saved sample transfers here. Real ones have the server's id.
      rest.txs = (rest.txs || []).filter((tx) => tx.transferId);
      return { ...emptyState, ...rest, pinSet, ...(legacy ? { pin: legacy } : {}), hydrated: true };
    }
  } catch (e) { /* start fresh */ }
  return { ...emptyState };
}

export function save(state) {
  const { hydrated: _, ...persist } = state;
  AsyncStorage.setItem(KEY, JSON.stringify(persist)).catch(() => {});
}
