import { createAuthClient } from 'better-auth/react';
import { API_URL } from '../../../src/services/config';

export const authClient = createAuthClient({
  baseURL: API_URL || window.location.origin,
  fetchOptions: { credentials: 'include' },
});
