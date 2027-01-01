/* PINs have 6 digits now. People who chose 4 are asked for a new one when they next open the app. */
alter table user_pins add column digits smallint not null default 4 check (digits in (4, 6));
