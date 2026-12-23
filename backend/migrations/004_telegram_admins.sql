-- Extra chats allowed to change the rate and fee. The owner (TELEGRAM_CHAT_ID) is always allowed and can't be removed.
create table telegram_admins (
    chat_id  varchar(40) primary key,
    added_by varchar(100) not null,
    added_at timestamptz not null default now()
);
