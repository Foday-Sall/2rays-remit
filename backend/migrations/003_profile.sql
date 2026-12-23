-- Legal name and birth date, asked once after sign-in.
create table user_profiles (
  user_id text primary key,
  first_name varchar(60) not null,
  last_name varchar(60) not null,
  birth_date date not null,
  created_at timestamptz not null default now()
);
