import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { BadRequest } from "../../errors.ts";
import { audit } from "../../repositories/adminAudit.ts";
import { afterMatching, idRange, like, MANY, PAGE, PEOPLE, RECIPIENT, UUID } from "../../repositories/adminSearch.ts";
import { approve } from "../../repositories/misuse.ts";
import { findTransfer, isByHand, isDisputed, setByHand, type Transfer } from "../../repositories/transfers.ts";
import { parseBody } from "../../validation/parseBody.ts";
import { reasonInput, referenceInput } from "../../validation/schemas.ts";

export function transferRoutes({ pool, payouts }: Deps) {
  const router = Router();

  const paid = async (id: string): Promise<Transfer> => {
    const t = await findTransfer(pool, id);
    if (!t || t.status !== "PAID") throw new BadRequest("Only a paid transfer that has not been sent can be changed.");
    if (await isDisputed(pool, id)) throw new BadRequest("The customer disputed this payment with their bank. Nothing can be sent or refunded until the bank decides.");
    return t;
  };

  const notByHand = async (id: string) => {
    if (await isByHand(pool, id)) throw new BadRequest("You are sending this one yourself. Give it back first.");
  };

  router.get("/transfers", async (req, res) => {
    const status = String(req.query.status ?? "");
    const text = String(req.query.q ?? "").trim(), pattern = like(text);
    // A few matching customers are looked up by id. For a very common name, reading the newest transfers is faster.
    const people = text ? (await pool.query(`${PEOPLE} limit ${MANY}`, [pattern])).rows.map((r) => r.id) : [];
    const { rows } = await pool.query(
      `select t.id, t.status, t.total_cents, t.fee_cents, t.receive_gmd, t.rate, t.channel, t.bank_name, t.phone_number, t.account_number,
              t.recipient_name, t.payout_id, t.payout_error, t.refund_failed_at, t.by_hand_at, t.created_at, u.email, p.first_name || ' ' || p.last_name as sender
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

  router.post("/transfers/:id/send", async (req, res) => {
    const t = await paid(req.params.id);
    await notByHand(t.id);
    await audit(pool, res, "send", t.id);
    await approve(pool, t.id);
    if (!(await payouts.send(t))) throw new BadRequest("This transfer is being sent right now. Look again in a minute.");
    res.json({ status: (await findTransfer(pool, t.id))!.status });
  });

  router.post("/transfers/:id/by-hand", async (req, res) => {
    const t = await paid(req.params.id);
    await payouts.claimByHand(t);
    await audit(pool, res, "by-hand", t.id);
    res.json({ status: "PAID" });
  });

  router.post("/transfers/:id/automatic", async (req, res) => {
    const t = await paid(req.params.id);
    await setByHand(pool, t.id, false);
    await audit(pool, res, "automatic", t.id);
    res.json({ status: "PAID" });
  });

  router.post("/transfers/:id/sent-by-hand", async (req, res) => {
    const { reference } = parseBody(referenceInput, req.body ?? {});
    const t = await paid(req.params.id);
    await payouts.sentByHand(t, reference);
    await audit(pool, res, "sent-by-hand", t.id, reference);
    res.json({ status: "DELIVERED" });
  });

  router.post("/transfers/:id/refund", async (req, res) => {
    const { reason } = parseBody(reasonInput, req.body ?? {});
    const t = await paid(req.params.id);
    await notByHand(t.id);
    await audit(pool, res, "refund", t.id, reason);
    await payouts.refundByHand(t);
    res.json({ status: (await findTransfer(pool, t.id))!.status });
  });

  return router;
}
