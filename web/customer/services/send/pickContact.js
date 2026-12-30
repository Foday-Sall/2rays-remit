// Only Chrome on Android can open the contact list, and we see only the person who is picked.
export const canPickContact = typeof window !== 'undefined' && 'contacts' in navigator && 'ContactsManager' in window;

// One entry per number the chosen person has. Empty if they closed the list.
export async function pickContact() {
  const [person] = await navigator.contacts.select(['name', 'tel'], { multiple: false });
  return (person?.tel || []).map((tel) => ({ name: person.name?.[0] || '', tel }));
}
