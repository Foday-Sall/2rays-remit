/* The dashboard lists open sessions, newest first. */
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = current_schema() and table_name = 'session' and column_name = 'createdAt') then
    create index session_opened on "session" ("createdAt" desc, id desc);
  end if;
end $$;
