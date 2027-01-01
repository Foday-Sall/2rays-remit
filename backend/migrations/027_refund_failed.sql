-- When the customer's bank sent a refund back, days after Stripe said it was done.
alter table transfers add column refund_failed_at timestamptz;
