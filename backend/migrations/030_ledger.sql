/* Where the customers' dollars are, in two or more lines that always add up to zero.
   Written by a trigger from the transfer's status, so no code path can move money without it. */
create table ledger_entries (
  id bigint generated always as identity primary key,
  transfer_id uuid not null references transfers (id) on delete cascade,
  status varchar(20) not null,
  account varchar(20) not null check (account in ('stripe', 'owed', 'fees', 'paid_out')),
  amount_cents bigint not null check (amount_cents <> 0), /* plus is money we hold, minus is what it is for */
  created_at timestamptz not null default now()
);
create index ledger_entries_transfer on ledger_entries (transfer_id);

/* What the lines of one transfer must add up to in each status. */
create function ledger_should_be(t transfers) returns table (account text, amount_cents bigint) language sql immutable as $$
  select v.account, v.amount::bigint from (values
    ('stripe', t.total_cents), ('fees', -t.fee_cents), (case when t.status = 'DELIVERED' then 'paid_out' else 'owed' end, -t.send_cents)) v (account, amount)
  where t.status in ('PAID', 'PAYOUT_PENDING', 'PAYOUT_FAILED', 'DELIVERED')
$$;

/* Runs as the owner: the API's login can read the ledger but never write in it. */
create function write_ledger() returns trigger language plpgsql security definer set search_path from current as $$
begin
  insert into ledger_entries (transfer_id, status, account, amount_cents)
  select new.id, new.status, x.account, sum(x.amount_cents) from (
    select s.account, s.amount_cents from ledger_should_be(new) s
    union all select e.account, -e.amount_cents from ledger_entries e where e.transfer_id = new.id) x
  group by x.account having sum(x.amount_cents) <> 0;
  return null;
end $$;
create trigger transfers_ledger_new after insert on transfers for each row execute function write_ledger();
create trigger transfers_ledger after update of status on transfers for each row when (new.status <> old.status) execute function write_ledger();

insert into ledger_entries (transfer_id, status, account, amount_cents, created_at)
select t.id, t.status, s.account, s.amount_cents, t.updated_at from transfers t cross join lateral ledger_should_be(t) s where s.amount_cents <> 0;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'tworays_app') then
    revoke insert, update, delete on ledger_entries from tworays_app;
  end if;
end $$;
