// Map a Coinbase CDP user object onto our local auth state.
export function authFromUser(method, user, extra = {}) {
  const evm =
    user?.evmAccounts?.[0] ||
    user?.evmSmartAccounts?.[0] ||
    user?.evmAccountObjects?.[0]?.address ||
    user?.evmSmartAccountObjects?.[0]?.address ||
    null;
  return {
    method, // 'sms' | 'email' | 'google'
    userId: user?.userId || null,
    evmAddress: evm,
    phone: extra.phone || null,
    email: extra.email || null,
    name: extra.name || null,
    at: new Date().toISOString(),
  };
}
