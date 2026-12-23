-- One row of prices the client edits (admin page or Telegram bot later).
create table pricing_settings (
    id              integer primary key,
    rate            numeric(12, 4) not null,
    profit_pct      numeric(8, 5)  not null,
    payout_pct      numeric(8, 5)  not null,
    stripe_pct      numeric(8, 5)  not null,
    stripe_flat_usd numeric(8, 2)  not null,
    min_usd         numeric(10, 2) not null,
    max_usd         numeric(10, 2) not null,
    updated_at      timestamptz not null default now(),
    updated_by      varchar(100)
);

insert into pricing_settings (id, rate, profit_pct, payout_pct, stripe_pct, stripe_flat_usd, min_usd, max_usd, updated_by)
values (1, 72.0, 0.01, 0.016, 0.029, 0.30, 5.00, 1000.00, 'seed');

create table transfers (
    id                       uuid primary key,
    user_id                  text not null,
    status                   varchar(20) not null,
    send_cents               bigint not null,
    fee_cents                bigint not null,
    total_cents              bigint not null,
    receive_gmd              bigint not null,
    rate                     numeric(12, 4) not null,
    channel                  varchar(20) not null,
    phone_number             varchar(20),
    account_number           varchar(40),
    recipient_name           varchar(100),
    stripe_payment_intent_id varchar(100) unique,
    payout_id                varchar(100) unique,
    created_at               timestamptz not null default now(),
    updated_at               timestamptz not null default now()
);

create index transfers_status_updated on transfers (status, updated_at);
create index transfers_user on transfers (user_id, created_at desc);
