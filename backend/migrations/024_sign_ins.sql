-- Every sign-in, so the dashboard can show who came in, when and from what.
create table sign_ins (
  id bigint generated always as identity primary key,
  user_id text not null,
  method text not null,
  ip text,
  user_agent text,
  at timestamptz not null default now()
);
create index sign_ins_person on sign_ins (user_id, id desc);
create index sign_ins_at on sign_ins (at);

/* The columns Better Auth's admin plugin reads. Its setup must run before this. */
do $$ begin
  if to_regclass('"user"') is not null then
    alter table "user" add column if not exists role text, add column if not exists banned boolean,
      add column if not exists "banReason" text, add column if not exists "banExpires" timestamptz;
    create index if not exists user_banned on "user" (id) where banned;
  end if;
  if to_regclass('"session"') is not null then
    alter table "session" add column if not exists "impersonatedBy" text;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = current_schema() and table_name = 'user' and column_name = 'createdAt') then
    create index user_joined on "user" ("createdAt" desc, id desc);
  end if;
  if exists (select 1 from information_schema.columns where table_schema = current_schema() and table_name = 'session' and column_name = 'userAgent') then
    insert into sign_ins (user_id, method, ip, user_agent, at)
      select "userId", 'unknown', "ipAddress", left("userAgent", 300), "createdAt" from "session" order by "createdAt";
  end if;
end $$;
