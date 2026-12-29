// Turns raw phone contacts into a clean list, and names people the same way on every send screen.
import { canReceiveMoney, displayPhone, gambianLocalNumber } from './phone';

const NETWORKS = { 83: 'QCell', 87: 'Africell' };
const PASTELS = ['#D9E3FF', '#D8F1FB', '#FFE3D1', '#E6DEFF', '#D5F3E3', '#FDEBC4'];

export const hasRealName = (name = '') => /\p{L}/u.test(name) && name !== 'New recipient';

export function networkName(phone) {
  const local = gambianLocalNumber(phone);
  return local.length === 9 ? NETWORKS[local.slice(0, 2)] || '' : '';
}

// Lower-case names are compared directly: localeCompare takes seconds on a phone with thousands of contacts.
// One row per number. Only numbers that can receive money matter, so they come first; then people with names, then bare numbers.
export function tidyContacts(contacts) {
  const byPhone = new Map();
  for (const contact of contacts) {
    const named = hasRealName(contact.name);
    const seen = byPhone.get(contact.phone);
    if (seen && (seen.named || !named)) continue;
    byPhone.set(contact.phone, { ...contact, named, canReceive: canReceiveMoney(contact.phone), name: named ? contact.name : displayPhone(contact.phone), key: contact.name.toLowerCase() });
  }
  return [...byPhone.values()].sort((a, b) => b.canReceive - a.canReceive || b.named - a.named || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

// Latest people this user paid, newest first.
export function recentRecipients(txs, limit = 8) {
  const byPhone = new Map();
  for (const tx of txs) {
    if (tx.type !== 'wallet' || !canReceiveMoney(tx.contactPhone) || byPhone.has(tx.contactPhone)) continue;
    byPhone.set(tx.contactPhone, { id: `recent-${tx.contactPhone}`, name: hasRealName(tx.contactName) ? tx.contactName : displayPhone(tx.contactPhone), phone: tx.contactPhone });
    if (byPhone.size === limit) break;
  }
  return [...byPhone.values()];
}

export const getsLabel = (name) => (hasRealName(name) ? `${name.trim().split(' ')[0]} gets` : 'They get');

export const initialsOf = (name = '') => (name.match(/(^|\s)\p{L}/gu) || []).slice(0, 2).map((part) => part.trim()).join('').toUpperCase();

export function pastelFor(name = '') {
  let sum = 0;
  for (const char of name) sum += char.codePointAt(0);
  return PASTELS[sum % PASTELS.length];
}
