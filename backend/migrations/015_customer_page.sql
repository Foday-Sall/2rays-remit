alter table blocked_users add column reason varchar(200);
create index user_profiles_created on user_profiles (created_at);
create index admin_audit_target on admin_audit (target, id desc);
