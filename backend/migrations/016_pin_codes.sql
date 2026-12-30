-- The emailed code that lets someone choose a new PIN. One per account, kept hashed.
create table pin_codes (
  user_id text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  tries int not null default 0,
  sent_at timestamptz not null default now(),
  window_start timestamptz not null default now(),
  sends int not null default 1
);
