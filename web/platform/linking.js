// Web only: every screen has its own address. Sign-in screens are under /login, the rest under /app.
import { getPathFromState } from '@react-navigation/native';
import screens from './paths.json';

export default {
  prefixes: [],
  config: { screens },
  // Screen details (a phone number, a PIN being confirmed) must never show in the address bar or history.
  getPathFromState: (state, config) => getPathFromState(state, config).split('?')[0],
  // A typed or refreshed address always starts at the beginning, so it cannot skip sign-in or the PIN.
  getStateFromPath: () => undefined,
};
