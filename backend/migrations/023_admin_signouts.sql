-- When each admin last signed out. Older Cloudflare passes are refused.
create table admin_signouts (
  email text primary key,
  signed_out_at timestamptz not null default now()
);
