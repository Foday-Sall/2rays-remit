-- Which bank an account number belongs to. Waychit has no field for it, so it travels in the payout's metadata.
alter table transfers add column bank_name varchar(60);
