-- The history of every transfer. A trigger writes it, so no code path can change a transfer without leaving a row.
alter table transfers add column payout_error varchar(300);

create table transfer_events (
    id          bigint generated always as identity primary key,
    transfer_id uuid not null references transfers (id) on delete cascade,
    source      varchar(10) not null, -- app, stripe or waychit
    event       varchar(20) not null,
    detail      varchar(300),
    created_at  timestamptz not null default clock_timestamp()
);
create index transfer_events_transfer on transfer_events (transfer_id, id);

create function log_transfer_event() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.payout_tries > old.payout_tries then
    insert into transfer_events (transfer_id, source, event, detail)
    values (new.id, 'waychit', 'TRY_FAILED', 'Try ' || new.payout_tries || ': ' || left(coalesce(new.payout_error, ''), 280));
  end if;
  if tg_op = 'INSERT' or new.status <> old.status then
    insert into transfer_events (transfer_id, source, event, detail)
    values (new.id,
            case when new.status = 'CREATED' then 'app' when new.status in ('PAID', 'REFUNDED') then 'stripe' else 'waychit' end,
            new.status,
            case when new.status in ('PAID', 'REFUNDED') then new.stripe_payment_intent_id else new.payout_id end);
  end if;
  return null;
end $$;

create trigger transfers_log after insert or update on transfers for each row execute function log_transfer_event();
