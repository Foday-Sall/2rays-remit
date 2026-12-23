-- The app sends one key per send attempt; a repeated key returns the transfer it already made.
alter table transfers add column client_key varchar(64);
create unique index transfers_user_client_key on transfers (user_id, client_key) where client_key is not null;
