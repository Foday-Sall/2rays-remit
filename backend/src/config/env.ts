export const env = (name: string, fallback = "") => process.env[name] ?? fallback;
export const requireEnv = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};
