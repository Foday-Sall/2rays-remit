create table code_sends (
  who varchar(64) not null, /* a hash of the email or number */
  code boolean not null default true, /* false for an alert email */
  sent_at timestamptz not null default now()
);
create index code_sends_who on code_sends (who, sent_at);
create index code_sends_sent on code_sends (sent_at);

alter table pricing_settings
  add column codes_per_address int not null default 3,
  add column codes_per_hour int not null default 200;
