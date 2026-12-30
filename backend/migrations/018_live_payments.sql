/* True only when Stripe says the payment was live. Real money is never sent for any other. */
alter table transfers add column live boolean not null default false;
