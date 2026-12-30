create table user_devices (
  user_id text not null,
  device_id text not null,            /* a secret only that device knows */
  ref uuid not null default gen_random_uuid(), /* the id the app may show */
  name text not null,
  approved boolean not null default true,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (user_id, device_id)
);
create table device_locks (
  user_id text primary key,
  device_id text not null,
  locked_at timestamptz not null default now()
);
