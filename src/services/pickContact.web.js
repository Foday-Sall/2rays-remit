// Chrome on Android can open the phone's contact list. The person picks who to share; we never see the rest.
// iPhone and laptop browsers do not have this, so the button is not shown there.
export const canPickContact = typeof window !== 'undefined' && 'contacts' in navigator && 'ContactsManager' in window;

// One entry per number the chosen person has. Empty if they closed the list.
export async function pickContact() {
  const [person] = await navigator.contacts.select(['name', 'tel'], { multiple: false });
  return (person?.tel || []).map((tel) => ({ name: person.name?.[0] || '', tel }));
}
