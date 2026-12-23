-- Unpaid transfers are closed after an hour (EXPIRED). Stripe closes the payment, so the history names it as the source.
create or replace function log_transfer_event() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.payout_tries > old.payout_tries then
    insert into transfer_events (transfer_id, source, event, detail)
    values (new.id, 'waychit', 'TRY_FAILED', 'Try ' || new.payout_tries || ': ' || left(coalesce(new.payout_error, ''), 280));
  end if;
  if tg_op = 'INSERT' or new.status <> old.status then
    insert into transfer_events (transfer_id, source, event, detail)
    values (new.id,
            case when new.status = 'CREATED' then 'app' when new.status in ('PAID', 'REFUNDED', 'EXPIRED') then 'stripe' else 'waychit' end,
            new.status,
            case when new.status in ('PAID', 'REFUNDED', 'EXPIRED') then new.stripe_payment_intent_id else new.payout_id end);
  end if;
  return null;
end $$;
