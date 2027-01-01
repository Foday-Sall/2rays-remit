-- Why a sign-in was refused. Empty when it worked.
alter table sign_ins add column refused text;
create index sign_ins_refused on sign_ins (id desc) where refused is not null;
