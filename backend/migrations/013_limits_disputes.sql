-- Everything an admin may change lives here, next to the rate and fees.
alter table pricing_settings
  add column daily_usd numeric(10, 2) not null default 1000,
  add column monthly_usd numeric(12, 2) not null default 3000,
  add column max_payout_gmd bigint not null default 50000,
  add column block_on_dispute boolean not null default true;

-- One customer's own limits. An empty one means "the same as everyone".
create table customer_limits (
  user_id text primary key,
  max_usd numeric(10, 2),
  daily_usd numeric(10, 2),
  monthly_usd numeric(12, 2),
  updated_by varchar(200) not null,
  updated_at timestamptz not null default now()
);

-- When a payment was started: money that may be paid at any moment counts towards the limits.
alter table transfers add column paying_since timestamptz;

-- Customers who told their bank they did not make a payment, as Stripe reports it.
create table disputes (
  id varchar(100) primary key,
  payment_intent_id varchar(100),
  amount_cents bigint not null,
  currency varchar(10) not null,
  reason varchar(60) not null,
  status varchar(40) not null,
  due_by timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create index disputes_payment on disputes (payment_intent_id);
create index disputes_created on disputes (created_at desc);
