// Sign-in screens are under /login, the rest under /app.
import { getPathFromState } from '@react-navigation/native';
import screens from './paths.json';

export default {
  prefixes: [],
  config: { screens },
  // A phone number or a PIN must never show in the address bar.
  getPathFromState: (state, config) => getPathFromState(state, config).split('?')[0],
  // A typed or refreshed address always starts at the beginning, so it cannot skip sign-in or the PIN.
  getStateFromPath: () => undefined,
};
