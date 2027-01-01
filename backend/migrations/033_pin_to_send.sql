/* Money is sent only by a sign-in that gave the PIN a short while ago. */
alter table user_pins add column ok_session text, add column ok_until timestamptz;
