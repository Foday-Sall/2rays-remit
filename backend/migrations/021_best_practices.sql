/* The database itself refuses a wrong status or amount. Rows from before are left as they are. */
alter table transfers
  add constraint transfers_status check (status in ('CREATED', 'PAID', 'PAYOUT_PENDING', 'PAYOUT_FAILED', 'DELIVERED', 'REFUNDED', 'EXPIRED')) not valid,
  add constraint transfers_amounts check (send_cents > 0 and fee_cents >= 0 and total_cents >= send_cents and receive_gmd > 0 and rate > 0) not valid;
alter table admin_payouts add constraint admin_payouts_amount check (amount_gmd > 0) not valid;

/* Payouts by hand that are not over yet, read every 2 minutes. */
create index admin_payouts_open on admin_payouts (updated_at) where status not in ('succeeded', 'failed', 'reversed');

/* Better Auth makes these two tables, so its setup must run before this. */
do $$ begin
  if to_regclass('"session"') is not null then
    create index if not exists session_expires on "session" ("expiresAt");
  end if;
end $$;
do $$ begin
  create index user_profiles_search on user_profiles using gin ((first_name || ' ' || last_name) public.gin_trgm_ops);
  if to_regclass('"user"') is not null then
    create index user_search on "user" using gin (email public.gin_trgm_ops);
  end if;
exception when others then
  raise notice 'Customer search works without its index, only slower: %', sqlerrm;
end $$;
