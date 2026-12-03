// Entry point — Coinbase Embedded Wallets crypto polyfills MUST be
// installed before any app code (and before CDP SDK) is imported.
// Order matters: structuredClone + WebCrypto + getRandomValues.
import structuredClone from '@ungap/structured-clone';
import { install } from 'react-native-quick-crypto';
import 'react-native-get-random-values';

if (!('structuredClone' in globalThis)) {
  globalThis.structuredClone = structuredClone;
}
install();

import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);
