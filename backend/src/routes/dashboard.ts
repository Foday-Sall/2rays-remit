import { Router, type Response } from "express";
import type { Deps } from "../deps.ts";
import { BadRequest } from "../errors.ts";
import { dashboardInsights } from "./dashboardInsights.ts";
import { dashboardPayments } from "./dashboardPayments.ts";
import { requireAdmin } from "../middleware/requireAdmin.ts";
import { PayoutError } from "../clients/waychit.ts";
import { currentPricing } from "../repositories/pricing.ts";
import { setPricing } from "../repositories/pricingControl.ts";
import { currentRules, setCustomerLimits } from "../repositories/limits.ts";
import { findTransfer, isDisputed, type Transfer } from "../repositories/transfers.ts";
import { kycMessages } from "../services/emails.ts";
import { checkRecipient } from "../services/recipient.ts";
import { imageType } from "../services/vault.ts";
import { parseBody } from "../validation/parseBody.ts";
import { customerLimitsInput, payoutInput, pricingInput, reasonInput, referenceInput } from "../validation/schemas.ts";

const PAGE = 50;
const like = (q: unknown) => `%${String(q ?? "").trim().slice(0, 60).replace(/[\\%_]/g, "\\$&")}%`;
// A page starts after the last row of the one before, so page 1,000 is as fast as page 1.
const after = (id: unknown) => String(id ?? "").slice(0, 100) || null;
const afterMatching = (id: unknown, shape: RegExp) => (shape.test(String(id)) ? String(id) : null);
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// Written like the user_search and user_profiles_search indexes, or a search reads every customer.
const PEOPLE = `select id from "user" where email ilike $1 union select user_id from user_profiles where (first_name || ' ' || last_name) ilike $1`;
const MANY = 1000;
// Must stay the same as the transfers_search index, or a search reads every transfer.
const RECIPIENT = "(coalesce(t.phone_number, '') || ' ' || coalesce(t.account_number, '') || ' ' || coalesce(t.recipient_name, ''))";

// A receipt number like 2R-1A2B3C4D is the start of the transfer's id.
function idRange(text: string): [string | null, string | null] {
  const found = /^(?:2r-([0-9a-f]{1,8})|([0-9a-f]{8})(?:-[0-9a-f-]*)?)$/i.exec(text);
  const start = (found?.[1] ?? found?.[2])?.toLowerCase();
  return start ? [`${start.padEnd(8, "0")}-0000-0000-0000-000000000000`, `${start.padEnd(8, "f")}-ffff-ffff-ffff-ffffffffffff`] : [null, null];
}

const SETTINGS: Record<string, string> = {
  rate: "Rate", profitPct: "Our fee", payoutPct: "Waychit cost", stripePct: "Stripe percent", stripeFlatUsd: "Stripe fixed fee",
  minUsd: "Smallest amount", maxUsd: "Largest amount", dailyUsd: "Daily limit", monthlyUsd: "Monthly limit",
  maxPayoutGmd: "Largest payout by hand", blockOnDispute: "Block on a dispute",
  codesPerAddress: "Codes per email or number", codesPerHour: "Codes in one hour",
};
const shown = (key: string, value: unknown) => (key.endsWith("Pct") ? `${+(Number(value) * 100).toFixed(3)}%` : String(value));
const changesOf = (before: Record<string, unknown>, after: Record<string, unknown>) =>
  Object.keys(SETTINGS).filter((k) => before[k] !== after[k]).map((k) => `${SETTINGS[k]} ${shown(k, before[k])} to ${shown(k, after[k])}`).join(", ");

// Changes that can move money are also sent to Telegram, so a stolen login is noticed.
export function dashboardRoutes(deps: Deps) {
  const { pool, payouts, waychit, vault, notify = () => {}, tell = () => {} } = deps;
  const router = Router();
  router.use("/admin/api", requireAdmin(deps));
  router.use("/admin/api/payments", dashboardPayments(deps));
  router.use("/admin/api", dashboardInsights(deps));

  const audit = (res: Response, action: string, target: string, detail = "") =>
    pool.query("insert into admin_audit (admin_email, action, target, detail) values ($1, $2, $3, left($4, 300))", [res.locals.admin, action, target.slice(0, 120), detail]);

  const paid = async (id: string): Promise<Transfer> => {
    const t = await findTransfer(pool, id);
    if (!t || t.status !== "PAID") throw new BadRequest("Only a paid transfer that has not been sent can be changed.");
    if (await isDisputed(pool, id)) throw new BadRequest("The customer disputed this payment with their bank. Nothing can be sent or refunded until the bank decides.");
    return t;
  };

  router.get("/admin/api/me", async (_req, res) => {
    const { rows } = await pool.query('select name from "user" where email = $1', [res.locals.admin]);
    res.json({ email: res.locals.admin, name: rows[0]?.name ?? null });
  });

  router.get("/admin/api/summary", async (_req, res) => {
    const { rows } = await pool.query(`
      select
        count(*) filter (where status = 'PAID') as waiting,
        count(*) filter (where status = 'PAYOUT_PENDING') as sending,
        count(*) filter (where status = 'PAYOUT_FAILED') as refunding,
        count(*) filter (where status = 'DELIVERED' and created_at > now() - interval '30 days') as delivered,
        coalesce(sum(total_cents) filter (where status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED') and created_at > now() - interval '30 days'), 0) as paid_cents,
        coalesce(sum(receive_gmd) filter (where status = 'DELIVERED' and created_at > now() - interval '30 days'), 0) as delivered_gmd,
        (select count(*) from "user") as customers,
        (select count(*) from blocked_users) as stopped,
        (select count(*) from customer_limits where coalesce(max_usd, daily_usd, monthly_usd) is not null) as own_limits,
        (select count(*) from kyc_submissions where status = 'pending') as ids,
        (select count(*) from disputes where status in ('needs_response', 'warning_needs_response')) as disputes
      from transfers
      where status in ('PAID', 'PAYOUT_PENDING', 'PAYOUT_FAILED') or created_at > now() - interval '30 days'`);
    res.json(Object.fromEntries(Object.entries(rows[0]).map(([k, v]) => [k, Number(v)])));
  });

  router.get("/admin/api/transfers", async (req, res) => {
    const status = String(req.query.status ?? "");
    const text = String(req.query.q ?? "").trim(), pattern = like(text);
    // A few matching customers are looked up by id. For a very common name, reading the newest transfers is faster.
    const people = text ? (await pool.query(`${PEOPLE} limit ${MANY}`, [pattern])).rows.map((r) => r.id) : [];
    const { rows } = await pool.query(
      `select t.id, t.status, t.total_cents, t.fee_cents, t.receive_gmd, t.rate, t.channel, t.bank_name, t.phone_number, t.account_number,
              t.recipient_name, t.payout_id, t.payout_error, t.created_at, u.email, p.first_name || ' ' || p.last_name as sender
       from transfers t left join "user" u on u.id = t.user_id left join user_profiles p on p.user_id = t.user_id
       where ($2 = '' and t.status not in ('CREATED', 'EXPIRED') or t.status = $2)
         and ($1 = '%%' or ${RECIPIENT} ilike $1 or t.id between $5::uuid and $6::uuid or t.user_id = any($4)
              or ${people.length < MANY ? "false" : `t.user_id in (${PEOPLE})`})
         and ($3::uuid is null or (t.created_at, t.id) < (select created_at, id from transfers where id = $3))
       order by t.created_at desc, t.id desc limit ${PAGE}`,
      [pattern, status, afterMatching(req.query.after, UUID), people, ...idRange(text)],
    );
    res.json(rows);
  });

  router.post("/admin/api/transfers/:id/send", async (req, res) => {
    const t = await paid(req.params.id);
    await audit(res, "send", t.id);
    if (!(await payouts.send(t))) throw new BadRequest("This transfer is being sent right now. Look again in a minute.");
    res.json({ status: (await findTransfer(pool, t.id))!.status });
  });

  router.post("/admin/api/transfers/:id/sent-by-hand", async (req, res) => {
    const { reference } = parseBody(referenceInput, req.body ?? {});
    const t = await paid(req.params.id);
    await payouts.sentByHand(t, reference);
    await audit(res, "sent-by-hand", t.id, reference);
    res.json({ status: "DELIVERED" });
  });

  router.post("/admin/api/transfers/:id/refund", async (req, res) => {
    const { reason } = parseBody(reasonInput, req.body ?? {});
    const t = await paid(req.params.id);
    await audit(res, "refund", t.id, reason);
    await payouts.refundByHand(t);
    res.json({ status: (await findTransfer(pool, t.id))!.status });
  });

  router.get("/admin/api/kyc", async (req, res) => {
    const status = ["pending", "approved", "rejected"].includes(String(req.query.status)) ? String(req.query.status) : "pending";
    const [way, next] = status === "pending" ? ["asc", ">"] : ["desc", "<"];
    const { rows } = await pool.query(
      `select k.user_id, k.doc_type, k.status, k.reason, k.submitted_at, k.reviewed_at, k.reviewed_by, u.email, p.first_name, p.last_name,
              to_char(p.birth_date, 'YYYY-MM-DD') as birth_date
       from kyc_submissions k left join "user" u on u.id = k.user_id left join user_profiles p on p.user_id = k.user_id
       where k.status = $1 and ($2::text is null or (k.submitted_at, k.user_id) ${next} (select submitted_at, user_id from kyc_submissions where user_id = $2))
       order by k.submitted_at ${way}, k.user_id ${way} limit ${PAGE}`,
      [status, after(req.query.after)],
    );
    res.json(rows);
  });

  router.get("/admin/api/kyc/:userId/:which", async (req, res) => {
    const column = req.params.which === "id" ? "id_image" : req.params.which === "selfie" ? "selfie" : null;
    if (!vault || !column) return void res.status(404).json({ error: "Not found." });
    const { rows } = await pool.query(`select ${column} as sealed from kyc_submissions where user_id = $1`, [req.params.userId]);
    if (!rows[0]) return void res.status(404).json({ error: "Not found." });
    const image = vault.open(rows[0].sealed, `${req.params.userId}:${req.params.which}`);
    await audit(res, "view-id", req.params.userId, req.params.which);
    res.set("Content-Type", imageType(image) ?? "application/octet-stream").send(image);
  });

  router.post("/admin/api/kyc/:userId/:decision", async (req, res) => {
    const { userId, decision } = req.params;
    if (decision !== "approve" && decision !== "reject") return void res.status(404).json({ error: "Not found." });
    const reason = decision === "reject" ? parseBody(reasonInput, req.body ?? {}).reason : null;
    const { rowCount } = await pool.query(
      "update kyc_submissions set status = $2, reason = $3, reviewed_at = now(), reviewed_by = $4 where user_id = $1 and status <> 'rejected'",
      [userId, decision === "approve" ? "approved" : "rejected", reason, res.locals.admin],
    );
    if (!rowCount) throw new BadRequest("This ID is no longer waiting.");
    await audit(res, `id-${decision}`, userId, reason ?? "");
    notify(userId, reason === null ? kycMessages.approved() : kycMessages.rejected(reason));
    res.json({ ok: true });
  });

  const ONLY: Record<string, string> = {
    ids: "exists (select 1 from kyc_submissions x where x.user_id = u.id and x.status = 'pending')",
    limits: "exists (select 1 from customer_limits x where x.user_id = u.id and coalesce(x.max_usd, x.daily_usd, x.monthly_usd) is not null)",
    stopped: "exists (select 1 from blocked_users x where x.user_id = u.id)",
  };
  router.get("/admin/api/customers", async (req, res) => {
    const only = Object.hasOwn(ONLY, String(req.query.only)) ? ONLY[String(req.query.only)] : "true";
    const { rows } = await pool.query(
      // First the page of people, then the sums for only them.
      `select c.*, k.status as kyc, b.user_id is not null as blocked, t.*, l.max_usd, l.daily_usd, l.monthly_usd
       from (select u.id, u.email, p.first_name || ' ' || p.last_name as name
             from "user" u left join user_profiles p on p.user_id = u.id
             where ($1 = '%%' or u.id in (${PEOPLE})) and ${only}
               and ($2::text is null or u.email > (select email from "user" where id = $2))
             order by u.email limit ${PAGE}) c
         left join kyc_submissions k on k.user_id = c.id left join blocked_users b on b.user_id = c.id left join customer_limits l on l.user_id = c.id
         cross join lateral (
           select count(*) as transfers, max(created_at) as last_sent, coalesce(sum(total_cents) filter (where status <> 'REFUNDED'), 0) as paid_cents,
             coalesce(sum(send_cents) filter (where status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED') and created_at > now() - interval '24 hours'), 0) as day_cents,
             coalesce(sum(send_cents) filter (where status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED') and created_at > now() - interval '30 days'), 0) as month_cents
           from transfers where user_id = c.id and status not in ('CREATED', 'EXPIRED')) t
       order by c.email`,
      [like(req.query.q), after(req.query.after)],
    );
    res.json(rows.map((r) => ({ ...r, idNeeded: !!vault })));
  });

  router.put("/admin/api/customers/:userId/limits", async (req, res) => {
    const own = parseBody(customerLimitsInput, req.body ?? {});
    const { minUsd } = await currentPricing(pool);
    if ([own.maxUsd, own.dailyUsd, own.monthlyUsd].some((v) => v !== null && v < minUsd)) throw new BadRequest(`The smallest send is $${minUsd}, so a limit cannot be lower. To stop someone, block them.`);
    if (!(await setCustomerLimits(pool, req.params.userId, own, res.locals.admin))) return void res.status(404).json({ error: "Not found." });
    await audit(res, "limits", req.params.userId, JSON.stringify(own));
    const limit = (usd: number | null) => (usd === null ? "same as everyone" : `$${usd}`);
    tell(`One customer's limits were changed by ${res.locals.admin}\nEach send: ${limit(own.maxUsd)}\n24 hours: ${limit(own.dailyUsd)}\n30 days: ${limit(own.monthlyUsd)}`);
    res.json({ ok: true });
  });

  router.post("/admin/api/customers/:userId/:action", async (req, res) => {
    const { userId, action } = req.params;
    const reason = action === "block" && req.body?.reason ? parseBody(reasonInput, req.body).reason : null;
    if (!(await pool.query('select 1 from "user" where id = $1', [userId])).rowCount) return void res.status(404).json({ error: "Not found." });
    if (action === "block") await pool.query("insert into blocked_users (user_id, blocked_by, reason) values ($1, $2, $3) on conflict do nothing", [userId, res.locals.admin, reason]);
    else if (action === "unblock") await pool.query("delete from blocked_users where user_id = $1", [userId]);
    else return void res.status(404).json({ error: "Not found." });
    await audit(res, action, userId, reason ?? "");
    tell(`A customer ${action === "block" ? "was stopped from sending" : "may send again"}, changed by ${res.locals.admin}`);
    res.json({ ok: true });
  });

  const settings = async () => ({ ...(await currentPricing(pool)), ...(await currentRules(pool)) });
  router.get("/admin/api/pricing", async (_req, res) => void res.json(await settings()));
  router.put("/admin/api/pricing", async (req, res) => {
    const b = parseBody(pricingInput, req.body ?? {});
    const values = {
      rate: b.rate, feePercent: b.feePercent / 100, payoutPercent: b.payoutPercent / 100, stripePercent: b.stripePercent / 100,
      stripeFlat: b.stripeFlat, minUsd: b.minUsd, maxUsd: b.maxUsd,
      dailyUsd: b.dailyUsd, monthlyUsd: b.monthlyUsd, maxPayoutGmd: b.maxPayoutGmd, blockOnDispute: b.blockOnDispute,
      codesPerAddress: b.codesPerAddress, codesPerHour: b.codesPerHour,
    };
    const before = await settings();
    await setPricing(pool, values, `admin:${res.locals.admin}`.slice(0, 100));
    const after = await settings();
    const changes = changesOf(before, after);
    if (changes) {
      await audit(res, "rates", "pricing", changes);
      tell(`Settings changed by ${res.locals.admin}\n${changes.replaceAll(", ", "\n")}`);
    }
    res.json(after);
  });

  router.get("/admin/api/payouts", async (_req, res) => {
    const { rows } = await pool.query(`select * from admin_payouts order by created_at desc limit ${PAGE}`);
    res.json(rows);
  });

  // The dashboard makes the id once, so pressing twice pays once.
  router.post("/admin/api/payouts", async (req, res) => {
    const b = parseBody(payoutInput, req.body ?? {});
    checkRecipient(b);
    const { maxPayoutGmd } = await currentRules(pool);
    if (b.amountGmd > maxPayoutGmd) throw new BadRequest(`One payout can be at most D ${maxPayoutGmd.toLocaleString("en-US")}.`);
    if (!waychit) throw new BadRequest("Waychit is not set up.");
    const name = /\p{L}/u.test(b.recipientName ?? "") ? b.recipientName! : null;
    await pool.query(
      `insert into admin_payouts (id, channel, phone_number, recipient_name, amount_gmd, note, status, created_by, paid_by, received_cents, sender_name, payment_ref)
       values ($1, $2, $3, $4, $5, $6, 'sending', $7, $8, $9, $10, $11) on conflict (id) do nothing`,
      [b.id, b.channel, b.phoneNumber, name, b.amountGmd, b.note || null, res.locals.admin,
        ...(b.paidBy ? [b.paidBy, Math.round(b.receivedUsd! * 100), b.senderName, b.paymentRef || null] : [null, null, null, null])],
    ).catch((e) => {
      if (e.code === "23505") throw new BadRequest("That confirmation number was already used for another payout.");
      throw e;
    });
    const { rows } = await pool.query("select * from admin_payouts where id = $1", [b.id]);
    const p = rows[0];
    if (p.channel !== b.channel || p.phone_number !== b.phoneNumber || Number(p.amount_gmd) !== b.amountGmd) {
      throw new BadRequest("This form was already used for another payout. Start a new one.");
    }
    if (p.status === "succeeded") return void res.json(p);
    // A failed one gave its confirmation number back, so another payout may be using it by now.
    if (p.status === "failed" || p.status === "reversed") throw new BadRequest("This payout failed. Start a new one.");
    await audit(res, "payout", b.id, `D ${b.amountGmd} ${b.channel} ...${b.phoneNumber.slice(-3)}${b.paidBy ? `, ${b.paidBy} $${b.receivedUsd}` : ""}`);
    // Stamped, so the retry job leaves it alone while it is being sent.
    await pool.query("update admin_payouts set updated_at = now() where id = $1", [b.id]);
    let status: string, payoutId: string | null = null, error: string | null = null;
    try {
      const made = await waychit.send({ id: b.id, channel: p.channel, phoneNumber: p.phone_number, recipientName: p.recipient_name, receiveGmd: Number(p.amount_gmd), accountNumber: null, bankName: null } as Transfer);
      [status, payoutId] = [made.status, made.id];
    } catch (e) {
      if (!(e instanceof PayoutError)) throw e;
      // A refusal is final. Anything else may or may not have gone through, and only Waychit knows.
      status = e.httpStatus && [400, 401, 403, 409].includes(e.httpStatus) ? "failed" : "unknown";
      error = e.httpStatus === 401 || e.httpStatus === 403 ? "Waychit did not accept the key." : e.reason.slice(0, 300);
    }
    const saved = await pool.query(
      "update admin_payouts set status = $2, payout_id = coalesce($3, payout_id), error = $4, updated_at = now() where id = $1 returning *",
      [b.id, status.slice(0, 20), payoutId, error],
    );
    tell(`Payout by hand from ${res.locals.admin}\nD ${b.amountGmd} to ${b.channel} ...${b.phoneNumber.slice(-3)}\nWaychit says: ${status}`);
    res.json(saved.rows[0]);
  });

  router.get("/admin/api/audit", async (req, res) => {
    const { rows } = await pool.query(
      `select a.id, a.admin_email, a.action, a.target, a.detail, a.created_at, coalesce(p.first_name || ' ' || p.last_name, u.email) as name
       from admin_audit a left join "user" u on u.id = a.target left join user_profiles p on p.user_id = u.id
       where $1::bigint is null or a.id < $1 order by a.id desc limit ${PAGE}`,
      [afterMatching(req.query.after, /^\d{1,18}$/)],
    );
    res.json(rows);
  });

  return router;
}
