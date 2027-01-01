/* Stripe keeps its fee on every refund, and thieves try many cards. Changed in the dashboard. */
alter table pricing_settings
  add column refunds_per_day int not null default 3 check (refunds_per_day > 0),
  add column card_tries_per_day int not null default 10 check (card_tries_per_day > 0),
  add column hold_risky boolean not null default true;

alter table transfers
  add column card_tries int not null default 0,
  add column card_fails int not null default 0, /* counted by Stripe's notices */
  add column approved_at timestamptz; /* an admin looked at it and chose to send it */
