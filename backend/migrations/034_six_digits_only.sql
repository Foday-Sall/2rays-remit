/* Every PIN has 6 digits. A 4-digit one is removed and its owner chooses a new one. */
delete from user_pins where digits = 4;
alter table user_pins drop column digits;
