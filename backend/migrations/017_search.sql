do $$ begin
  create extension if not exists pg_trgm with schema public;
  create index transfers_search on transfers using gin ((coalesce(phone_number, '') || ' ' || coalesce(account_number, '') || ' ' || coalesce(recipient_name, '')) public.gin_trgm_ops);
exception when others then
  raise notice 'Search works without its index, only slower: %', sqlerrm;
end $$;
