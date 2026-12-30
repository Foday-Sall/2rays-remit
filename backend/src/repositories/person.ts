// One person can hold more than one account over time. Legal name and birth date tie them together,
// so closing an account does not reset limits or lift a block.
export const samePerson = (param: string) => `any(array(
  select ${param}::text union select o.user_id from user_profiles me join user_profiles o
    on lower(o.first_name) = lower(me.first_name) and lower(o.last_name) = lower(me.last_name) and o.birth_date = me.birth_date
  where me.user_id = ${param}))`;
