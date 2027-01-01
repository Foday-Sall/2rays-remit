export const env = (name: string, fallback = "") => process.env[name] ?? fallback;
export const requireEnv = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};

// Without its key the ID check is off. That is fine for test cards, never for real ones.
export function requireIdCheck(stripeKey: string, kycKey: string) {
  if (/^[sr]k_live_/.test(stripeKey) && !kycKey) throw new Error("Set KYC_KEY before taking real cards, or nobody's identity is checked.");
}
