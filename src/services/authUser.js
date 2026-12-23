// Build the local auth record for a signed-in user.
// Works with real wallet providers (pass their user object) and with the
// demo sign-in flows (user = null) — every field degrades gracefully.
export function authFromUser(method, user, extra = {}) {
  const evm =
    user?.evmAccounts?.[0] ||
    user?.evmSmartAccounts?.[0] ||
    user?.evmAccountObjects?.[0]?.address ||
    user?.evmSmartAccountObjects?.[0]?.address ||
    null;
  return {
    method, // 'sms' | 'email' | 'google'
    userId: user?.userId || `demo-${method}-${Date.now().toString(36)}`,
    evmAddress: evm,
    phone: extra.phone || null,
    email: extra.email || null,
    name: extra.name || null,
    at: new Date().toISOString(),
  };
}
