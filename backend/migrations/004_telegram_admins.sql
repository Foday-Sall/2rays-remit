create table telegram_admins (
    chat_id  varchar(40) primary key,
    added_by varchar(100) not null,
    added_at timestamptz not null default now()
);
