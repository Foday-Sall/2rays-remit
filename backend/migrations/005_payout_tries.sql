-- How many times a paid transfer could not be handed to Waychit. After 10 the customer is refunded.
alter table transfers add column payout_tries integer not null default 0;
