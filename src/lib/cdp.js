// Shared Coinbase CDP (Embedded Wallets) configuration.
//
// Real SMS OTP / Email OTP / Google sign-in activate when a CDP Project ID
// is present (from .env, e.g. EXPO_PUBLIC_CDP_PROJECT_ID=xxxxxxxx, or the
// EXPO_PUBLIC_CDP_PROJECT_ID GitHub Actions secret when building the APK).
// Without it the app falls back to the local demo verification code so the
// APK always works end to end while the backend is still in demo mode.

export const CDP_PROJECT_ID = process.env.EXPO_PUBLIC_CDP_PROJECT_ID || '';

export const CDP_ENABLED = typeof CDP_PROJECT_ID === 'string' && CDP_PROJECT_ID.trim().length > 0;

export const CDP_CONFIG = {
  projectId: CDP_PROJECT_ID.trim(),
  // Create an EVM smart account automatically for each new user.
  ethereum: { createOnLogin: 'smart' },
  // Google (and other social) OAuth redirect back into the app.
  nativeOAuthCallback: 'tworays-remit://oauth-callback',
  disableAnalytics: true,
};
