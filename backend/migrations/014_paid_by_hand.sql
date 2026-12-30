-- How a customer paid the admin directly for a hand-made payout. Zelle tells our server nothing, so the admin types it in.
alter table admin_payouts
  add column paid_by varchar(20),
  add column received_cents bigint,
  add column sender_name varchar(100),
  add column payment_ref varchar(80);
-- One Zelle payment pays out once. A payout that failed frees its number, so it can be tried again.
create unique index admin_payouts_payment on admin_payouts (paid_by, lower(payment_ref)) where payment_ref is not null and status not in ('failed', 'reversed');
create unique index admin_payouts_payout on admin_payouts (payout_id) where payout_id is not null;
