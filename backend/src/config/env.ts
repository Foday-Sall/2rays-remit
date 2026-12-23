// Secrets come only from the server's environment, never from the repo or the app.
export const env = (name: string, fallback = "") => process.env[name] ?? fallback;
export const requireEnv = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};
