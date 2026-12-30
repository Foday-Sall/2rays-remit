/* The photos are encrypted with KYC_KEY. */
create table kyc_submissions (
  user_id text primary key,
  doc_type varchar(20) not null,
  status varchar(10) not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason varchar(200),
  id_image bytea not null,
  selfie bytea not null,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by varchar(200)
);
create index kyc_status on kyc_submissions (status, submitted_at);

create table blocked_users (
  user_id text primary key,
  blocked_by varchar(200) not null,
  blocked_at timestamptz not null default now()
);

create table admin_payouts (
  id uuid primary key,
  channel varchar(20) not null,
  phone_number varchar(20),
  account_number varchar(40),
  recipient_name varchar(100),
  amount_gmd bigint not null,
  note varchar(200),
  status varchar(20) not null,
  payout_id varchar(100),
  error varchar(300),
  created_by varchar(200) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table admin_audit (
  id bigint generated always as identity primary key,
  admin_email varchar(200) not null,
  action varchar(40) not null,
  target varchar(120),
  detail varchar(300),
  created_at timestamptz not null default now()
);
