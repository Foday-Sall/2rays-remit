// Global test setup: use the official AsyncStorage in-memory mock.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@stripe/stripe-react-native', () => require('@stripe/stripe-react-native/jest/mock.js'));
jest.mock('@react-native-google-signin/google-signin', () => ({ GoogleSignin: { configure: jest.fn(), signOut: jest.fn(async () => null) } }));
jest.mock('expo-network', () => ({ useNetworkState: () => ({ isConnected: true, isInternetReachable: true }) }));

// Better Auth ships ESM only; tests don't talk to the server, so a stub is enough.
jest.mock('./src/services/authClient', () => ({
  authClient: { signOut: jest.fn(() => Promise.resolve()), getCookie: jest.fn(() => ''), signIn: { social: jest.fn() } },
}));
