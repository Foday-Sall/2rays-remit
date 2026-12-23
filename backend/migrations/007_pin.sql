-- The app PIN, so it follows the account to a new phone. Only a peppered hash is kept.
create table user_pins (
  user_id text primary key,
  salt text not null,
  pin_hash text not null,
  fails int not null default 0,
  locked_until timestamptz
);
