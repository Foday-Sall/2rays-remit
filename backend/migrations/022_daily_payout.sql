/* The most that can be paid by hand in 24 hours, changed in the dashboard. */
alter table pricing_settings add column daily_payout_gmd bigint not null default 200000 check (daily_payout_gmd > 0);
