export const PAGE = 50;
export const like = (q: unknown) => `%${String(q ?? "").trim().slice(0, 60).replace(/[\\%_]/g, "\\$&")}%`;
// A page starts after the last row of the one before, so page 1,000 is as fast as page 1.
export const after = (id: unknown) => String(id ?? "").slice(0, 100) || null;
export const afterMatching = (id: unknown, shape: RegExp) => (shape.test(String(id)) ? String(id) : null);
export const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// Written like the user_search and user_profiles_search indexes, or a search reads every customer.
export const PEOPLE = `select id from "user" where email ilike $1 union select user_id from user_profiles where (first_name || ' ' || last_name) ilike $1`;
export const MANY = 1000;
// Must stay the same as the transfers_search index, or a search reads every transfer.
export const RECIPIENT = "(coalesce(t.phone_number, '') || ' ' || coalesce(t.account_number, '') || ' ' || coalesce(t.recipient_name, ''))";

// A receipt number like 2R-1A2B3C4D is the start of the transfer's id.
export function idRange(text: string): [string | null, string | null] {
  const found = /^(?:2r-([0-9a-f]{1,8})|([0-9a-f]{8})(?:-[0-9a-f-]*)?)$/i.exec(text);
  const start = (found?.[1] ?? found?.[2])?.toLowerCase();
  return start ? [`${start.padEnd(8, "0")}-0000-0000-0000-000000000000`, `${start.padEnd(8, "f")}-ffff-ffff-ffff-ffffffffffff`] : [null, null];
}
