alter table transfers add constraint transfers_total check (total_cents = send_cents + fee_cents) not valid;

/* After a transfer is made, its amounts, its owner and where it goes never change. */
create function keep_transfer() returns trigger language plpgsql as $$
begin
  if (new.user_id, new.send_cents, new.fee_cents, new.total_cents, new.receive_gmd, new.rate, new.channel)
       is distinct from (old.user_id, old.send_cents, old.fee_cents, old.total_cents, old.receive_gmd, old.rate, old.channel)
     or (new.phone_number, new.account_number, new.bank_name) is distinct from (old.phone_number, old.account_number, old.bank_name)
     or (old.stripe_payment_intent_id is not null and new.stripe_payment_intent_id is distinct from old.stripe_payment_intent_id) then
    raise exception 'A transfer cannot be changed after it is made';
  end if;
  return null;
end $$;
create trigger transfers_keep after update of user_id, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number, account_number, bank_name, stripe_payment_intent_id
  on transfers for each row execute function keep_transfer();

/* Set once an admin was told that Stripe gave the money back after it was already sent. */
alter table transfers add column refunded_after_at timestamptz;

/* A ban now also stops sending, for people who are already banned too. */
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = current_schema() and table_name = 'user' and column_name = 'banned') then
    insert into blocked_users (user_id, blocked_by, reason) select id, 'ban', left("banReason", 200) from "user" where banned on conflict do nothing;
  end if;
end $$;
