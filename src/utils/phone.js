export function phoneDigits(value = '') {
  return String(value).replace(/\D/g, '');
}

const GAMBIA_CODE = '220';
const GAMBIA_LOCAL_LENGTHS = [7, 9]; // old and new numbers
// The numbers we send to: 9 digits, 83 QCell or 87 Africell. Gamcel (89) has not moved to 9 digits yet;
// when it does, add it here and in the server's recipient.ts.
const RECEIVES = /^(83|87)\d{7}$/;

// Strips the 00 international dial prefix when it is followed by the Gambia code.
function withoutDialPrefix(digits) {
  return digits.replace(/^00(?=220)/, '');
}

// Gambian if it has the +220 country code (with or without "+" or "00"),
// or it is a local 9-digit number we send to.
export function isGambianPhone(value = '') {
  const digits = withoutDialPrefix(phoneDigits(value));
  if (digits.startsWith(GAMBIA_CODE)) return GAMBIA_LOCAL_LENGTHS.includes(digits.length - GAMBIA_CODE.length);
  return RECEIVES.test(digits);
}

// True if a local number (without +220) is complete and can receive money.
export function isValidGambianLocal(local = '') {
  return RECEIVES.test(phoneDigits(local));
}

// The local part of a Gambian number, without the +220 code (empty string if not Gambian).
export function gambianLocalNumber(value = '') {
  if (!isGambianPhone(value)) return '';
  const digits = withoutDialPrefix(phoneDigits(value));
  return digits.startsWith(GAMBIA_CODE) ? digits.slice(GAMBIA_CODE.length) : digits;
}

// The same check for a full number. An old 7-digit or a Gamcel number is Gambian but cannot receive yet.
export const canReceiveMoney = (value = '') => isValidGambianLocal(gambianLocalNumber(value));

export const NUMBER_RULE = 'Use a 9-digit number that starts with 83 (QCell) or 87 (Africell).';

// What to say about a number while it is typed; empty while it could still become right.
export function numberProblem(typed = '') {
  if (!/^[\d\s+()-]+$/.test(typed)) return '';
  const digits = withoutDialPrefix(phoneDigits(typed));
  const local = digits.startsWith(GAMBIA_CODE) ? digits.slice(GAMBIA_CODE.length) : digits;
  if (local.length < 7 || RECEIVES.test(local) || (/^8[37]/.test(local) && local.length < 9)) return '';
  const phone = normalizeRecipientPhone(typed);
  return phone && !isGambianPhone(phone) ? 'That is not a Gambian number. You can only send to +220 numbers.' : NUMBER_RULE;
}

export function normalizeRecipientPhone(value = '') {
  const raw = String(value).trim();
  const digits = phoneDigits(raw);
  if (!digits) return null;
  if (isGambianPhone(raw)) return `+${GAMBIA_CODE}${gambianLocalNumber(raw)}`;
  if (raw.startsWith('00') && digits.length >= 9 && digits.length <= 17) return `+${digits.slice(2)}`;
  if (!raw.startsWith('+') && digits.length === 10) return `+1${digits}`;
  if (!raw.startsWith('+') && digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (raw.startsWith('+') && digits.length >= 7 && digits.length <= 15) return `+${digits}`;
  return null;
}

export function displayPhone(value = '') {
  if (isGambianPhone(value)) {
    const local = gambianLocalNumber(value);
    const groups = local.length === 9 ? [3, 3, 3] : [2, 3, 2];
    const parts = [];
    let i = 0;
    for (const size of groups) {
      parts.push(local.slice(i, i + size));
      i += size;
    }
    return `+220 ${parts.join(' ')}`;
  }
  return String(value).trim() || 'Phone number not listed';
}
