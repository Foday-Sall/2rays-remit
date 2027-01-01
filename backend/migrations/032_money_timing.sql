/* Limits count from when money was paid, not from when the transfer was started. */
alter table transfers add column paid_at timestamptz;
update transfers set paid_at = created_at where status not in ('CREATED', 'EXPIRED');

/* Set while an admin pays this one from their own wallet, so nothing else sends or refunds it. */
alter table transfers add column by_hand_at timestamptz;
