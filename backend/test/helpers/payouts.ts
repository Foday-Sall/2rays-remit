import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { waychitClient } from "../../src/clients/waychit.ts";
import { migrate } from "../../src/db/migrate.ts";
import { findTransfer } from "../../src/repositories/transfers.ts";
import { payoutService } from "../../src/services/payouts/payout.ts";

export const url = process.env.TEST_DATABASE_URL;
export const notFound: [number, unknown] = [404, { success: false }];
export const paidRight = (id: string) => ({ status: "succeeded", amountCents: 5315, currency: "usd", transferId: id, feeCents: 184, live: true, refundedCents: 0, disputed: false });

// The real payout code with a pretend Waychit: a test sets now.answer to what Waychit says.
export function payouts(schema: string) {
  const pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
  const quiet = { warn() {}, error() {} } as unknown as Console;
  const refund = vi.fn(async () => {});
  const check = vi.fn();
  const said: string[] = [];
  const service = payoutService(pool, { refund, check, closeUnpaid: async () => "canceled" } as any, waychitClient("https://waychit.test", "k"), quiet, (text) => said.push(text));
  const now = {} as { answer: (method: string, path: string, body?: any) => [number, unknown] };

  const add = async (status: string, payoutId: string | null = null, live = true) => {
    const id = randomUUID();
    await pool.query(
      `insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number, stripe_payment_intent_id, payout_id, live, updated_at)
       values ($1::uuid, 'u1', $2, 5000, 315, 5315, 3600, 72, 'wave', '+220877001234', $1::text, $3, $4, now() - interval '5 minutes')`, [id, status, payoutId, live]);
    return (await findTransfer(pool, id))!;
  };
  const statusOf = async (id: string) => (await findTransfer(pool, id))!.status;
  const runPasses = async (n: number) => {
    for (let i = 0; i < n; i++) {
      await pool.query("update transfers set updated_at = now() - interval '5 minutes', held_until = held_until - interval '5 minutes'");
      await service.retryStuck();
    }
  };

  beforeAll(async () => {
    await pool.query(`drop schema if exists ${schema} cascade; create schema ${schema}`);
    await migrate(pool);
  });
  afterAll(() => pool.end());
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(async () => {
    refund.mockReset().mockResolvedValue(undefined);
    check.mockReset().mockImplementation(async (id: string) => paidRight(id));
    said.length = 0;
    await pool.query("delete from transfers");
    vi.stubGlobal("fetch", async (u: string, init: RequestInit = {}) => {
      const [status, body] = now.answer(init.method ?? "GET", u.replace("https://waychit.test", ""), init.body && JSON.parse(String(init.body)));
      return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
    });
  });

  return { pool, refund, check, said, service, now, add, statusOf, runPasses };
}
