-- Who may move a transfer's money right now: the payout code or an admin, never both. It ends by itself.
alter table transfers add column held_until timestamptz;
-- The dashboard lists newest first and counts the last 30 days; without these it reads the whole table.
create index transfers_created on transfers (created_at desc);
create index admin_payouts_created on admin_payouts (created_at desc);
