import { createAuthClient } from 'better-auth/react';
import { expoClient } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from './config';

export const authClient = createAuthClient({
  baseURL: API_URL || 'http://localhost',
  plugins: [expoClient({ scheme: 'com.tworays.remit', storagePrefix: 'tworays', storage: SecureStore })],
});
