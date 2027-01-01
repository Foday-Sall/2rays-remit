import { describe, expect, test } from "vitest";
import { handleCommand, parseCommand } from "../../src/services/telegram/commands.ts";

function fakePool() {
  const row: Record<string, string> = { rate: "72", profit_pct: "0.01", payout_pct: "0.016", stripe_pct: "0.029", stripe_flat_usd: "0.3", min_usd: "5", max_usd: "1000", updated_at: new Date(0) as never };
  const admins = new Set<string>();
  const writes: { sql: string; params: unknown[] }[] = [], recorded: unknown[][] = [];
  const pool = {
    query: async (sql: string, params: unknown[] = []) => {
      if (sql.includes("telegram_admins")) {
        if (sql.startsWith("insert")) admins.add(String(params[0]));
        if (sql.startsWith("delete")) return { rows: [], rowCount: admins.delete(String(params[0])) ? 1 : 0 };
        if (sql.startsWith("select 1")) return { rows: admins.has(String(params[0])) ? [{}] : [] };
        return { rows: [...admins].map((chat_id) => ({ chat_id })) };
      }
      if (sql.includes("admin_audit")) { recorded.push(params.slice(0, 3)); return { rows: [] }; }
      if (sql.startsWith("update")) { writes.push({ sql, params }); for (const [, col, n] of sql.matchAll(/(\w+) = \$(\d)/g)) row[col] = String(params[Number(n) - 1]); return { rows: [] }; }
      return { rows: [row] };
    },
  };
  return { pool: pool as never, writes, admins, recorded };
}
const owner = { chatId: "1", ownerChatId: "1", fromName: "foday", text: "" };
const say = (text: string, chatId = "1") => ({ ...owner, text, chatId });

describe("parseCommand", () => {
  test("reads the command, ignores the bot name, keeps the argument", () => {
    expect(parseCommand("/Rate@TwoRaysBot 72.5")).toEqual({ name: "/rate", arg: "72.5" });
    expect(parseCommand("/status")).toEqual({ name: "/status", arg: "" });
  });
});

describe("rate and fee", () => {
  test("/rate sets the rate and reports it", async () => {
    const { pool, writes } = fakePool();
    expect(await handleCommand(pool, say("/rate 70"))).toContain("now 70");
    expect(writes[0].params).toEqual([70, "telegram:foday"]);
  });

  test("/fee 0 is allowed, and /fee is stored as a fraction", async () => {
    const { pool, writes } = fakePool();
    await handleCommand(pool, say("/fee 0"));
    expect(writes[0].params[0]).toBe(0);
    await handleCommand(pool, say("/fee 1.5"));
    expect(writes[1].params[0] as number).toBeCloseTo(0.015);
  });

  test("each change is written down for the dashboard, a refused one is not", async () => {
    const { pool, recorded } = fakePool();
    for (const text of ["/rate 70", "/rate 720", "/admin add 55", "/admin remove 99", "/status"]) await handleCommand(pool, say(text));
    expect(recorded).toEqual([["foday on Telegram", "rates", "pricing"], ["foday on Telegram", "telegram-add", "55"]]);
  });

  test("values outside the range change nothing", async () => {
    const { pool, writes } = fakePool();
    for (const text of ["/rate 720", "/rate 0", "/rate", "/rate abc", "/fee 15", "/fee -1", "/stripe 2.9", "/stripe 29 0.3", "/payout 16", "/limits 5"]) {
      expect(await handleCommand(pool, say(text))).toMatch(/^Give a number/);
    }
    expect(writes).toHaveLength(0);
  });
});

describe("costs and limits", () => {
  test("Stripe's charge, Waychit's charge and the limits can be changed", async () => {
    const { pool, writes } = fakePool();
    expect(await handleCommand(pool, say("/stripe 4.4% $0.30"))).toContain("Stripe cost: 4.40% + $0.30");
    expect(await handleCommand(pool, say("/payout 2"))).toContain("Waychit cost: 2.00%");
    expect(await handleCommand(pool, say("/limits 10 500"))).toContain("Limits: $10 to $500");
    expect(await handleCommand(pool, say("/limits 500 10"))).toMatch(/must be below/);
    expect(writes).toHaveLength(3);
  });
  test("the example uses the new cost", async () => {
    const { pool } = fakePool();
    expect(await handleCommand(pool, say("/status"))).toContain("send $100, customer pays $105.98, family gets D 7200");
  });
});

describe("admins", () => {
  test("the owner adds a chat, and that chat can then change the fee", async () => {
    const { pool, writes, admins } = fakePool();
    expect(await handleCommand(pool, say("/admin add 555"))).toContain("Added chat 555");
    expect(admins.has("555")).toBe(true);
    await handleCommand(pool, say("/fee 2", "555"));
    expect(writes).toHaveLength(1);
  });

  test("only the owner can add or remove, and the owner can't be removed", async () => {
    const { pool, admins } = fakePool();
    admins.add("555");
    expect(await handleCommand(pool, say("/admin add 999", "555"))).toMatch(/Only the owner/);
    expect(await handleCommand(pool, say("/admin remove 1"))).toMatch(/can't be removed/);
    expect(await handleCommand(pool, say("/admin remove 555"))).toContain("Removed chat 555");
    expect(admins.has("555")).toBe(false);
  });

  test("/admins lists the owner and added chats", async () => {
    const { pool } = fakePool();
    await handleCommand(pool, say("/admin add 555"));
    expect(await handleCommand(pool, say("/admins"))).toBe("Allowed chats:\n1\n555");
  });
});

test("status and unknown text", async () => {
  const { pool } = fakePool();
  expect(await handleCommand(pool, say("/status"))).toContain("Fee: 1.00%");
  expect(await handleCommand(pool, say("hello"))).toContain("/rate 72");
});
