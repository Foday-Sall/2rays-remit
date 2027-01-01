-- The API's own login. It can change rows but not tables, and cannot change or delete the history.
-- Run as an admin: psql -v app=NAME -v owner=NAME -v password=SECRET -f app-role.sql (no password keeps the old one)
\set ON_ERROR_STOP on
\if :{?password}
select format('create role %I login', :'app') where not exists (select 1 from pg_roles where rolname = :'app') \gexec
alter role :"app" password :'password';
\endif

-- Set on the login, because Cloudflare Hyperdrive resets what a connection sets itself.
alter role :"app" set statement_timeout = '15s';
alter role :"app" set idle_in_transaction_session_timeout = '15s';

grant usage on schema public to :"app";
grant select, insert, update, delete on all tables in schema public to :"app";
grant usage on all sequences in schema public to :"app";
alter default privileges for role :"owner" in schema public grant select, insert, update, delete on tables to :"app";
alter default privileges for role :"owner" in schema public grant usage on sequences to :"app";

revoke update, delete on admin_audit, transfer_events from :"app";
revoke insert, update, delete on ledger_entries from :"app"; -- a trigger writes it
revoke insert, update, delete on schema_migrations from :"app";
