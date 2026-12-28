// The few Workers-only modules src/worker.ts uses.
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
  export function waitUntil(work: Promise<unknown>): void;
}
declare module "cloudflare:node" {
  export function httpServerHandler(options: { port: number }): { fetch: (...args: unknown[]) => Promise<Response> };
}
